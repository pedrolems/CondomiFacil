-- Objetivo: retirar o plano Gestão + Suporte e o perfil Suporte: tabelas, colunas, valores e as 6
--   faixas de preço. Ficam um plano (essencial, com os mesmos ids), duas modalidades
--   (com_administradora e autogestao_essencial) e um papel de plataforma (admin). A transição de
--   gestão passa a mudar só o acesso, nunca o plano, a faixa, o ciclo ou o valor.
-- Referência: decisão de Pedro de 29/12/2026 (remover de tudo, sem reescrever migration antiga);
--   RN-PL-01, RN-PL-09, RN 11.1; ADR-001; E7 (sem SECURITY DEFINER).
-- Pré-condições: V202612290001 aplicada. Nenhum dado do que sai: condomínio, transição ou assinatura
--   no Gestão + Suporte, atribuição, autorização ou acesso de suporte, franquia negociada e
--   solicitação marcada como importação inicial. Havendo algum, a migration falha dizendo o que
--   achou e nada muda.
-- Compatibilidade: quebra quem ainda lê ou grava os objetos retirados; a API já não os usa. Nenhum
--   grant ou política nova. A auditoria já gravada não é tocada.
-- Risco de lock: ACCESS EXCLUSIVE até o commit nas nove tabelas do passo 1 e em usuario (alvo das FKs
--   removidas), com leitura das linhas para conferir e validar os CHECKs.
-- Recuperação: forward-only. Local/CI: recriar o banco ("pnpm db:instalar"). Ambiente
--   compartilhado: corrigir por nova migration, nunca editando esta. Se a conferência barrar, decidir
--   o destino dos dados apontados e aplicar de novo.
set local lock_timeout = '5s';
set local statement_timeout = '60s';

-- 1. Conferência -------------------------------------------------------------------------------
-- O dono está sujeito à RLS forçada e leria zero linhas. A força sai só nesta transação, com ACCESS
-- EXCLUSIVE até o commit; row_security = off faz falhar, em vez de filtrar, o que escapasse disso.
alter table condomifacil.condominio no force row level security;
alter table condomifacil.transicao_gestao no force row level security;
alter table condomifacil.assinatura_condominio no force row level security;
alter table condomifacil.solicitacao no force row level security;
alter table condomifacil.atribuicao_plataforma no force row level security;
alter table condomifacil.autorizacao_suporte no force row level security;
alter table condomifacil.acesso_suporte no force row level security;
alter table condomifacil.plano no force row level security;
alter table condomifacil.preco_plano no force row level security;
set local row_security = off;

do $$
declare
  achados text;
begin
  select string_agg(o_que || ': ' || n, '; ' order by ordem) into achados
  from (
    select 1, 'condomínios no Gestão + Suporte', count(*) from condomifacil.condominio
      where modalidade_gestao = 'gestao_suporte'
    union all
    select 2, 'transições do Gestão + Suporte', count(*) from condomifacil.transicao_gestao
      where 'gestao_suporte' in (modalidade_anterior, modalidade_nova)
         or representacao_verificada = 'contrato_gestao_suporte'
    union all
    select 3, 'assinaturas do Gestão + Suporte', count(*)
      from condomifacil.assinatura_condominio a
      join condomifacil.preco_plano pp on pp.id = a.preco_plano_id
      join condomifacil.plano p on p.id = pp.plano_id
      where p.codigo = 'gestao_suporte'
    union all
    select 4, 'atribuições de Suporte', count(*) from condomifacil.atribuicao_plataforma
      where papel = 'suporte'
    union all
    select 5, 'autorizações de suporte', count(*) from condomifacil.autorizacao_suporte
    union all
    select 6, 'acessos de suporte', count(*) from condomifacil.acesso_suporte
    union all
    select 7, 'assinaturas com franquia negociada', count(*)
      from condomifacil.assinatura_condominio where franquia_negociada is not null
    union all
    select 8, 'solicitações de importação inicial', count(*) from condomifacil.solicitacao
      where importacao_inicial
  ) as c (ordem, o_que, n)
  where n > 0;
  if achados is not null then
    raise exception 'Gestão + Suporte ainda em uso, nada foi removido (%)', achados
      using errcode = '55000', hint = 'Decida o destino destes dados antes de aplicar de novo.';
  end if;
end
$$;

-- 2. Suporte -----------------------------------------------------------------------------------
-- Políticas, gatilhos, índices e grants saem com as tabelas.
drop table condomifacil.acesso_suporte;
drop table condomifacil.autorizacao_suporte;
drop function condomifacil.encerrar_acesso_da_autorizacao();
drop function condomifacil.verificar_autorizacao_suporte();

-- O par (id, usuario_id) só era alvo da FK de autorizacao_suporte; o check1 (só o Admin nasce sem
-- concedente) vale sempre com um papel só.
alter table condomifacil.atribuicao_plataforma
  drop constraint atribuicao_plataforma_id_usuario_id_key,
  drop constraint atribuicao_plataforma_check1,
  drop constraint atribuicao_plataforma_papel_check,
  add constraint atribuicao_plataforma_papel_check check (papel = 'admin');

-- 3. Plano e preços ----------------------------------------------------------------------------
-- Só as faixas da carga: preço incluído por outro caminho seguraria o plano pela FK.
delete from condomifacil.preco_plano
  where plano_id = md5('plano:gestao_suporte')::uuid and versao_migracao = '202612280002';
