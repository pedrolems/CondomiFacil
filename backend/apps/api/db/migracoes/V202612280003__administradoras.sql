-- Objetivo: administradora (global), sua equipe (usuario_administradora, global) e
--   administracao_condominio (tenant), com RLS habilitada e forçada. O Admin mantém pelo escopo
--   'plataforma'; a pessoa da equipe lê só a própria participação e, sem condomínio aberto, só as
--   administrações vigentes da sua administradora, para descobrir onde entrar.
-- Referência: pacote da fase 2, seção 6.3 (decisões 1, 8, 10, 17 e 18); RN-PL-09; E2 (uma vigente
--   por condomínio); MER/DER (administradora, usuario_administradora, administracao_condominio);
--   política de acesso, 5.2; ADR-001; E7 (sem SECURITY DEFINER).
-- Pré-condições: V202612280001 aplicada (escopo_plataforma()).
-- Compatibilidade: só cria objetos. administradora.estado fica fora: os valores não estão
--   enumerados; encerrada_em é a fonte do encerramento.
-- Risco de lock: SHARE ROW EXCLUSIVE breve em condominio e usuario (FKs de tabelas novas).
-- Recuperação: forward-only. Local/CI: recriar o banco ("pnpm db:instalar"). Ambiente
--   compartilhado: corrigir por nova migration, nunca editando esta.
set local lock_timeout = '5s';
set local statement_timeout = '60s';

create table condomifacil.administradora (
  id                  uuid primary key default gen_random_uuid(),
  nome                text not null check (char_length(nome) between 1 and 120),
  documento_protegido text not null
    constraint administradora_cnpj_formato check (documento_protegido ~ '^[0-9A-Z]{12}[0-9]{2}$')
    constraint administradora_cnpj_unico unique,
  encerrada_em        timestamptz
);

create table condomifacil.usuario_administradora (
  id                uuid primary key default gen_random_uuid(),
  administradora_id uuid not null references condomifacil.administradora (id),
  usuario_id        uuid not null references condomifacil.usuario (id),
  inicio            timestamptz not null,
  fim               timestamptz,
  check (fim >= inicio)
);
create unique index usuario_administradora_vigente on condomifacil.usuario_administradora
  (administradora_id, usuario_id) where fim is null;
create index usuario_administradora_usuario on condomifacil.usuario_administradora (usuario_id);
create trigger usuario_administradora_fim_nao_futuro
  before insert or update on condomifacil.usuario_administradora
  for each row execute function condomifacil.recusar_fim_futuro();

create table condomifacil.administracao_condominio (
  id                uuid primary key default gen_random_uuid(),
  condominio_id     uuid not null references condomifacil.condominio (id),
  administradora_id uuid not null references condomifacil.administradora (id),
  inicio            timestamptz not null,
  fim               timestamptz,
  unique (condominio_id, id),
  check (fim >= inicio)
);
create unique index administracao_condominio_vigente on condomifacil.administracao_condominio
  (condominio_id) where fim is null;
create index administracao_condominio_administradora on condomifacil.administracao_condominio
  (administradora_id);
create trigger administracao_condominio_fim_nao_futuro
  before insert or update on condomifacil.administracao_condominio
  for each row execute function condomifacil.recusar_fim_futuro();

-- O FOR SHARE espera um encerramento em curso e impede um novo até o commit: ninguém entra em
-- administradora encerrada, nem ela encerra com administração recém-criada.
create function condomifacil.exigir_administradora_ativa() returns trigger
  language plpgsql
  as $$
begin
  if new.fim is null then
    perform from condomifacil.administradora
      where id = new.administradora_id and encerrada_em is null for share;
    if not found then
      raise exception 'administradora % encerrada ou inexistente', new.administradora_id
        using errcode = '23514', constraint = 'administradora_ativa';
    end if;
  end if;
  return new;
end
$$;
revoke all on function condomifacil.exigir_administradora_ativa() from public;
create trigger usuario_administradora_ativa
  before insert on condomifacil.usuario_administradora
  for each row execute function condomifacil.exigir_administradora_ativa();
create trigger administracao_condominio_ativa
  before insert on condomifacil.administracao_condominio
  for each row execute function condomifacil.exigir_administradora_ativa();

