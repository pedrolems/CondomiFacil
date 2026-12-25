-- Objetivo: estrutura do condomínio do RM-21: condominio.modalidade_gestao e as tabelas de tenant
--   bloco, unidade, portaria e portaria_bloco, com RLS habilitada e forçada.
-- Referência: MER/DER (condominio, bloco, unidade, portaria, portaria_bloco); ADR-001 (RLS por
--   condominio_id); fase 2: E7 (sem SECURITY DEFINER); RM-21, autorizado por Pedro em 25/12/2026.
-- Pré-condições: V202611210001 a V202611240003 aplicadas.
-- Compatibilidade: acrescenta coluna nula em condominio e cria objetos. A coluna "estado" de
--   condominio, bloco e portaria fica fora: a documentação não enumera os valores.
-- Risco de lock: ACCESS EXCLUSIVE breve em condominio (coluna nula, sem reescrita; o CHECK lê as
--   linhas existentes).
-- Recuperação: forward-only. Local/CI: recriar o banco ("pnpm db:instalar"). Ambiente
--   compartilhado: corrigir por nova migration, nunca editando esta.
set local lock_timeout = '5s';
set local statement_timeout = '60s';

-- 1. condominio --------------------------------------------------------------------------------
-- Nula nas linhas existentes; quem preenche é a criação do condomínio (RM-22). app_user só lê.
alter table condomifacil.condominio
  add column modalidade_gestao text
  check (modalidade_gestao in ('com_administradora', 'autogestao_essencial', 'gestao_suporte'));

-- 2. bloco -------------------------------------------------------------------------------------
create table condomifacil.bloco (
  id            uuid primary key default gen_random_uuid(),
  condominio_id uuid not null references condomifacil.condominio (id),
  nome          text not null,
  unique (condominio_id, id),
  unique (condominio_id, nome),
  check (nome <> '')
);

alter table condomifacil.bloco enable row level security;
alter table condomifacil.bloco force row level security;
create policy bloco_leitura_tenant on condomifacil.bloco
  for select to app_user using (condominio_id = condomifacil.condominio_atual());
create policy bloco_inclusao_tenant on condomifacil.bloco
  for insert to app_user with check (condominio_id = condomifacil.condominio_atual());
create policy bloco_alteracao_tenant on condomifacil.bloco
  for update to app_user
  using (condominio_id = condomifacil.condominio_atual())
  with check (condominio_id = condomifacil.condominio_atual());
grant select on condomifacil.bloco to app_user;
grant insert (id, condominio_id, nome) on condomifacil.bloco to app_user;
grant update (nome) on condomifacil.bloco to app_user;

-- 3. unidade -----------------------------------------------------------------------------------
create table condomifacil.unidade (
  id                      uuid primary key default gen_random_uuid(),
  condominio_id           uuid not null references condomifacil.condominio (id),
  -- Nulo em condomínio sem blocos. "Se há blocos, a unidade tem bloco" é regra do serviço: aqui
  -- impediria cadastrar o primeiro bloco com unidades já existentes.
  bloco_id                uuid,
  identificacao           text not null,
  fracao_ideal            numeric,
  situacao_ocupacao       text not null default 'desocupada',
  regularizacao_pendente  boolean not null default false,
  -- Concorrência otimista: o serviço altera com "where versao = :lida" e incrementa.
  versao                  integer not null default 1,
  unique (condominio_id, id),
  foreign key (condominio_id, bloco_id) references condomifacil.bloco (condominio_id, id),
  unique nulls not distinct (condominio_id, bloco_id, identificacao),
  check (identificacao <> ''),
  check (fracao_ideal > 0 and fracao_ideal < 'Infinity'), -- também recusa NaN
  check (situacao_ocupacao in ('residida_pelo_proprietario', 'alugada', 'desocupada')),
  check (versao > 0)
);

alter table condomifacil.unidade enable row level security;
alter table condomifacil.unidade force row level security;
create policy unidade_leitura_tenant on condomifacil.unidade
  for select to app_user using (condominio_id = condomifacil.condominio_atual());
create policy unidade_inclusao_tenant on condomifacil.unidade
  for insert to app_user with check (condominio_id = condomifacil.condominio_atual());
create policy unidade_alteracao_tenant on condomifacil.unidade
  for update to app_user
  using (condominio_id = condomifacil.condominio_atual())
  with check (condominio_id = condomifacil.condominio_atual());
grant select on condomifacil.unidade to app_user;
grant insert (id, condominio_id, bloco_id, identificacao, fracao_ideal, situacao_ocupacao,
              regularizacao_pendente)
  on condomifacil.unidade to app_user;
