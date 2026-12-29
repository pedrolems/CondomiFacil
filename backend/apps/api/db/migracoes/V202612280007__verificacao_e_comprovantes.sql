-- Objetivo: arquivo, pedido_verificacao, comprovante_verificacao e decisao_verificacao (tenant), só
--   para o app_verificacao e só com um Admin vigente como titular da transação, com RLS habilitada e
--   forçada. A máquina de estados, a decisão e a revisão únicas e a independência de quem decide são
--   garantidas aqui.
-- Referência: pacote da fase 2, seções 3.2 (app_verificacao) e 6.3 (decisões 5, 15, 16 e 18); RN-CD-01,
--   RN 3.1; baseline Q-05; MER/DER, 4.12 (arquivo) e 4.13; política de acesso, 3.3 e 5.13; contrato
--   VerificacaoPlataforma; ADR-001; E7 (sem SECURITY DEFINER).
-- Pré-condições: V202612280004 aplicada; papel app_verificacao provisionado, com CONNECT no banco.
-- Compatibilidade: cria objetos; dá ao app_verificacao leitura por coluna de condominio, usuario e
--   atribuicao_plataforma e inclusão em auditoria_plataforma. O app_user não recebe nada: a tabela
--   arquivo só guarda comprovante. Sem chave_objeto: o objeto é guardado pelo id do arquivo.
-- Risco de lock: ACCESS EXCLUSIVE breve em condominio, usuario, atribuicao_plataforma e
--   auditoria_plataforma (CREATE POLICY).
-- Recuperação: forward-only. Local/CI: recriar o banco ("pnpm db:instalar"). Ambiente
--   compartilhado: corrigir por nova migration, nunca editando esta.
set local lock_timeout = '5s';
set local statement_timeout = '60s';

-- 1. Identidade --------------------------------------------------------------------------------
grant usage on schema condomifacil to app_verificacao;
grant execute on function condomifacil.usuario_atual() to app_verificacao;

create policy atribuicao_plataforma_leitura_verificacao on condomifacil.atribuicao_plataforma
  for select to app_verificacao using (papel = 'admin');
grant select (usuario_id, papel, inicio, fim)
  on condomifacil.atribuicao_plataforma to app_verificacao;

-- Todas as políticas do app_verificacao exigem esta condição: sem titular, ou com titular que não é
-- Admin vigente, nenhuma linha.
create function condomifacil.verificador_atual() returns boolean
  language sql stable
  as $$ select exists (select from condomifacil.atribuicao_plataforma
          where usuario_id = condomifacil.usuario_atual() and papel = 'admin'
            and inicio <= clock_timestamp() and fim is null) $$;
revoke all on function condomifacil.verificador_atual() from public;
grant execute on function condomifacil.verificador_atual() to app_verificacao;

create policy condominio_leitura_verificacao on condomifacil.condominio
  for select to app_verificacao using ((select condomifacil.verificador_atual()));
grant select (id, nome, fuso_horario, modalidade_gestao) on condomifacil.condominio
  to app_verificacao;

-- Nome de quem registrou, decidiu e revisou, e o e-mail para comparar com o do interessado.
create policy usuario_leitura_verificacao on condomifacil.usuario
  for select to app_verificacao
  using ((select condomifacil.verificador_atual())
         and exists (select from condomifacil.atribuicao_plataforma t
                     where t.usuario_id = usuario.id));
grant select (id, nome, email_normalizado) on condomifacil.usuario to app_verificacao;

-- Mesma transação do ato, inclusive o download. Sem SELECT, como no app_user.
create policy auditoria_plataforma_inclusao_verificacao on condomifacil.auditoria_plataforma
  for insert to app_verificacao
  with check ((select condomifacil.verificador_atual())
              and ator_usuario_id = condomifacil.usuario_atual());
grant insert (id, ator_usuario_id, acao, entidade_tipo, entidade_referencia, antes_sanitizado,
              depois_sanitizado)
  on condomifacil.auditoria_plataforma to app_verificacao;

