-- Objetivo: deixar o app_verificacao efetivar o pedido de verificação na mesma transação que grava a
--   decisão "aprovada". A janela só existe nessa transação e só para o titular que decidiu, e se
--   limita ao condomínio, à unidade e às pessoas do pedido. Fora dela: zero linhas e nenhuma gravação.
-- Referência: pacote da fase 2, seção 6.3 (etapa 5, opção A; decisões de Pedro de 30/12/2026);
--   RN-CD-01, RN 3.1, RN-CD-12, 13 e 26, RN-VO-15; RF-AD-25; US-PL-05; ADR-001; E7 (sem SECURITY
--   DEFINER).
-- Pré-condições: V202612280007 e V202612290002 aplicadas.
-- Compatibilidade: cria três funções e só acrescenta políticas permissivas e grants por coluna ao
--   app_verificacao. O app_user e o app_autenticacao não mudam. Na outbox, só inclui o convite do
--   interessado; de funcionário, só lê se o síndico que sai é um. Sem acesso a contrato de locação,
--   auditoria do condomínio nem idempotência.
-- Risco de lock: ACCESS EXCLUSIVE breve nas treze tabelas alteradas (CREATE POLICY), sem ler nem
--   regravar linhas.
-- Recuperação: forward-only. Local/CI: recriar o banco ("pnpm db:instalar"). Ambiente
--   compartilhado: corrigir por nova migration, nunca editando esta.
set local lock_timeout = '5s';
set local statement_timeout = '60s';

-- 1. A janela ----------------------------------------------------------------------------------
-- decidido_em não tem grant de escrita: igual a now(), a decisão é desta transação. Vale para a
-- decisão e para a revisão. Uma recusa, outra transação ou outro titular não abrem nada.
create function condomifacil.aprovacao_em_curso(pedido uuid) returns boolean
  language sql stable
  as $$ select condomifacil.verificador_atual()
          and exists (select from condomifacil.decisao_verificacao
                      where pedido_id = pedido and resultado = 'aprovada' and decidido_em = now()
                        and decidido_por_id = condomifacil.usuario_atual()) $$;
revoke all on function condomifacil.aprovacao_em_curso(uuid) from public;
grant execute on function condomifacil.aprovacao_em_curso(uuid) to app_verificacao;

-- As políticas abaixo se apoiam umas nas outras: a subconsulta também passa pela RLS, então "existe
-- em unidade" quer dizer "é a unidade do pedido" e "existe em vinculo_condominio", "é do
-- interessado" (ou, no encerramento, do síndico que sai). Dependência sem ciclo: pedido > usuario >
-- mandato > vinculo_condominio > funcionario, e pedido > bloco > unidade > vinculo_unidade >
-- habilitação e episódio. A leitura de mandato não pode consultar vinculo_condominio.

-- 2. Conta do interessado ----------------------------------------------------------------------
create policy usuario_leitura_aprovacao on condomifacil.usuario
  for select to app_verificacao
  using (exists (select from condomifacil.pedido_verificacao p
                 where p.interessado_email = usuario.email_normalizado
                   and condomifacil.aprovacao_em_curso(p.id)));
create policy usuario_inclusao_aprovacao on condomifacil.usuario
  for insert to app_verificacao
  with check (estado = 'pre_cadastrado' and senha_hash is null and anonimizado_em is null
              and exists (select from condomifacil.pedido_verificacao p
                          where p.interessado_email = usuario.email_normalizado
                            and p.mandato_funcao is not null
                            and condomifacil.aprovacao_em_curso(p.id)));
-- anonimizado_em é lida para achar a conta pelo índice único parcial do e-mail.
grant select (anonimizado_em), insert (id, nome, email_normalizado)
  on condomifacil.usuario to app_verificacao;

-- 3. Bloco e unidade ---------------------------------------------------------------------------
-- Os blocos do condomínio inteiro, só nome: sem isso a regra "se há blocos, a unidade tem bloco"
-- passaria em silêncio. Só se inclui o do pedido.
create policy bloco_leitura_aprovacao on condomifacil.bloco
  for select to app_verificacao
  using (exists (select from condomifacil.pedido_verificacao p
                 where p.condominio_id = bloco.condominio_id and p.unidade_identificacao is not null
                   and condomifacil.aprovacao_em_curso(p.id)));