-- Decisão 17: recusado com administração vigente; encerrar a administradora encerra a equipe.
create function condomifacil.encerrar_administradora() returns trigger
  language plpgsql
  as $$
begin
  if exists (select from condomifacil.administracao_condominio
             where administradora_id = new.id and fim is null) then
    raise exception 'administradora % com administração vigente', new.id
      using errcode = '23514', constraint = 'administradora_sem_administracao_vigente';
  end if;
  update condomifacil.usuario_administradora set fim = greatest(inicio, new.encerrada_em)
    where administradora_id = new.id and fim is null;
  return null;
end
$$;
revoke all on function condomifacil.encerrar_administradora() from public;
create trigger administradora_encerramento
  after update of encerrada_em on condomifacil.administradora
  for each row when (new.encerrada_em is not null)
  execute function condomifacil.encerrar_administradora();

alter table condomifacil.administradora enable row level security;
alter table condomifacil.administradora force row level security;
create policy administradora_leitura_plataforma on condomifacil.administradora
  for select to app_user using (condomifacil.escopo_plataforma());
create policy administradora_inclusao_plataforma on condomifacil.administradora
  for insert to app_user with check (condomifacil.escopo_plataforma());
create policy administradora_encerramento_plataforma on condomifacil.administradora
  for update to app_user
  using (condomifacil.escopo_plataforma() and encerrada_em is null)
  with check (condomifacil.escopo_plataforma() and encerrada_em <= clock_timestamp());
grant select on condomifacil.administradora to app_user;
grant insert (id, nome, documento_protegido) on condomifacil.administradora to app_user;
grant update (encerrada_em) on condomifacil.administradora to app_user;

alter table condomifacil.usuario_administradora enable row level security;
alter table condomifacil.usuario_administradora force row level security;
-- O titular lê a própria participação também com condomínio aberto: é como o serviço confere, no
-- contexto do condomínio, que a pessoa é da administradora vigente. Colegas não aparecem.
create policy usuario_administradora_leitura on condomifacil.usuario_administradora
  for select to app_user
  using (usuario_id = condomifacil.usuario_atual() or condomifacil.escopo_plataforma());
-- Ninguém se põe na equipe (AUTOCONCESSAO_NAO_PERMITIDA).
create policy usuario_administradora_inclusao_plataforma on condomifacil.usuario_administradora
  for insert to app_user
  with check (condomifacil.escopo_plataforma() and usuario_id <> condomifacil.usuario_atual());
create policy usuario_administradora_encerramento_plataforma on condomifacil.usuario_administradora
  for update to app_user
  using (condomifacil.escopo_plataforma() and fim is null)
  with check (condomifacil.escopo_plataforma());
grant select on condomifacil.usuario_administradora to app_user;
grant insert (id, administradora_id, usuario_id, inicio)
  on condomifacil.usuario_administradora to app_user;
grant update (fim) on condomifacil.usuario_administradora to app_user;

alter table condomifacil.administracao_condominio enable row level security;
alter table condomifacil.administracao_condominio force row level security;
create policy administracao_condominio_leitura on condomifacil.administracao_condominio
  for select to app_user
  using (condominio_id = condomifacil.condominio_atual() or condomifacil.escopo_plataforma());
-- E7: só leitura e só sem condomínio aberto, como vinculo_condominio_leitura_titular.
create policy administracao_condominio_leitura_equipe on condomifacil.administracao_condominio
  for select to app_user
  using (condomifacil.condominio_atual() is null and fim is null
         and exists (select from condomifacil.usuario_administradora ua
                     where ua.administradora_id = administracao_condominio.administradora_id
                       and ua.usuario_id = condomifacil.usuario_atual()
                       and ua.inicio <= clock_timestamp() and ua.fim is null));
create policy administracao_condominio_inclusao_plataforma on condomifacil.administracao_condominio
  for insert to app_user with check (condomifacil.escopo_plataforma());
create policy administracao_condominio_encerramento_plataforma
  on condomifacil.administracao_condominio
  for update to app_user
  using (condomifacil.escopo_plataforma() and fim is null)
  with check (condomifacil.escopo_plataforma());
grant select on condomifacil.administracao_condominio to app_user;
grant insert (id, condominio_id, administradora_id, inicio)
  on condomifacil.administracao_condominio to app_user;
grant update (fim) on condomifacil.administracao_condominio to app_user;