-- 2. arquivo -----------------------------------------------------------------------------------
create table condomifacil.arquivo (
  id            uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condomifacil.condominio (id),
  tipo_midia    text not null check (tipo_midia in ('application/pdf', 'image/jpeg', 'image/png')),
  tamanho_bytes integer not null check (tamanho_bytes between 1 and 10485760),
  hash_conteudo text not null check (hash_conteudo ~ '^[0-9a-f]{64}$'), -- SHA-256
  criado_em     timestamptz not null default now(),
  unique (condominio_id, id),
  unique (condominio_id, id, hash_conteudo) -- alvo da FK de comprovante_verificacao
);

-- 3. pedido_verificacao ------------------------------------------------------------------------
create table condomifacil.pedido_verificacao (
  id                       uuid primary key default gen_random_uuid(),
  condominio_id            uuid not null references condomifacil.condominio (id),
  evento                   text not null check (evento in ('primeira_habilitacao', 'posse',
    'renuncia_ou_destituicao', 'vacancia', 'emergencia', 'recuperacao')),
  estado                   text not null default 'aguardando_comprovantes' check (estado in
    ('aguardando_comprovantes', 'em_analise', 'aprovada', 'recusada', 'em_revisao')),
  interessado_nome         text not null check (char_length(interessado_nome) between 1 and 120),
  interessado_email        text not null check (interessado_email = lower(btrim(interessado_email))
    and char_length(interessado_email) between 3 and 254),
  mandato_funcao           text check (mandato_funcao in
    ('sindico_morador', 'sindico_profissional', 'subsindico')),
  mandato_inicio           date,
  mandato_fim              date check (mandato_fim >= mandato_inicio),
  unidade_identificacao    text check (char_length(unidade_identificacao) between 1 and 20),
  unidade_bloco_nome       text check (char_length(unidade_bloco_nome) between 1 and 60),
  encerramento_motivo      text check (encerramento_motivo in ('renuncia', 'destituicao', 'desligamento')),
  encerramento_data        date,
  substituicao_inicio      timestamptz,
  substituicao_fim_previsto timestamptz check (substituicao_fim_previsto > substituicao_inicio),
  registrado_por_id        uuid not null references condomifacil.usuario (id),
  registrado_em            timestamptz not null default now(),
  -- Do último complemento pedido ou da recusa.
  motivo                   text check (char_length(motivo) between 1 and 500),
  motivo_contestacao       text check (char_length(motivo_contestacao) between 1 and 500),
  contestado_em            timestamptz,
  unique (condominio_id, id),
  -- Cada evento leva os seus dados, sem falta nem sobra.
  constraint pedido_verificacao_mandato check (
    (evento in ('primeira_habilitacao', 'posse', 'recuperacao')) = (mandato_funcao is not null)
    and (mandato_funcao is null) = (mandato_inicio is null)
    and (mandato_funcao is not null or mandato_fim is null)),
  constraint pedido_verificacao_unidade check (
    (mandato_funcao is not null and mandato_funcao <> 'sindico_profissional')
      = (unidade_identificacao is not null)
    and (unidade_identificacao is not null or unidade_bloco_nome is null)),
  constraint pedido_verificacao_encerramento check (
    (evento in ('renuncia_ou_destituicao', 'vacancia')) = (encerramento_motivo is not null)
    and (encerramento_motivo is null) = (encerramento_data is null)),
  constraint pedido_verificacao_substituicao check (
    (evento = 'emergencia') = (substituicao_inicio is not null)
    and (substituicao_inicio is null) = (substituicao_fim_previsto is null)),
  constraint pedido_verificacao_contestacao check (
    (contestado_em is null) = (motivo_contestacao is null)
    and (estado <> 'em_revisao' or contestado_em is not null))
);
create unique index pedido_verificacao_em_andamento on condomifacil.pedido_verificacao
  (condominio_id, evento) where estado in ('aguardando_comprovantes', 'em_analise', 'em_revisao');