create policy bloco_inclusao_aprovacao on condomifacil.bloco
  for insert to app_verificacao
  with check (exists (select from condomifacil.pedido_verificacao p
                      where p.condominio_id = bloco.condominio_id
                        and p.unidade_bloco_nome = bloco.nome
                        and condomifacil.aprovacao_em_curso(p.id)));
grant select (id, condominio_id, nome), insert (id, condominio_id, nome)
  on condomifacil.bloco to app_verificacao;

-- Pelos dados e não pelo id: a política também vale para a linha que está sendo incluída.
create function condomifacil.unidade_da_aprovacao(condominio uuid, bloco uuid, identificacao text)
  returns boolean
  language sql stable
  as $$ select exists (
          select from condomifacil.pedido_verificacao p
          where p.condominio_id = $1 and p.unidade_identificacao = $3
            and p.unidade_bloco_nome is not distinct from
              (select b.nome from condomifacil.bloco b where b.condominio_id = $1 and b.id = $2)
            and condomifacil.aprovacao_em_curso(p.id)) $$;
revoke all on function condomifacil.unidade_da_aprovacao(uuid, uuid, text) from public;
grant execute on function condomifacil.unidade_da_aprovacao(uuid, uuid, text) to app_verificacao;

create policy unidade_leitura_aprovacao on condomifacil.unidade
  for select to app_verificacao
  using (condomifacil.unidade_da_aprovacao(condominio_id, bloco_id, identificacao));
create policy unidade_inclusao_aprovacao on condomifacil.unidade
  for insert to app_verificacao
  with check (condomifacil.unidade_da_aprovacao(condominio_id, bloco_id, identificacao));
create policy unidade_alteracao_aprovacao on condomifacil.unidade
  for update to app_verificacao
  using (condomifacil.unidade_da_aprovacao(condominio_id, bloco_id, identificacao))
  with check (condomifacil.unidade_da_aprovacao(condominio_id, bloco_id, identificacao));
-- Nasce desocupada; quem habilita muda a ocupação.
grant select (id, condominio_id, bloco_id, identificacao, situacao_ocupacao, regularizacao_pendente,
              versao),
      insert (id, condominio_id, bloco_id, identificacao),
      update (situacao_ocupacao, regularizacao_pendente, versao)
  on condomifacil.unidade to app_verificacao;

-- Só para o gatilho unidade_apurada; por fora dele a escrita é recusada (projecao_so_por_gatilho).
create policy apuracao_condominio_leitura_aprovacao on condomifacil.apuracao_condominio
  for select to app_verificacao
  using (exists (select from condomifacil.pedido_verificacao p
                 where p.condominio_id = apuracao_condominio.condominio_id
                   and p.unidade_identificacao is not null
                   and condomifacil.aprovacao_em_curso(p.id)));
create policy apuracao_condominio_alteracao_aprovacao on condomifacil.apuracao_condominio
  for update to app_verificacao
  using (exists (select from condomifacil.pedido_verificacao p
                 where p.condominio_id = apuracao_condominio.condominio_id
                   and p.unidade_identificacao is not null
                   and condomifacil.aprovacao_em_curso(p.id)));
grant select (condominio_id, unidades), update (unidades)
  on condomifacil.apuracao_condominio to app_verificacao;

-- 4. Vínculos, habilitação e moradia do interessado --------------------------------------------
-- Os encerrados também: as regras de sobreposição são por pessoa, não por vínculo.
create policy vinculo_condominio_leitura_aprovacao on condomifacil.vinculo_condominio
  for select to app_verificacao
  using (exists (select from condomifacil.pedido_verificacao p
                 join condomifacil.usuario u on u.email_normalizado = p.interessado_email
                 where p.condominio_id = vinculo_condominio.condominio_id
                   and u.id = vinculo_condominio.usuario_id
                   and p.mandato_funcao is not null
                   and condomifacil.aprovacao_em_curso(p.id)));
