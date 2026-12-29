-- Objetivo: atribuicao_plataforma (global: Admin e Suporte), autorizacao_suporte e acesso_suporte
--   (tenant), com RLS habilitada e forçada, e a leitura e o pré-cadastro de usuario pelo escopo
--   'plataforma', limitados à equipe das administradoras, à plataforma e ao e-mail exato.
-- Referência: pacote da fase 2, seção 6.3 (decisões 3 e 10); RN-CD-16, SEG-13, RN-PL-06; E5 (primeira
--   atribuição só por fixture); MER/DER (atribuicao_plataforma, autorizacao_suporte, acesso_suporte);
--   política de acesso, 5.2 e 5.3; ADR-001; E7 (sem SECURITY DEFINER).
-- Pré-condições: V202612280003 e V202612260001 (email_pre_cadastro()) aplicadas.
-- Compatibilidade: cria objetos e acrescenta políticas permissivas em usuario, que só valem no
--   escopo 'plataforma'. Nenhuma operação do contrato cria atribuição: o app_user só lê.
-- Risco de lock: ACCESS EXCLUSIVE breve em usuario (CREATE POLICY); SHARE ROW EXCLUSIVE breve em
--   condominio (FKs de tabelas novas).
-- Recuperação: forward-only. Local/CI: recriar o banco ("pnpm db:instalar"). Ambiente
--   compartilhado: corrigir por nova migration, nunca editando esta.
set local lock_timeout = '5s';
set local statement_timeout = '60s';

-- 1. atribuicao_plataforma ---------------------------------------------------------------------
create table condomifacil.atribuicao_plataforma (
  id                    uuid primary key default gen_random_uuid(),
  usuario_id            uuid not null references condomifacil.usuario (id),
  papel                 text not null check (papel in ('admin', 'suporte')),
  inicio                timestamptz not null,
  fim                   timestamptz,
  -- Nulo só no Admin de origem, que não tem quem o conceda (E5).
  concedente_usuario_id uuid references condomifacil.usuario (id),
  concedida_em          timestamptz not null default now(),
  unique (id, usuario_id),
  check (fim >= inicio),
  check (concedente_usuario_id is not null or papel = 'admin'),
  constraint atribuicao_sem_autoconcessao check (concedente_usuario_id <> usuario_id)
);
create unique index atribuicao_plataforma_vigente on condomifacil.atribuicao_plataforma
  (usuario_id, papel) where fim is null;
create trigger atribuicao_plataforma_fim_nao_futuro
  before insert or update on condomifacil.atribuicao_plataforma
  for each row execute function condomifacil.recusar_fim_futuro();

alter table condomifacil.atribuicao_plataforma enable row level security;
alter table condomifacil.atribuicao_plataforma force row level security;
create policy atribuicao_plataforma_leitura on condomifacil.atribuicao_plataforma
  for select to app_user
  using (usuario_id = condomifacil.usuario_atual() or condomifacil.escopo_plataforma());
grant select on condomifacil.atribuicao_plataforma to app_user;

-- 2. autorizacao_suporte -----------------------------------------------------------------------
create table condomifacil.autorizacao_suporte (
  id                       uuid primary key default gen_random_uuid(),
  condominio_id            uuid not null references condomifacil.condominio (id),
  usuario_id               uuid not null references condomifacil.usuario (id),
  atribuicao_plataforma_id uuid not null,
  inicio                   timestamptz not null, -- pode ser futuro
  fim                      timestamptz,
  concedido_por_id         uuid not null references condomifacil.usuario (id),
  unique (condominio_id, id),
  foreign key (atribuicao_plataforma_id, usuario_id)
    references condomifacil.atribuicao_plataforma (id, usuario_id),
  check (fim >= inicio),
  constraint autorizacao_suporte_sem_autoconcessao check (concedido_por_id <> usuario_id)
);
create unique index autorizacao_suporte_vigente on condomifacil.autorizacao_suporte
  (condominio_id, usuario_id) where fim is null;