create index pedido_verificacao_fila on condomifacil.pedido_verificacao (estado, registrado_em);

-- 4. comprovante_verificacao -------------------------------------------------------------------
create table condomifacil.comprovante_verificacao (
  id            uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condomifacil.condominio (id),
  pedido_id     uuid not null,
  arquivo_id    uuid not null unique,
  tipo          text not null check (tipo in ('identidade_solicitante', 'identificacao_condominio',
    'ata_ou_termo', 'contrato', 'prova_autorizacao')),
  -- Cópia garantida pela FK, só para a unicidade abaixo.
  hash_conteudo text not null,
  enviado_em    timestamptz not null default now(),
  unique (condominio_id, id),
  foreign key (condominio_id, pedido_id)
    references condomifacil.pedido_verificacao (condominio_id, id),
  foreign key (condominio_id, arquivo_id, hash_conteudo)
    references condomifacil.arquivo (condominio_id, id, hash_conteudo),
  constraint comprovante_verificacao_repetido unique (pedido_id, tipo, hash_conteudo)
);

-- 5. decisao_verificacao -----------------------------------------------------------------------
create table condomifacil.decisao_verificacao (
  id              uuid primary key default gen_random_uuid(),
  condominio_id   uuid not null references condomifacil.condominio (id),
  pedido_id       uuid not null,
  etapa           text not null check (etapa in ('decisao', 'revisao')),
  resultado       text not null check (resultado in ('aprovada', 'recusada')),
  motivo          text check (char_length(motivo) between 1 and 500),
  decidido_por_id uuid not null references condomifacil.usuario (id),
  decidido_em     timestamptz not null default now(),
  unique (condominio_id, id),
  foreign key (condominio_id, pedido_id)
    references condomifacil.pedido_verificacao (condominio_id, id),
  constraint decisao_verificacao_unica unique (pedido_id, etapa),
  constraint decisao_verificacao_recusa_com_motivo check (resultado = 'aprovada' or motivo is not null)
);

-- 6. Regras do ciclo de vida -------------------------------------------------------------------
-- Tipos exigidos que ainda não chegaram; também serve ao comprovantes_faltantes do contrato.
create function condomifacil.comprovantes_faltantes(pedido uuid) returns text[]
  language sql stable
  as $$
    select array(
      select t from unnest(
        array['identidade_solicitante', 'identificacao_condominio', 'ata_ou_termo']
        || case when p.mandato_funcao = 'sindico_profissional'
                then array['contrato', 'prova_autorizacao'] else '{}'::text[] end) t
      where not exists (select from condomifacil.comprovante_verificacao c
                        where c.pedido_id = p.id and c.tipo = t))
    from condomifacil.pedido_verificacao p where p.id = pedido
  $$;
revoke all on function condomifacil.comprovantes_faltantes(uuid) from public;
grant execute on function condomifacil.comprovantes_faltantes(uuid) to app_verificacao;

-- Conta que não é achada conta como envolvida: a dúvida recusa.
create function condomifacil.exigir_nao_interessado(pessoa uuid, email_do_interessado text)
  returns void
  language plpgsql stable
  as $$
begin
  if not exists (select from condomifacil.usuario
                 where id = pessoa and email_normalizado <> email_do_interessado) then
    raise exception 'o interessado não verifica o próprio pedido'
      using errcode = '23514', constraint = 'verificacao_sem_interessado';
  end if;
end
$$;
revoke all on function condomifacil.exigir_nao_interessado(uuid, text) from public;
grant execute on function condomifacil.exigir_nao_interessado(uuid, text) to app_verificacao;

create function condomifacil.verificar_estado_do_pedido() returns trigger
  language plpgsql
  as $$
declare
  passo text := old.estado || '>' || new.estado;
  valido boolean;