grant update (bloco_id, identificacao, fracao_ideal, situacao_ocupacao, regularizacao_pendente,
              versao)
  on condomifacil.unidade to app_user;

-- 4. portaria e portaria_bloco -----------------------------------------------------------------
create table condomifacil.portaria (
  id                  uuid primary key default gen_random_uuid(),
  condominio_id       uuid not null references condomifacil.condominio (id),
  nome                text not null,
  atende_todos_blocos boolean not null,
  unique (condominio_id, id),
  check (nome <> '')
);

create table condomifacil.portaria_bloco (
  condominio_id uuid not null references condomifacil.condominio (id),
  portaria_id   uuid not null,
  bloco_id      uuid not null,
  primary key (condominio_id, portaria_id, bloco_id),
  foreign key (condominio_id, portaria_id) references condomifacil.portaria (condominio_id, id),
  foreign key (condominio_id, bloco_id) references condomifacil.bloco (condominio_id, id)
);
create index portaria_bloco_bloco on condomifacil.portaria_bloco (condominio_id, bloco_id);

-- Toda mudança de associação regrava a linha da portaria sem alterá-la: serializa transações
-- concorrentes e agenda a verificação do commit. Portaria inexistente ou de outro tenant não é
-- achada aqui; a FK ou a política recusa a linha em seguida.
create function condomifacil.serializar_pela_portaria() returns trigger
  language plpgsql
  as $$
declare
  linha condomifacil.portaria_bloco := case when tg_op = 'DELETE' then old else new end;
begin
  update condomifacil.portaria set atende_todos_blocos = atende_todos_blocos
    where condominio_id = linha.condominio_id and id = linha.portaria_id;
  return linha;
end
$$;
revoke all on function condomifacil.serializar_pela_portaria() from public;
create trigger portaria_bloco_serializa
  before insert or update or delete on condomifacil.portaria_bloco
  for each row execute function condomifacil.serializar_pela_portaria();

-- Diferida e sem SECURITY DEFINER, como documento_exige_versao: roda com o papel de quem escreveu.
-- Portaria invisível no commit (contexto trocado no meio da transação) é recusada.
create function condomifacil.verificar_blocos_da_portaria() returns trigger
  language plpgsql
  as $$
declare
  todos boolean;
begin
  select p.atende_todos_blocos into todos from condomifacil.portaria p
    where p.condominio_id = new.condominio_id and p.id = new.id;
  if todos is null or todos = exists (
    select from condomifacil.portaria_bloco pb
    where pb.condominio_id = new.condominio_id and pb.portaria_id = new.id
  ) then
    raise exception 'portaria %: exige bloco associado, ou nenhum se atende todos', new.id
      using errcode = '23514', constraint = 'portaria_blocos_coerentes';
  end if;
  return null;
end
$$;
revoke all on function condomifacil.verificar_blocos_da_portaria() from public;
create constraint trigger portaria_blocos_coerentes
  after insert or update of atende_todos_blocos on condomifacil.portaria
  deferrable initially deferred
  for each row execute function condomifacil.verificar_blocos_da_portaria();

alter table condomifacil.portaria enable row level security;
alter table condomifacil.portaria force row level security;
create policy portaria_leitura_tenant on condomifacil.portaria
  for select to app_user using (condominio_id = condomifacil.condominio_atual());
create policy portaria_inclusao_tenant on condomifacil.portaria
  for insert to app_user with check (condominio_id = condomifacil.condominio_atual());
create policy portaria_alteracao_tenant on condomifacil.portaria
  for update to app_user
  using (condominio_id = condomifacil.condominio_atual())
  with check (condominio_id = condomifacil.condominio_atual());
grant select on condomifacil.portaria to app_user;
grant insert (id, condominio_id, nome, atende_todos_blocos) on condomifacil.portaria to app_user;
grant update (nome, atende_todos_blocos) on condomifacil.portaria to app_user;

alter table condomifacil.portaria_bloco enable row level security;
alter table condomifacil.portaria_bloco force row level security;
create policy portaria_bloco_leitura_tenant on condomifacil.portaria_bloco
  for select to app_user using (condominio_id = condomifacil.condominio_atual());
create policy portaria_bloco_inclusao_tenant on condomifacil.portaria_bloco
  for insert to app_user with check (condominio_id = condomifacil.condominio_atual());
-- Única tabela do RM-21 com DELETE: trocar os blocos atendidos é remover e incluir associações.
create policy portaria_bloco_exclusao_tenant on condomifacil.portaria_bloco
  for delete to app_user using (condominio_id = condomifacil.condominio_atual());
grant select, insert, delete on condomifacil.portaria_bloco to app_user;
