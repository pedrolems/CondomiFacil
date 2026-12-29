-- Objetivo: assinatura_condominio e transicao_gestao (tenant), com RLS habilitada e forçada, e a
--   garantia de que modalidade, administradora e plano só mudam por uma transição registrada na
--   mesma transação.
-- Referência: pacote da fase 2, seção 6.3 (decisões 1, 2, 6, 11 e 17); RN-PL-01, 06, 07 e 09; RN 11.1;
--   MER/DER, 4.3 (assinatura_condominio) e 4.13 (transicao_gestao); contrato TransicaoPlataforma e
--   AssinaturaPlataforma; ADR-001; E7 (sem SECURITY DEFINER).
-- Pré-condições: V202612280001 a V202612280005 aplicadas.
-- Compatibilidade: cria objetos e gatilhos em condominio (só na troca de modalidade) e em
--   administracao_condominio. Condomínio anterior sem assinatura continua válido até a primeira
--   transição.
-- Risco de lock: SHARE ROW EXCLUSIVE breve em condominio e administracao_condominio (gatilhos e FKs).
-- Recuperação: forward-only. Local/CI: recriar o banco ("pnpm db:instalar"). Ambiente
--   compartilhado: corrigir por nova migration, nunca editando esta.
set local lock_timeout = '5s';
set local statement_timeout = '60s';

-- 1. assinatura_condominio ---------------------------------------------------------------------
-- fim pode ser futuro, como em mandato: a mudança comercial fecha a atual no início do próximo ciclo
-- e inclui a agendada a partir dele. Vigente = agora em [inicio, fim). Trocar a agendada antes de
-- começar = cancelá-la (fim = inicio) e incluir outra.
create table condomifacil.assinatura_condominio (
  id                       uuid primary key default gen_random_uuid(),
  condominio_id            uuid not null references condomifacil.condominio (id),
  preco_plano_id           uuid not null references condomifacil.preco_plano (id),
  inicio                   timestamptz not null,
  fim                      timestamptz,
  ciclo_dia                smallint not null check (ciclo_dia between 1 and 28),
  valor_negociado_centavos bigint check (valor_negociado_centavos > 0),
  franquia_negociada       integer check (franquia_negociada > 0),
  unique (condominio_id, id),
  check (fim >= inicio),
  constraint assinatura_condominio_uma_vigente exclude using gist (
    condomifacil.chave_uuid(condominio_id, condominio_id, '[]') with &&,
    tstzrange(inicio, fim) with &&)
);
create index assinatura_condominio_preco on condomifacil.assinatura_condominio (preco_plano_id);

alter table condomifacil.assinatura_condominio enable row level security;
alter table condomifacil.assinatura_condominio force row level security;
create policy assinatura_condominio_leitura on condomifacil.assinatura_condominio
  for select to app_user
  using (condominio_id = condomifacil.condominio_atual() or condomifacil.escopo_plataforma());
create policy assinatura_condominio_inclusao_plataforma on condomifacil.assinatura_condominio
  for insert to app_user with check (condomifacil.escopo_plataforma());
-- Só fecha a aberta, nunca com efeito retroativo (RN-PL-01).
create policy assinatura_condominio_fechamento_plataforma on condomifacil.assinatura_condominio
  for update to app_user
  using (condomifacil.escopo_plataforma() and fim is null)
  with check (condomifacil.escopo_plataforma() and fim > clock_timestamp());
grant select on condomifacil.assinatura_condominio to app_user;
grant insert (id, condominio_id, preco_plano_id, inicio, ciclo_dia, valor_negociado_centavos,
              franquia_negociada)
  on condomifacil.assinatura_condominio to app_user;
grant update (fim) on condomifacil.assinatura_condominio to app_user;

