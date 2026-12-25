-- Objetivo: pessoas nas unidades (RM-21): vinculo_condominio, contrato_locacao, versao_locacao,
--   vinculo_unidade e episodio_moradia, com RLS habilitada e forçada. O titular lê os próprios
--   vinculo_condominio sem condomínio aberto (E7), para escolher onde entrar.
-- Referência: MER/DER (tabelas acima); ADR-001; fase 2: E7 (sem SECURITY DEFINER); RN-CD-25
--   (retorno cria episódio novo), RN-CD-26 (um proprietário representante por unidade); RM-21,
--   autorizado por Pedro em 25/12/2026.
-- Pré-condições: V202612250001 aplicada (unidade).
-- Compatibilidade: só cria objetos. Sem coluna "estado" em vinculo_condominio e contrato_locacao:
--   os valores não estão enumerados; vale a vigência (fim ou encerrado_em nulo = vigente).
-- Risco de lock: SHARE ROW EXCLUSIVE breve em condominio, unidade e usuario (FKs de tabelas novas).
-- Recuperação: forward-only. Local/CI: recriar o banco ("pnpm db:instalar"). Ambiente
--   compartilhado: corrigir por nova migration, nunca editando esta.
set local lock_timeout = '5s';
set local statement_timeout = '60s';

-- Vigências são [inicio, fim). Os índices "um vigente" usam "fim is null", então um fim futuro
-- deixaria dois vigentes ao mesmo tempo: fim só registra encerramento já ocorrido. fim = inicio
-- (intervalo vazio) cancela o que nem começou.
create function condomifacil.recusar_fim_futuro() returns trigger
  language plpgsql
  as $$
declare
  linha jsonb := to_jsonb(new);
  fim timestamptz := coalesce(linha ->> 'fim', linha ->> 'encerrado_em');
begin
  if fim > clock_timestamp() and fim > new.inicio then
    raise exception 'fim de vigência no futuro em %', tg_table_name
      using errcode = '23514', constraint = 'fim_nao_futuro';
  end if;
  return new;
end
$$;
revoke all on function condomifacil.recusar_fim_futuro() from public;

-- 1. vinculo_condominio ------------------------------------------------------------------------
create table condomifacil.vinculo_condominio (
  id            uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condomifacil.condominio (id),
  usuario_id    uuid not null references condomifacil.usuario (id),
  inicio        timestamptz not null,
  fim           timestamptz,
  unique (condominio_id, id),
  check (fim >= inicio)
);
create unique index vinculo_condominio_vigente on condomifacil.vinculo_condominio
  (condominio_id, usuario_id) where fim is null;
create index vinculo_condominio_usuario on condomifacil.vinculo_condominio (usuario_id);
create trigger vinculo_condominio_fim_nao_futuro
  before insert or update on condomifacil.vinculo_condominio
  for each row execute function condomifacil.recusar_fim_futuro();

alter table condomifacil.vinculo_condominio enable row level security;
alter table condomifacil.vinculo_condominio force row level security;
create policy vinculo_condominio_leitura_tenant on condomifacil.vinculo_condominio
  for select to app_user using (condominio_id = condomifacil.condominio_atual());
-- E7: só leitura e só sem condomínio aberto, para nunca somar ao contexto de um condomínio.
create policy vinculo_condominio_leitura_titular on condomifacil.vinculo_condominio
  for select to app_user
  using (condomifacil.condominio_atual() is null and usuario_id = condomifacil.usuario_atual());
create policy vinculo_condominio_inclusao_tenant on condomifacil.vinculo_condominio
  for insert to app_user with check (condominio_id = condomifacil.condominio_atual());
-- Aqui e nas demais vigências, o app_user só encerra: linha encerrada não casa com o USING.
create policy vinculo_condominio_encerramento_tenant on condomifacil.vinculo_condominio
  for update to app_user
  using (condominio_id = condomifacil.condominio_atual() and fim is null)
  with check (condominio_id = condomifacil.condominio_atual());
grant select on condomifacil.vinculo_condominio to app_user;
grant insert (id, condominio_id, usuario_id, inicio, fim)
  on condomifacil.vinculo_condominio to app_user;
grant update (fim) on condomifacil.vinculo_condominio to app_user;