create policy vinculo_condominio_inclusao_aprovacao on condomifacil.vinculo_condominio
  for insert to app_verificacao
  with check (exists (select from condomifacil.pedido_verificacao p
                      join condomifacil.usuario u on u.email_normalizado = p.interessado_email
                      where p.condominio_id = vinculo_condominio.condominio_id
                        and u.id = vinculo_condominio.usuario_id
                        and p.mandato_funcao is not null
                        and condomifacil.aprovacao_em_curso(p.id)));
grant select, insert (id, condominio_id, usuario_id, inicio)
  on condomifacil.vinculo_condominio to app_verificacao;

-- Todos os da unidade do pedido, sem nome nem conta: é o que acusa outro proprietário e o que
-- unidade_habilitado_coerente precisa ler no commit.
create policy vinculo_unidade_leitura_aprovacao on condomifacil.vinculo_unidade
  for select to app_verificacao
  using (exists (select from condomifacil.unidade u
                 where u.condominio_id = vinculo_unidade.condominio_id
                   and u.id = vinculo_unidade.unidade_id));
create policy vinculo_unidade_inclusao_aprovacao on condomifacil.vinculo_unidade
  for insert to app_verificacao
  with check (tipo = 'proprietario_representante'
              and exists (select from condomifacil.unidade u
                          where u.condominio_id = vinculo_unidade.condominio_id
                            and u.id = vinculo_unidade.unidade_id)
              and exists (select from condomifacil.vinculo_condominio vc
                          where vc.condominio_id = vinculo_unidade.condominio_id
                            and vc.id = vinculo_unidade.vinculo_condominio_id));
grant select (id, condominio_id, vinculo_condominio_id, unidade_id, tipo, inicio, fim),
      insert (id, condominio_id, vinculo_condominio_id, unidade_id, tipo, inicio)
  on condomifacil.vinculo_unidade to app_verificacao;

create policy habilitacao_unidade_leitura_aprovacao on condomifacil.habilitacao_unidade
  for select to app_verificacao
  using (exists (select from condomifacil.unidade u
                 where u.condominio_id = habilitacao_unidade.condominio_id
                   and u.id = habilitacao_unidade.unidade_id));
create policy habilitacao_unidade_inclusao_aprovacao on condomifacil.habilitacao_unidade
  for insert to app_verificacao
  with check (registrado_por_id = condomifacil.usuario_atual()
              and exists (select from condomifacil.vinculo_unidade vu
                          join condomifacil.vinculo_condominio vc
                            on vc.condominio_id = vu.condominio_id
                            and vc.id = vu.vinculo_condominio_id
                          join condomifacil.unidade u
                            on u.condominio_id = vu.condominio_id and u.id = vu.unidade_id
                          where vu.condominio_id = habilitacao_unidade.condominio_id
                            and vu.id = habilitacao_unidade.vinculo_unidade_id));
grant select (id, condominio_id, unidade_id, vinculo_unidade_id, inicio, fim),
      insert (id, condominio_id, unidade_id, vinculo_unidade_id, inicio, registrado_por_id)
  on condomifacil.habilitacao_unidade to app_verificacao;

-- Só os do interessado na unidade do pedido: são os que episodio_moradia_sem_sobreposicao compara.
create policy episodio_moradia_leitura_aprovacao on condomifacil.episodio_moradia
  for select to app_verificacao
  using (exists (select from condomifacil.vinculo_unidade vu
                 join condomifacil.vinculo_condominio vc
                   on vc.condominio_id = vu.condominio_id and vc.id = vu.vinculo_condominio_id
                 join condomifacil.unidade u
                   on u.condominio_id = vu.condominio_id and u.id = vu.unidade_id
                 where vu.condominio_id = episodio_moradia.condominio_id
                   and vu.id = episodio_moradia.vinculo_unidade_id));
create policy episodio_moradia_inclusao_aprovacao on condomifacil.episodio_moradia
  for insert to app_verificacao
  with check (exists (select from condomifacil.vinculo_unidade vu
                      join condomifacil.vinculo_condominio vc
                        on vc.condominio_id = vu.condominio_id and vc.id = vu.vinculo_condominio_id
                      join condomifacil.unidade u
                        on u.condominio_id = vu.condominio_id and u.id = vu.unidade_id
                      where vu.condominio_id = episodio_moradia.condominio_id
                        and vu.id = episodio_moradia.vinculo_unidade_id));