-- 2. transicao_gestao --------------------------------------------------------------------------
create table condomifacil.transicao_gestao (
  id                       uuid primary key default gen_random_uuid(),
  condominio_id            uuid not null references condomifacil.condominio (id),
  modalidade_anterior      text not null
    check (modalidade_anterior in ('com_administradora', 'autogestao_essencial', 'gestao_suporte')),
  modalidade_nova          text not null
    check (modalidade_nova in ('com_administradora', 'autogestao_essencial', 'gestao_suporte')),
  administradora_id        uuid references condomifacil.administradora (id),
  autoridade_solicitante   text not null check (autoridade_solicitante in
    ('administradora', 'sindico', 'subsindico', 'conselho_fiscal', 'assembleia')),
  representacao_verificada text not null check (representacao_verificada in
    ('mandato_vigente', 'habilitacao_aprovada', 'contrato_administracao', 'contrato_gestao_suporte')),
  -- Sempre o horário da própria transação: a transição é imediata.
  acesso_vigente_desde     timestamptz not null default now(),
  comercial_vigente_desde  timestamptz,
  registrado_por_id        uuid not null references condomifacil.usuario (id),
  unique (condominio_id, id),
  unique (condominio_id, acesso_vigente_desde),
  constraint transicao_gestao_administradora check (
    (modalidade_nova = 'com_administradora') = (administradora_id is not null)),
  constraint transicao_gestao_sem_mudanca check (
    modalidade_nova <> modalidade_anterior or modalidade_nova = 'com_administradora'),
  -- Só quando o plano muda, ou seja, ao entrar no Gestão + Suporte ou sair dele.
  constraint transicao_gestao_comercial check (
    ('gestao_suporte' in (modalidade_nova, modalidade_anterior))
      = (comercial_vigente_desde is not null)),
  check (comercial_vigente_desde > acesso_vigente_desde)
);
create index transicao_gestao_administradora_fk on condomifacil.transicao_gestao (administradora_id)
  where administradora_id is not null;

-- Incluir a transição é o primeiro passo: trava o condomínio e confere o estado de partida. Duas
-- transições simultâneas: a segunda espera, relê a modalidade e é recusada.
create function condomifacil.verificar_transicao() returns trigger
  language plpgsql
  as $$
declare
  atual text;
  pendentes integer;
begin
  select modalidade_gestao into atual from condomifacil.condominio
    where id = new.condominio_id for no key update;
  if atual is distinct from new.modalidade_anterior
     or exists (select from condomifacil.administracao_condominio
                where condominio_id = new.condominio_id and fim is null
                  and administradora_id = new.administradora_id) then
    raise exception 'transição sem mudança ou com modalidade anterior desatualizada'
      using errcode = '23514', constraint = 'transicao_gestao_sem_mudanca';
  end if;
  if new.modalidade_nova = 'autogestao_essencial' then
    update condomifacil.apuracao_condominio set unidades = unidades
      where condominio_id = new.condominio_id returning solicitacoes_pendentes into pendentes;
    if pendentes > 0 then
      raise exception 'transição para autogestão com solicitações pendentes'
        using errcode = '23514', constraint = 'transicao_gestao_solicitacoes_pendentes';
    end if;
    -- Vigente ou com posse marcada (habilitação aprovada). Travar espera o encerramento de mandato
    -- em curso e relê a linha.
    perform from condomifacil.vigencia_sindico
      where condominio_id = new.condominio_id
        and (fim is null or fim > clock_timestamp()) and fim is distinct from inicio
      for no key update;
    if not found then
      raise exception 'transição para autogestão sem síndico'
        using errcode = '23514', constraint = 'transicao_gestao_sem_sindico';
    end if;
  end if;
  return new;
end
$$;
revoke all on function condomifacil.verificar_transicao() from public;
create trigger transicao_gestao_valida
  before insert on condomifacil.transicao_gestao
  for each row execute function condomifacil.verificar_transicao();

alter table condomifacil.transicao_gestao enable row level security;
alter table condomifacil.transicao_gestao force row level security;
create policy transicao_gestao_leitura_plataforma on condomifacil.transicao_gestao
  for select to app_user using (condomifacil.escopo_plataforma());
create policy transicao_gestao_inclusao_plataforma on condomifacil.transicao_gestao
  for insert to app_user
  with check (condomifacil.escopo_plataforma()
              and registrado_por_id = condomifacil.usuario_atual());