-- 2. contrato_locacao --------------------------------------------------------------------------
create table condomifacil.contrato_locacao (
  id                   uuid primary key default gen_random_uuid(),
  condominio_id        uuid not null references condomifacil.condominio (id),
  unidade_id           uuid not null,
  inquilino_vinculo_id uuid not null,
  inicio               timestamptz not null,
  encerrado_em         timestamptz,
  unique (condominio_id, id),
  -- Alvos das FKs de vinculo_unidade: mesma unidade e mesmo inquilino.
  unique (condominio_id, id, unidade_id),
  unique (condominio_id, id, unidade_id, inquilino_vinculo_id),
  foreign key (condominio_id, unidade_id) references condomifacil.unidade (condominio_id, id),
  foreign key (condominio_id, inquilino_vinculo_id)
    references condomifacil.vinculo_condominio (condominio_id, id),
  check (encerrado_em >= inicio)
);
create unique index contrato_locacao_ativo on condomifacil.contrato_locacao
  (condominio_id, unidade_id) where encerrado_em is null;
create index contrato_locacao_unidade on condomifacil.contrato_locacao (condominio_id, unidade_id);
create index contrato_locacao_inquilino on condomifacil.contrato_locacao
  (condominio_id, inquilino_vinculo_id);
create trigger contrato_locacao_fim_nao_futuro
  before insert or update on condomifacil.contrato_locacao
  for each row execute function condomifacil.recusar_fim_futuro();

alter table condomifacil.contrato_locacao enable row level security;
alter table condomifacil.contrato_locacao force row level security;
create policy contrato_locacao_leitura_tenant on condomifacil.contrato_locacao
  for select to app_user using (condominio_id = condomifacil.condominio_atual());
create policy contrato_locacao_inclusao_tenant on condomifacil.contrato_locacao
  for insert to app_user with check (condominio_id = condomifacil.condominio_atual());
create policy contrato_locacao_encerramento_tenant on condomifacil.contrato_locacao
  for update to app_user
  using (condominio_id = condomifacil.condominio_atual() and encerrado_em is null)
  with check (condominio_id = condomifacil.condominio_atual());
grant select on condomifacil.contrato_locacao to app_user;
grant insert (id, condominio_id, unidade_id, inquilino_vinculo_id, inicio, encerrado_em)
  on condomifacil.contrato_locacao to app_user;
grant update (encerrado_em) on condomifacil.contrato_locacao to app_user;

-- 3. versao_locacao ----------------------------------------------------------------------------
create table condomifacil.versao_locacao (
  id                  uuid primary key default gen_random_uuid(),
  condominio_id       uuid not null references condomifacil.condominio (id),
  contrato_locacao_id uuid not null,
  numero              integer not null,
  inicio_contratual   date not null,
  -- Fim EXCLUSIVO (dia seguinte ao último dia do contrato); nulo = prazo indeterminado.
  fim_contratual      date,
  registrado_por_id   uuid not null references condomifacil.usuario (id),
  registrado_em       timestamptz not null default now(),
  motivo              text,
  unique (condominio_id, id),
  unique (condominio_id, contrato_locacao_id, numero),
  foreign key (condominio_id, contrato_locacao_id)
    references condomifacil.contrato_locacao (condominio_id, id),
  check (numero > 0),
  check (fim_contratual > inicio_contratual),
  check (motivo <> '')
);

alter table condomifacil.versao_locacao enable row level security;
alter table condomifacil.versao_locacao force row level security;
create policy versao_locacao_leitura_tenant on condomifacil.versao_locacao
  for select to app_user using (condominio_id = condomifacil.condominio_atual());
create policy versao_locacao_inclusao_tenant on condomifacil.versao_locacao
  for insert to app_user
  with check (condominio_id = condomifacil.condominio_atual()
              and registrado_por_id = condomifacil.usuario_atual());
grant select on condomifacil.versao_locacao to app_user;
-- Imutável: sem UPDATE e DELETE; mudança é nova versão. registrado_em é o horário do banco.
grant insert (id, condominio_id, contrato_locacao_id, numero, inicio_contratual, fim_contratual,
              registrado_por_id, motivo)
  on condomifacil.versao_locacao to app_user;