begin
  if passo = 'aguardando_comprovantes>em_analise' then
    valido := cardinality(condomifacil.comprovantes_faltantes(new.id)) = 0;
  elsif passo = 'em_analise>aguardando_comprovantes' then
    perform condomifacil.exigir_nao_interessado(condomifacil.usuario_atual(), new.interessado_email);
    valido := new.motivo is not null;
  elsif passo in ('em_analise>aprovada', 'em_analise>recusada',
                  'em_revisao>aprovada', 'em_revisao>recusada') then
    -- Só o gatilho da decisão chega aqui com a linha correspondente.
    valido := exists (select from condomifacil.decisao_verificacao d
      where d.pedido_id = new.id and d.resultado = new.estado
        and d.etapa = case old.estado when 'em_analise' then 'decisao' else 'revisao' end);
  elsif passo = 'recusada>em_revisao' then
    valido := old.contestado_em is null; -- uma única contestação
  end if;
  if valido is not true
     or (passo <> 'recusada>em_revisao'
         and (old.contestado_em, old.motivo_contestacao)
             is distinct from (new.contestado_em, new.motivo_contestacao)) then
    raise exception 'pedido de verificação %: mudança de % não permitida', new.id, passo
      using errcode = '23514', constraint = 'pedido_verificacao_estado';
  end if;
  return new;
end
$$;
revoke all on function condomifacil.verificar_estado_do_pedido() from public;
create trigger pedido_verificacao_estado
  before update on condomifacil.pedido_verificacao
  for each row when (old is distinct from new)
  execute function condomifacil.verificar_estado_do_pedido();

-- Comprovante e decisão travam o pedido: dois envios simultâneos não deixam o pedido parado com
-- todos os tipos presentes, e de duas decisões simultâneas só a primeira acha o estado certo.
create function condomifacil.receber_comprovante() returns trigger
  language plpgsql
  as $$
begin
  if tg_when = 'BEFORE' then
    perform from condomifacil.pedido_verificacao
      where condominio_id = new.condominio_id and id = new.pedido_id
        and estado in ('aguardando_comprovantes', 'em_analise', 'em_revisao')
      for no key update;
    if not found then
      raise exception 'pedido de verificação % não aceita comprovante', new.pedido_id
        using errcode = '23514', constraint = 'pedido_verificacao_estado';
    end if;
    return new;
  end if;
  if cardinality(condomifacil.comprovantes_faltantes(new.pedido_id)) = 0 then
    update condomifacil.pedido_verificacao set estado = 'em_analise'
      where id = new.pedido_id and estado = 'aguardando_comprovantes';
  end if;
  return null;
end
$$;
revoke all on function condomifacil.receber_comprovante() from public;
create trigger comprovante_verificacao_aceito
  before insert on condomifacil.comprovante_verificacao
  for each row execute function condomifacil.receber_comprovante();
create trigger comprovante_verificacao_completa
  after insert on condomifacil.comprovante_verificacao
  for each row execute function condomifacil.receber_comprovante();

create function condomifacil.registrar_decisao() returns trigger
  language plpgsql
  as $$
declare
  email_do_interessado text;
begin
  if tg_when = 'AFTER' then
    update condomifacil.pedido_verificacao
      set estado = new.resultado, motivo = coalesce(new.motivo, motivo)
      where id = new.pedido_id;
    return null;
  end if;
  select interessado_email into email_do_interessado from condomifacil.pedido_verificacao
    where condominio_id = new.condominio_id and id = new.pedido_id
      and estado = case new.etapa when 'decisao' then 'em_analise' else 'em_revisao' end
    for no key update;
  if not found then
    raise exception 'pedido de verificação % não está em %', new.pedido_id, new.etapa
      using errcode = '23514', constraint = 'pedido_verificacao_estado';
  end if;
  perform condomifacil.exigir_nao_interessado(new.decidido_por_id, email_do_interessado);
  if exists (select from condomifacil.decisao_verificacao
             where pedido_id = new.pedido_id and decidido_por_id = new.decidido_por_id) then
    raise exception 'quem decidiu não revisa'
      using errcode = '23514', constraint = 'decisao_verificacao_revisor_independente';
  end if;
  return new;