grant select on condomifacil.transicao_gestao to app_user;
-- Imutável: sem UPDATE e DELETE. acesso_vigente_desde é o horário do banco.
grant insert (id, condominio_id, modalidade_anterior, modalidade_nova, administradora_id,
              autoridade_solicitante, representacao_verificada, comercial_vigente_desde,
              registrado_por_id)
  on condomifacil.transicao_gestao to app_user;

-- 3. Coerência no commit -----------------------------------------------------------------------
-- Diferida e com o papel de quem escreveu, como unidade_habilitado_coerente. A transição da
-- transação é a que tem acesso_vigente_desde = now().
create function condomifacil.verificar_gestao_do_condominio() returns trigger
  language plpgsql
  as $$
declare
  alvo uuid := coalesce(to_jsonb(new) ->> 'condominio_id', to_jsonb(new) ->> 'id')::uuid;
  modalidade text;
  administradora uuid;
  t condomifacil.transicao_gestao;
  aberta record;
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
     or administradora is distinct from t.administradora_id
     or (modalidade <> 'gestao_suporte'
         and exists (select from condomifacil.autorizacao_suporte
                     where condominio_id = alvo and fim is null)) then
    raise exception 'condomínio %: transição registrada e não efetivada', alvo
      using errcode = '23514', constraint = 'gestao_do_condominio_coerente';
  end if;

  if tg_table_name = 'assinatura_condominio' or t.id is not null then
    select a.inicio, p.codigo into aberta
      from condomifacil.assinatura_condominio a
      join condomifacil.preco_plano pp on pp.id = a.preco_plano_id
      join condomifacil.plano p on p.id = pp.plano_id
      where a.condominio_id = alvo and a.fim is null;
    if aberta.codigo is distinct from
         (case modalidade when 'gestao_suporte' then 'gestao_suporte' else 'essencial' end)
       or aberta.inicio <> t.comercial_vigente_desde then
      raise exception 'condomínio %: assinatura incoerente com a modalidade', alvo
        using errcode = '23514', constraint = 'assinatura_coerente_com_modalidade';
    end if;
  end if;

  if tg_table_name = 'assinatura_condominio' and tg_op = 'INSERT' then
    select preco_plano_id, ciclo_dia into anterior from condomifacil.assinatura_condominio
      where condominio_id = alvo and inicio < new.inicio and fim is distinct from inicio
      order by inicio desc limit 1;
    if found and (
      new.inicio <= now()
      or ((anterior.preco_plano_id, anterior.ciclo_dia)
            is distinct from (new.preco_plano_id, new.ciclo_dia)
          and not exists (select from condomifacil.transicao_gestao
                          where condominio_id = alvo and comercial_vigente_desde = new.inicio)))
    then
      raise exception 'condomínio %: fora da transição só muda o valor negociado, no próximo ciclo', alvo
        using errcode = '23514', constraint = 'assinatura_so_valor_negociado';
    end if;
  end if;
  return null;
end
$$;
revoke all on function condomifacil.verificar_gestao_do_condominio() from public;
create constraint trigger condominio_gestao_coerente
  after update of modalidade_gestao on condomifacil.condominio
  deferrable initially deferred
  for each row when (old.modalidade_gestao is distinct from new.modalidade_gestao)
  execute function condomifacil.verificar_gestao_do_condominio();
create constraint trigger administracao_condominio_gestao_coerente
  after insert or update on condomifacil.administracao_condominio
  deferrable initially deferred
  for each row execute function condomifacil.verificar_gestao_do_condominio();
create constraint trigger assinatura_condominio_coerente
  after insert or update on condomifacil.assinatura_condominio
  deferrable initially deferred
  for each row execute function condomifacil.verificar_gestao_do_condominio();
create constraint trigger transicao_gestao_efetivada
  after insert on condomifacil.transicao_gestao
  deferrable initially deferred
  for each row execute function condomifacil.verificar_gestao_do_condominio();