create index autorizacao_suporte_usuario on condomifacil.autorizacao_suporte (usuario_id);
create trigger autorizacao_suporte_fim_nao_futuro
  before insert or update on condomifacil.autorizacao_suporte
  for each row execute function condomifacil.recusar_fim_futuro();

-- O FOR SHARE no condomínio espera uma transição em curso, que trava a mesma linha.
create function condomifacil.verificar_autorizacao_suporte() returns trigger
  language plpgsql
  as $$
begin
  if new.fim is not null then
    return new;
  end if;
  if not exists (select from condomifacil.atribuicao_plataforma
                 where id = new.atribuicao_plataforma_id and papel = 'suporte'
                   and inicio <= clock_timestamp() and fim is null) then
    raise exception 'autorização de suporte sem atribuição vigente de Suporte'
      using errcode = '23514', constraint = 'autorizacao_suporte_atribuicao';
  end if;
  perform from condomifacil.condominio
    where id = new.condominio_id and modalidade_gestao = 'gestao_suporte' for share;
  if not found then
    raise exception 'autorização de suporte fora do Gestão + Suporte'
      using errcode = '23514', constraint = 'autorizacao_suporte_modalidade';
  end if;
  return new;
end
$$;
revoke all on function condomifacil.verificar_autorizacao_suporte() from public;
create trigger autorizacao_suporte_valida
  before insert on condomifacil.autorizacao_suporte
  for each row execute function condomifacil.verificar_autorizacao_suporte();

alter table condomifacil.autorizacao_suporte enable row level security;
alter table condomifacil.autorizacao_suporte force row level security;
create policy autorizacao_suporte_leitura_plataforma on condomifacil.autorizacao_suporte
  for select to app_user using (condomifacil.escopo_plataforma());
-- Só a própria: sem condomínio aberto, para descobrir onde entrar; com ele, só a daquele condomínio.
create policy autorizacao_suporte_leitura_titular on condomifacil.autorizacao_suporte
  for select to app_user
  using (usuario_id = condomifacil.usuario_atual()
         and (condomifacil.condominio_atual() is null
              or condominio_id = condomifacil.condominio_atual()));
create policy autorizacao_suporte_inclusao_plataforma on condomifacil.autorizacao_suporte
  for insert to app_user
  with check (condomifacil.escopo_plataforma()
              and concedido_por_id = condomifacil.usuario_atual());
create policy autorizacao_suporte_encerramento_plataforma on condomifacil.autorizacao_suporte
  for update to app_user
  using (condomifacil.escopo_plataforma() and fim is null)
  with check (condomifacil.escopo_plataforma());
grant select on condomifacil.autorizacao_suporte to app_user;
grant insert (id, condominio_id, usuario_id, atribuicao_plataforma_id, inicio, concedido_por_id)
  on condomifacil.autorizacao_suporte to app_user;
grant update (fim) on condomifacil.autorizacao_suporte to app_user;

-- 3. acesso_suporte ----------------------------------------------------------------------------
create table condomifacil.acesso_suporte (
  id               uuid primary key default gen_random_uuid(),
  condominio_id    uuid not null references condomifacil.condominio (id),
  autorizacao_id   uuid not null,
  iniciado_em      timestamptz not null default now(),
  encerrado_em     timestamptz,
  finalidade       text not null check (char_length(finalidade) between 1 and 500),
  recurso_acessado text check (recurso_acessado <> ''),
  unique (condominio_id, id),
  foreign key (condominio_id, autorizacao_id)
    references condomifacil.autorizacao_suporte (condominio_id, id),
  check (encerrado_em >= iniciado_em)
);
create unique index acesso_suporte_aberto on condomifacil.acesso_suporte (autorizacao_id)
  where encerrado_em is null;
create index acesso_suporte_cronologia on condomifacil.acesso_suporte (iniciado_em);