grant select, insert (id, condominio_id, vinculo_unidade_id, inicio)
  on condomifacil.episodio_moradia to app_verificacao;

-- 5. Mandato -----------------------------------------------------------------------------------
create policy mandato_leitura_interessado on condomifacil.mandato
  for select to app_verificacao
  using (exists (select from condomifacil.pedido_verificacao p
                 join condomifacil.usuario u on u.email_normalizado = p.interessado_email
                 where p.condominio_id = mandato.condominio_id and u.id = mandato.usuario_id
                   and p.mandato_funcao is not null
                   and condomifacil.aprovacao_em_curso(p.id)));
-- Encerramento e emergência: síndico e subsíndico vigentes no começo da transação (ou desde então).
-- verificar_substituicao lê a função e a pessoa dos dois mandatos, e com um deles oculto as suas
-- regras passariam em silêncio. Por isso, no encerramento, continuam visíveis o do síndico já
-- encerrado pelo próprio pedido e os de subsíndico fora da vigência: a substituição aberta pode
-- apontar para um que venceu ou ainda não começou. Quem usa filtra a vigência do subsíndico.
create policy mandato_leitura_titulares on condomifacil.mandato
  for select to app_verificacao
  using (funcao in ('sindico_morador', 'sindico_profissional', 'subsindico')
         and exists (select from condomifacil.pedido_verificacao p
                     join condomifacil.condominio c on c.id = p.condominio_id
                     where p.condominio_id = mandato.condominio_id and p.mandato_funcao is null
                       and ((mandato.funcao = 'subsindico' and p.encerramento_motivo is not null)
                            or (mandato.inicio <= clock_timestamp()
                                and (mandato.fim is null or mandato.fim > now()
                                     or (mandato.encerramento_motivo = case p.encerramento_motivo
                                           when 'desligamento' then 'desligamento_profissional'
                                           else p.encerramento_motivo end
                                         and mandato.fim >= p.encerramento_data::timestamp
                                                              at time zone c.fuso_horario))))
                       and condomifacil.aprovacao_em_curso(p.id)));
create policy mandato_inclusao_aprovacao on condomifacil.mandato
  for insert to app_verificacao
  with check (registrado_por_id = condomifacil.usuario_atual()
              and exists (select from condomifacil.vinculo_condominio vc
                          where vc.condominio_id = mandato.condominio_id
                            and vc.id = mandato.vinculo_condominio_id)
              and (unidade_referencia_id is null
                   or exists (select from condomifacil.unidade u
                              where u.condominio_id = mandato.condominio_id
                                and u.id = mandato.unidade_referencia_id))
              and exists (select from condomifacil.pedido_verificacao p
                          where p.condominio_id = mandato.condominio_id
                            and p.mandato_funcao = mandato.funcao
                            and condomifacil.aprovacao_em_curso(p.id)));
-- Só o síndico vigente, com o motivo do pedido e nunca antes da data dele.
create policy mandato_encerramento_aprovacao on condomifacil.mandato
  for update to app_verificacao
  using (funcao in ('sindico_morador', 'sindico_profissional')
         and inicio <= clock_timestamp() and (fim is null or fim > clock_timestamp())
         and exists (select from condomifacil.pedido_verificacao p
                     where p.condominio_id = mandato.condominio_id
                       and p.encerramento_motivo is not null
                       and condomifacil.aprovacao_em_curso(p.id)))
  with check (exists (select from condomifacil.pedido_verificacao p
                      join condomifacil.condominio c on c.id = p.condominio_id
                      where p.condominio_id = mandato.condominio_id
                        and mandato.encerramento_motivo = case p.encerramento_motivo
                              when 'desligamento' then 'desligamento_profissional'
                              else p.encerramento_motivo end
                        and mandato.fim >= p.encerramento_data::timestamp
                                             at time zone c.fuso_horario
                        and condomifacil.aprovacao_em_curso(p.id)));