delete from condomifacil.plano where codigo = 'gestao_suporte';
alter table condomifacil.plano
  drop constraint plano_codigo_check,
  add constraint plano_codigo_check check (codigo = 'essencial');

alter table condomifacil.preco_plano
  drop constraint preco_plano_sob_consulta,
  drop column franquia_solicitacoes,
  drop column extra_centavos;
-- Sob consulta: o valor é contratado, por isso nulo, nunca zero.
alter table condomifacil.preco_plano
  add constraint preco_plano_sob_consulta check (sob_consulta = (valor_centavos is null));

alter table condomifacil.assinatura_condominio drop column franquia_negociada;
alter table condomifacil.solicitacao drop column importacao_inicial;

-- 4. Modalidade e transição --------------------------------------------------------------------
alter table condomifacil.condominio
  drop constraint condominio_modalidade_gestao_check,
  add constraint condominio_modalidade_gestao_check
    check (modalidade_gestao in ('com_administradora', 'autogestao_essencial'));

alter table condomifacil.transicao_gestao
  drop constraint transicao_gestao_comercial,
  drop constraint transicao_gestao_check, -- comercial_vigente_desde > acesso_vigente_desde
  drop column comercial_vigente_desde,
  drop constraint transicao_gestao_modalidade_anterior_check,
  drop constraint transicao_gestao_modalidade_nova_check,
  drop constraint transicao_gestao_representacao_verificada_check;
alter table condomifacil.transicao_gestao
  add constraint transicao_gestao_modalidade_anterior_check
    check (modalidade_anterior in ('com_administradora', 'autogestao_essencial')),
  add constraint transicao_gestao_modalidade_nova_check
    check (modalidade_nova in ('com_administradora', 'autogestao_essencial')),
  add constraint transicao_gestao_representacao_verificada_check
    check (representacao_verificada in
      ('mandato_vigente', 'habilitacao_aprovada', 'contrato_administracao'));

-- Os gatilhos diferidos de V202612280006 continuam os mesmos. A transição da transação é a que tem
-- acesso_vigente_desde = now().
create or replace function condomifacil.verificar_gestao_do_condominio() returns trigger
  language plpgsql
  as $$
declare
  alvo uuid := coalesce(to_jsonb(new) ->> 'condominio_id', to_jsonb(new) ->> 'id')::uuid;
  modalidade text;
  administradora uuid;
  t condomifacil.transicao_gestao;
  anterior record;
begin
  select modalidade_gestao into modalidade from condomifacil.condominio where id = alvo;
  if not found then
    raise exception 'condomínio % fora do contexto no commit', alvo
      using errcode = '23514', constraint = 'gestao_do_condominio_coerente';
  end if;
  select administradora_id into administradora from condomifacil.administracao_condominio
    where condominio_id = alvo and fim is null;
  select * into t from condomifacil.transicao_gestao
    where condominio_id = alvo and acesso_vigente_desde = now();

  if t.id is null then
    -- Sem transição, só nasce a primeira administração, junto com o cadastro.
    if tg_table_name = 'condominio'
       or (tg_table_name = 'administracao_condominio'
           and (tg_op = 'UPDATE' or modalidade is distinct from 'com_administradora'
                or exists (select from condomifacil.administracao_condominio
                           where condominio_id = alvo and id <> new.id))) then
      raise exception 'condomínio %: modalidade e administradora só mudam pela transição', alvo
        using errcode = '23514', constraint = 'gestao_so_pela_transicao';
    end if;
  elsif modalidade is distinct from t.modalidade_nova
     or administradora is distinct from t.administradora_id then
    raise exception 'condomínio %: transição registrada e não efetivada', alvo
      using errcode = '23514', constraint = 'gestao_do_condominio_coerente';
  end if;

  if (tg_table_name = 'assinatura_condominio' or t.id is not null)
     and not exists (select from condomifacil.assinatura_condominio
                     where condominio_id = alvo and fim is null) then
    raise exception 'condomínio %: sem assinatura aberta', alvo
      using errcode = '23514', constraint = 'assinatura_aberta';
  end if;

  -- A primeira assinatura é livre, também na transição de condomínio antigo que não tinha nenhuma.
  if tg_table_name = 'assinatura_condominio' and tg_op = 'INSERT' then
    select preco_plano_id, ciclo_dia into anterior from condomifacil.assinatura_condominio
      where condominio_id = alvo and inicio < new.inicio and fim is distinct from inicio
      order by inicio desc limit 1;
    if found and (
      new.inicio <= now()
      or t.id is not null
      or (anterior.preco_plano_id, anterior.ciclo_dia)
           is distinct from (new.preco_plano_id, new.ciclo_dia))
    then
      raise exception 'condomínio %: só muda o valor negociado, no próximo ciclo e fora da transição', alvo
        using errcode = '23514', constraint = 'assinatura_so_valor_negociado';
    end if;
  end if;
  return null;
end
$$;

-- 5. RLS forçada de volta ----------------------------------------------------------------------
alter table condomifacil.condominio force row level security;
alter table condomifacil.transicao_gestao force row level security;
alter table condomifacil.assinatura_condominio force row level security;
alter table condomifacil.solicitacao force row level security;
alter table condomifacil.atribuicao_plataforma force row level security;
alter table condomifacil.plano force row level security;
alter table condomifacil.preco_plano force row level security;