end
$$;
revoke all on function condomifacil.registrar_decisao() from public;
create trigger decisao_verificacao_valida
  before insert on condomifacil.decisao_verificacao
  for each row execute function condomifacil.registrar_decisao();
create trigger decisao_verificacao_efetiva
  after insert on condomifacil.decisao_verificacao
  for each row execute function condomifacil.registrar_decisao();

-- 7. RLS e grants ------------------------------------------------------------------------------
alter table condomifacil.arquivo enable row level security;
alter table condomifacil.arquivo force row level security;
create policy arquivo_leitura_verificacao on condomifacil.arquivo
  for select to app_verificacao using ((select condomifacil.verificador_atual()));
create policy arquivo_inclusao_verificacao on condomifacil.arquivo
  for insert to app_verificacao with check ((select condomifacil.verificador_atual()));
grant select on condomifacil.arquivo to app_verificacao;
grant insert (id, condominio_id, tipo_midia, tamanho_bytes, hash_conteudo)
  on condomifacil.arquivo to app_verificacao;

alter table condomifacil.pedido_verificacao enable row level security;
alter table condomifacil.pedido_verificacao force row level security;
create policy pedido_verificacao_leitura on condomifacil.pedido_verificacao
  for select to app_verificacao using ((select condomifacil.verificador_atual()));
create policy pedido_verificacao_inclusao on condomifacil.pedido_verificacao
  for insert to app_verificacao
  with check ((select condomifacil.verificador_atual())
              and registrado_por_id = condomifacil.usuario_atual());
create policy pedido_verificacao_andamento on condomifacil.pedido_verificacao
  for update to app_verificacao
  using ((select condomifacil.verificador_atual()))
  with check ((select condomifacil.verificador_atual()));
grant select on condomifacil.pedido_verificacao to app_verificacao;
-- Nasce aguardando comprovantes; registrado_em é o horário do banco.
grant insert (id, condominio_id, evento, interessado_nome, interessado_email, mandato_funcao,
              mandato_inicio, mandato_fim, unidade_identificacao, unidade_bloco_nome,
              encerramento_motivo, encerramento_data, substituicao_inicio,
              substituicao_fim_previsto, registrado_por_id)
  on condomifacil.pedido_verificacao to app_verificacao;
grant update (estado, motivo, motivo_contestacao, contestado_em)
  on condomifacil.pedido_verificacao to app_verificacao;

-- Sem UPDATE nem DELETE nas duas: comprovante e decisão são imutáveis.
alter table condomifacil.comprovante_verificacao enable row level security;
alter table condomifacil.comprovante_verificacao force row level security;
create policy comprovante_verificacao_leitura on condomifacil.comprovante_verificacao
  for select to app_verificacao using ((select condomifacil.verificador_atual()));
create policy comprovante_verificacao_inclusao on condomifacil.comprovante_verificacao
  for insert to app_verificacao with check ((select condomifacil.verificador_atual()));
grant select on condomifacil.comprovante_verificacao to app_verificacao;
grant insert (id, condominio_id, pedido_id, arquivo_id, tipo, hash_conteudo)
  on condomifacil.comprovante_verificacao to app_verificacao;

alter table condomifacil.decisao_verificacao enable row level security;
alter table condomifacil.decisao_verificacao force row level security;
create policy decisao_verificacao_leitura on condomifacil.decisao_verificacao
  for select to app_verificacao using ((select condomifacil.verificador_atual()));
create policy decisao_verificacao_inclusao on condomifacil.decisao_verificacao
  for insert to app_verificacao
  with check ((select condomifacil.verificador_atual())
              and decidido_por_id = condomifacil.usuario_atual());
grant select on condomifacil.decisao_verificacao to app_verificacao;
grant insert (id, condominio_id, pedido_id, etapa, resultado, motivo, decidido_por_id)
  on condomifacil.decisao_verificacao to app_verificacao;