grant select (id, condominio_id, vinculo_condominio_id, usuario_id, funcao, unidade_referencia_id,
              inicio, fim, encerramento_motivo),
      insert (id, condominio_id, vinculo_condominio_id, funcao, unidade_referencia_id, inicio, fim,
              registrado_por_id),
      update (fim, encerramento_motivo)
  on condomifacil.mandato to app_verificacao;

-- Para o gatilho mandato_projeta_vigencia e para vinculo_do_sindico_que_sai. Pelo condomínio, e não pelo mandato visível: uma linha
-- oculta deixaria a projeção desatualizada sem erro.
create policy vigencia_sindico_leitura_aprovacao on condomifacil.vigencia_sindico
  for select to app_verificacao
  using (exists (select from condomifacil.pedido_verificacao p
                 where p.condominio_id = vigencia_sindico.condominio_id
                   and condomifacil.aprovacao_em_curso(p.id)));
create policy vigencia_sindico_inclusao_aprovacao on condomifacil.vigencia_sindico
  for insert to app_verificacao
  with check (exists (select from condomifacil.pedido_verificacao p
                      where p.condominio_id = vigencia_sindico.condominio_id
                        and p.mandato_funcao is not null
                        and condomifacil.aprovacao_em_curso(p.id)));
create policy vigencia_sindico_alteracao_aprovacao on condomifacil.vigencia_sindico
  for update to app_verificacao
  using (exists (select from condomifacil.pedido_verificacao p
                 where p.condominio_id = vigencia_sindico.condominio_id
                   and p.encerramento_motivo is not null
                   and condomifacil.aprovacao_em_curso(p.id)));
grant select (mandato_id, condominio_id, inicio), insert (mandato_id, condominio_id, inicio, fim), update (fim)
  on condomifacil.vigencia_sindico to app_verificacao;

-- 6. Substituição ------------------------------------------------------------------------------
-- As do síndico vigente. O subsíndico não entra na leitura: a substituição que o banco escondesse
-- ficaria aberta em silêncio. Na escrita os dois mandatos têm de estar visíveis, ou
-- verificar_substituicao leria nulo e aceitaria o beneficiário.
create policy substituicao_leitura_aprovacao on condomifacil.substituicao
  for select to app_verificacao
  using (exists (select from condomifacil.pedido_verificacao p
                 where p.condominio_id = substituicao.condominio_id and p.mandato_funcao is null
                   and condomifacil.aprovacao_em_curso(p.id))
         and exists (select from condomifacil.mandato m
                     where m.condominio_id = substituicao.condominio_id
                       and m.id = substituicao.mandato_sindico_id));
create policy substituicao_inclusao_aprovacao on condomifacil.substituicao
  for insert to app_verificacao
  with check (ativado_por_id = condomifacil.usuario_atual()
              and exists (select from condomifacil.pedido_verificacao p
                          where p.condominio_id = substituicao.condominio_id
                            and p.evento = 'emergencia'
                            and condomifacil.aprovacao_em_curso(p.id))
              and exists (select from condomifacil.mandato m
                          where m.condominio_id = substituicao.condominio_id
                            and m.id = substituicao.mandato_sindico_id)
              and exists (select from condomifacil.mandato m
                          where m.condominio_id = substituicao.condominio_id
                            and m.id = substituicao.mandato_subsindico_id));
create policy substituicao_encerramento_aprovacao on condomifacil.substituicao
  for update to app_verificacao
  using (fim is null and fim_previsto > clock_timestamp()
         and exists (select from condomifacil.pedido_verificacao p
                     where p.condominio_id = substituicao.condominio_id
                       and p.encerramento_motivo is not null
                       and condomifacil.aprovacao_em_curso(p.id)))
  with check (desativado_por_id = condomifacil.usuario_atual()
              and exists (select from condomifacil.mandato m
                          where m.condominio_id = substituicao.condominio_id
                            and m.id = substituicao.mandato_subsindico_id));
grant select (id, condominio_id, mandato_sindico_id, mandato_subsindico_id, inicio, fim_previsto, fim),
      insert (id, condominio_id, mandato_sindico_id, mandato_subsindico_id, inicio, fim_previsto,
              ativado_por_id),
      update (fim, desativado_por_id)
  on condomifacil.substituicao to app_verificacao;