-- 4. vinculo_unidade ---------------------------------------------------------------------------
create table condomifacil.vinculo_unidade (
  id                    uuid primary key default gen_random_uuid(),
  condominio_id         uuid not null references condomifacil.condominio (id),
  vinculo_condominio_id uuid not null,
  unidade_id            uuid not null,
  tipo                  text not null,
  inicio                timestamptz not null,
  fim                   timestamptz,
  contrato_locacao_id   uuid,
  responsavel_vinculo_id uuid,
  -- Só para a FK: preenchida no inquilino, exige que ele seja o inquilino do contrato. No
  -- dependente é nula e a FK não se aplica (MATCH SIMPLE).
  inquilino_vinculo_id  uuid generated always as
    (case when tipo = 'inquilino' then vinculo_condominio_id end) stored,
  unique (condominio_id, id),
  unique (condominio_id, id, unidade_id),
  foreign key (condominio_id, vinculo_condominio_id)
    references condomifacil.vinculo_condominio (condominio_id, id),
  foreign key (condominio_id, unidade_id) references condomifacil.unidade (condominio_id, id),
  foreign key (condominio_id, contrato_locacao_id, unidade_id)
    references condomifacil.contrato_locacao (condominio_id, id, unidade_id),
  constraint vinculo_unidade_inquilino_do_contrato
    foreign key (condominio_id, contrato_locacao_id, unidade_id, inquilino_vinculo_id)
    references condomifacil.contrato_locacao (condominio_id, id, unidade_id, inquilino_vinculo_id),
  constraint vinculo_unidade_responsavel_mesma_unidade
    foreign key (condominio_id, responsavel_vinculo_id, unidade_id)
    references condomifacil.vinculo_unidade (condominio_id, id, unidade_id),
  check (tipo in ('proprietario_representante', 'inquilino', 'dependente')),
  check (tipo <> 'inquilino' or contrato_locacao_id is not null),
  check (tipo <> 'proprietario_representante' or contrato_locacao_id is null),
  check ((tipo = 'dependente') = (responsavel_vinculo_id is not null)),
  check (fim >= inicio)
);
-- RN-CD-26.
create unique index vinculo_unidade_proprietario_vigente on condomifacil.vinculo_unidade
  (condominio_id, unidade_id) where tipo = 'proprietario_representante' and fim is null;
create index vinculo_unidade_unidade on condomifacil.vinculo_unidade (condominio_id, unidade_id);
create index vinculo_unidade_pessoa on condomifacil.vinculo_unidade
  (condominio_id, vinculo_condominio_id);
create index vinculo_unidade_contrato on condomifacil.vinculo_unidade
  (condominio_id, contrato_locacao_id) where contrato_locacao_id is not null;
create index vinculo_unidade_responsavel on condomifacil.vinculo_unidade
  (condominio_id, responsavel_vinculo_id) where responsavel_vinculo_id is not null;
create trigger vinculo_unidade_fim_nao_futuro
  before insert or update on condomifacil.vinculo_unidade
  for each row execute function condomifacil.recusar_fim_futuro();

-- O que a FK do responsável não cobre: ele não é dependente e tem o mesmo contrato (nulo no
-- proprietário). As colunas lidas são imutáveis para o app_user, então basta verificar na escrita.
create function condomifacil.verificar_responsavel_do_dependente() returns trigger
  language plpgsql
  as $$
begin
  if exists (
    select from condomifacil.vinculo_unidade r
    where r.condominio_id = new.condominio_id and r.id = new.responsavel_vinculo_id
      and (r.tipo = 'dependente' or r.contrato_locacao_id is distinct from new.contrato_locacao_id)
  ) then
    raise exception 'dependente % com responsável dependente ou de outro contrato', new.id
      using errcode = '23514', constraint = 'vinculo_unidade_responsavel_valido';
  end if;
  return null;
end
$$;
revoke all on function condomifacil.verificar_responsavel_do_dependente() from public;
create trigger vinculo_unidade_responsavel_valido
  after insert or update on condomifacil.vinculo_unidade
  for each row when (new.tipo = 'dependente')
  execute function condomifacil.verificar_responsavel_do_dependente();

alter table condomifacil.vinculo_unidade enable row level security;
alter table condomifacil.vinculo_unidade force row level security;
create policy vinculo_unidade_leitura_tenant on condomifacil.vinculo_unidade
  for select to app_user using (condominio_id = condomifacil.condominio_atual());
create policy vinculo_unidade_inclusao_tenant on condomifacil.vinculo_unidade
  for insert to app_user with check (condominio_id = condomifacil.condominio_atual());