-- Encerrada a autorização, o acesso aberto por ela encerra junto (SEG-13).
create function condomifacil.encerrar_acesso_da_autorizacao() returns trigger
  language plpgsql
  as $$
begin
  update condomifacil.acesso_suporte set encerrado_em = greatest(iniciado_em, new.fim)
    where condominio_id = new.condominio_id and autorizacao_id = new.id and encerrado_em is null;
  return null;
end
$$;
revoke all on function condomifacil.encerrar_acesso_da_autorizacao() from public;
create trigger autorizacao_suporte_encerra_acesso
  after update of fim on condomifacil.autorizacao_suporte
  for each row when (new.fim is not null)
  execute function condomifacil.encerrar_acesso_da_autorizacao();

alter table condomifacil.acesso_suporte enable row level security;
alter table condomifacil.acesso_suporte force row level security;
-- A subconsulta passa pela RLS de autorizacao_suporte: a plataforma vê todas; o suporte, a própria.
create policy acesso_suporte_leitura on condomifacil.acesso_suporte
  for select to app_user
  using (exists (select from condomifacil.autorizacao_suporte a
                 where a.condominio_id = acesso_suporte.condominio_id
                   and a.id = acesso_suporte.autorizacao_id));
-- Só a pessoa autorizada abre, com autorização e atribuição vigentes. A modalidade está garantida:
-- a transição que sai do Gestão + Suporte exige as autorizações encerradas.
create policy acesso_suporte_abertura_titular on condomifacil.acesso_suporte
  for insert to app_user
  with check (condomifacil.condominio_atual() is null
              and exists (
                select from condomifacil.autorizacao_suporte a
                join condomifacil.atribuicao_plataforma t on t.id = a.atribuicao_plataforma_id
                where a.condominio_id = acesso_suporte.condominio_id
                  and a.id = acesso_suporte.autorizacao_id
                  and a.usuario_id = condomifacil.usuario_atual()
                  and a.inicio <= clock_timestamp() and a.fim is null and t.fim is null));
-- Mesma visibilidade da leitura; com condomínio aberto não se escreve.
create policy acesso_suporte_encerramento on condomifacil.acesso_suporte
  for update to app_user
  using (condomifacil.condominio_atual() is null and encerrado_em is null
         and exists (select from condomifacil.autorizacao_suporte a
                     where a.condominio_id = acesso_suporte.condominio_id
                       and a.id = acesso_suporte.autorizacao_id))
  with check (condomifacil.condominio_atual() is null and encerrado_em <= clock_timestamp());
grant select on condomifacil.acesso_suporte to app_user;
-- iniciado_em é o horário do banco; finalidade e recurso são imutáveis.
grant insert (id, condominio_id, autorizacao_id, finalidade, recurso_acessado)
  on condomifacil.acesso_suporte to app_user;
grant update (encerrado_em) on condomifacil.acesso_suporte to app_user;

-- 4. usuario no escopo 'plataforma' ------------------------------------------------------------
-- Nome e e-mail só de quem é (ou foi) de equipe de administradora ou da plataforma, e da conta do
-- e-mail exato. Quem só tem vínculo com condomínio não aparece.
create policy usuario_leitura_plataforma on condomifacil.usuario
  for select to app_user
  using (condomifacil.escopo_plataforma()
         and (email_normalizado = condomifacil.email_pre_cadastro()
              or exists (select from condomifacil.usuario_administradora ua
                         where ua.usuario_id = usuario.id)
              or exists (select from condomifacil.atribuicao_plataforma t
                         where t.usuario_id = usuario.id)));
create policy usuario_inclusao_plataforma on condomifacil.usuario
  for insert to app_user
  with check (condomifacil.escopo_plataforma()
              and email_normalizado = condomifacil.email_pre_cadastro()
              and estado = 'pre_cadastrado'
              and senha_hash is null
              and anonimizado_em is null);