-- 7. Vínculo do síndico que sai ----------------------------------------------------------------
-- Encerrado o mandato, o vínculo com o condomínio acaba se não sobrar unidade nem função. Para
-- decidir isso é preciso ver tudo o que prende a pessoa: um laço oculto fecharia o vínculo em
-- silêncio. Aqui, só o vínculo do síndico que o pedido encerra.
-- Busca o mandato pelo id, um a um: a política abaixo chama esta função nas demais linhas de
-- mandato, e só não se repete sem fim porque estas (síndico já iniciado) ficam fora dela.
create function condomifacil.vinculo_do_sindico_que_sai(condominio uuid, vinculo uuid)
  returns boolean
  language plpgsql stable
  as $$
declare
  alvo uuid;
begin
  if not exists (select from condomifacil.pedido_verificacao p
                 where p.condominio_id = condominio and p.encerramento_motivo is not null
                   and condomifacil.aprovacao_em_curso(p.id)) then
    return false;
  end if;
  for alvo in select v.mandato_id from condomifacil.vigencia_sindico v
              where v.condominio_id = condominio and v.inicio <= clock_timestamp() loop
    -- Visível = titular do encerramento (mandato_leitura_titulares).
    if exists (select from condomifacil.mandato m
               where m.id = alvo and m.vinculo_condominio_id = vinculo) then
      return true;
    end if;
  end loop;
  return false;
end
$$;
revoke all on function condomifacil.vinculo_do_sindico_que_sai(uuid, uuid) from public;
grant execute on function condomifacil.vinculo_do_sindico_que_sai(uuid, uuid) to app_verificacao;

-- Os outros mandatos dele, inclusive um de síndico que ainda não começou.
create policy mandato_leitura_sindico_que_sai on condomifacil.mandato
  for select to app_verificacao
  using (case when funcao in ('sindico_morador', 'sindico_profissional')
                   and inicio <= clock_timestamp() then false
              else condomifacil.vinculo_do_sindico_que_sai(condominio_id, vinculo_condominio_id) end);
create policy vinculo_unidade_leitura_sindico_que_sai on condomifacil.vinculo_unidade
  for select to app_verificacao
  using (condomifacil.vinculo_do_sindico_que_sai(condominio_id, vinculo_condominio_id));
create policy funcionario_leitura_sindico_que_sai on condomifacil.funcionario
  for select to app_verificacao
  using (condomifacil.vinculo_do_sindico_que_sai(condominio_id, vinculo_condominio_id));
grant select (vinculo_condominio_id, desligado_em) on condomifacil.funcionario to app_verificacao;

create policy vinculo_condominio_leitura_sindico_que_sai on condomifacil.vinculo_condominio
  for select to app_verificacao
  using (condomifacil.vinculo_do_sindico_que_sai(condominio_id, id));
create policy vinculo_condominio_encerramento_aprovacao on condomifacil.vinculo_condominio
  for update to app_verificacao
  using (fim is null and condomifacil.vinculo_do_sindico_que_sai(condominio_id, id))
  with check (condomifacil.vinculo_do_sindico_que_sai(condominio_id, id));
grant update (fim) on condomifacil.vinculo_condominio to app_verificacao;

-- 8. Convite de primeiro acesso ----------------------------------------------------------------
-- Só o evento do convite, só do vínculo do interessado e só com esse id na carga. Sem SELECT: quem
-- envia é o worker, como app_user.
create policy evento_saida_inclusao_convite on condomifacil.evento_saida
  for insert to app_verificacao
  with check (tipo = 'acesso.convite_solicitado'
              and carga_minima_restrita
                  = jsonb_build_object('vinculo_condominio_id', entidade_referencia)
              and exists (select from condomifacil.vinculo_condominio vc
                          where vc.condominio_id = evento_saida.condominio_id and vc.fim is null
                            and vc.id::text = evento_saida.entidade_referencia)
              and exists (select from condomifacil.pedido_verificacao p
                          where p.condominio_id = evento_saida.condominio_id
                            and p.mandato_funcao is not null
                            and condomifacil.aprovacao_em_curso(p.id)));
grant insert (condominio_id, tipo, entidade_referencia, carga_minima_restrita, chave_idempotencia)
  on condomifacil.evento_saida to app_verificacao;