create policy vinculo_unidade_encerramento_tenant on condomifacil.vinculo_unidade
  for update to app_user
  using (condominio_id = condomifacil.condominio_atual() and fim is null)
  with check (condominio_id = condomifacil.condominio_atual());
grant select on condomifacil.vinculo_unidade to app_user;
grant insert (id, condominio_id, vinculo_condominio_id, unidade_id, tipo, inicio, fim,
              contrato_locacao_id, responsavel_vinculo_id)
  on condomifacil.vinculo_unidade to app_user;
grant update (fim) on condomifacil.vinculo_unidade to app_user;

-- 5. episodio_moradia --------------------------------------------------------------------------
create table condomifacil.episodio_moradia (
  id                 uuid primary key default gen_random_uuid(),
  condominio_id      uuid not null references condomifacil.condominio (id),
  vinculo_unidade_id uuid not null,
  inicio             timestamptz not null,
  fim                timestamptz,
  unique (condominio_id, id),
  foreign key (condominio_id, vinculo_unidade_id)
    references condomifacil.vinculo_unidade (condominio_id, id),
  check (fim >= inicio)
);
create index episodio_moradia_vinculo on condomifacil.episodio_moradia
  (condominio_id, vinculo_unidade_id);
create trigger episodio_moradia_fim_nao_futuro
  before insert or update on condomifacil.episodio_moradia
  for each row execute function condomifacil.recusar_fim_futuro();

-- Sem sobreposição por pessoa e unidade, mesmo entre vínculos diferentes da pessoa. Regravar a
-- linha da unidade sem alterá-la serializa os escritores (dispensa btree_gist): quem espera relê
-- os episódios já commitados no READ COMMITTED e recebe 40001 no REPEATABLE READ.
create function condomifacil.verificar_sobreposicao_de_episodio() returns trigger
  language plpgsql
  as $$
declare
  alvo record;
begin
  select vu.unidade_id, vc.usuario_id into alvo
    from condomifacil.vinculo_unidade vu
    join condomifacil.vinculo_condominio vc
      on vc.condominio_id = vu.condominio_id and vc.id = vu.vinculo_condominio_id
    where vu.condominio_id = new.condominio_id and vu.id = new.vinculo_unidade_id;
  update condomifacil.unidade set regularizacao_pendente = regularizacao_pendente
    where condominio_id = new.condominio_id and id = alvo.unidade_id;
  if exists (
    select from condomifacil.episodio_moradia e
    join condomifacil.vinculo_unidade vu
      on vu.condominio_id = e.condominio_id and vu.id = e.vinculo_unidade_id
    join condomifacil.vinculo_condominio vc
      on vc.condominio_id = vu.condominio_id and vc.id = vu.vinculo_condominio_id
    where e.condominio_id = new.condominio_id and e.id <> new.id
      and vu.unidade_id = alvo.unidade_id and vc.usuario_id = alvo.usuario_id
      and tstzrange(e.inicio, e.fim) && tstzrange(new.inicio, new.fim)
  ) then
    raise exception 'episódio de moradia % sobreposto', new.id
      using errcode = '23P01', constraint = 'episodio_moradia_sem_sobreposicao';
  end if;
  return null;
end
$$;
revoke all on function condomifacil.verificar_sobreposicao_de_episodio() from public;
create trigger episodio_moradia_sem_sobreposicao
  after insert or update on condomifacil.episodio_moradia
  for each row execute function condomifacil.verificar_sobreposicao_de_episodio();

alter table condomifacil.episodio_moradia enable row level security;
alter table condomifacil.episodio_moradia force row level security;
create policy episodio_moradia_leitura_tenant on condomifacil.episodio_moradia
  for select to app_user using (condominio_id = condomifacil.condominio_atual());
create policy episodio_moradia_inclusao_tenant on condomifacil.episodio_moradia
  for insert to app_user with check (condominio_id = condomifacil.condominio_atual());
-- RN-CD-25: o encerrado não é reescrito; o retorno é um episódio novo.
create policy episodio_moradia_encerramento_tenant on condomifacil.episodio_moradia
  for update to app_user
  using (condominio_id = condomifacil.condominio_atual() and fim is null)
  with check (condominio_id = condomifacil.condominio_atual());
grant select on condomifacil.episodio_moradia to app_user;
grant insert (id, condominio_id, vinculo_unidade_id, inicio, fim)
  on condomifacil.episodio_moradia to app_user;
grant update (fim) on condomifacil.episodio_moradia to app_user;
