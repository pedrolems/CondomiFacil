-- Objetivo: escopo 'plataforma' do app_user passa a criar, ler e alterar só os dados cadastrais de
--   condominio, com CNPJ e modalidade obrigatórios e CNPJ único. Duas projeções mantidas por gatilho
--   dão à plataforma o que o contrato pede sem abrir gestão: apuracao_condominio (quantas unidades e
--   quantas solicitações pendentes) e vigencia_sindico (quando há síndico, sem dizer quem).
-- Referência: pacote da fase 2, seção 6.3 (decisões 1, 8 e 9, de 28/12/2026); RN-PL-01, RN-PL-09,
--   RN 11.1; MER/DER (condominio); ADR-001; E7 (sem SECURITY DEFINER, políticas explícitas).
-- Pré-condições: V202612270001 aplicada. Nenhum CNPJ repetido em condominio (nada o grava antes
--   desta migration).
-- Compatibilidade: condomínio anterior sem CNPJ ou sem modalidade continua no banco e legível: os
--   CHECKs são NOT VALID e nenhum dado é inventado. Eles valem para linha nova e para qualquer
--   alteração da linha antiga, que só passa quando os dados forem completados.
-- Risco de lock: ACCESS EXCLUSIVE breve em condominio, unidade e mandato (gatilhos, índice, carga
--   das projeções a partir das linhas existentes).
-- Recuperação: forward-only. Local/CI: recriar o banco ("pnpm db:instalar"). Ambiente
--   compartilhado: corrigir por nova migration, nunca editando esta.
set local lock_timeout = '5s';
set local statement_timeout = '60s';

-- Só sem condomínio aberto, como o escopo 'sistema': o escopo nunca soma ao contexto de um tenant.
create function condomifacil.escopo_plataforma() returns boolean
  language sql stable parallel safe
  as $$ select condomifacil.escopo_atual() = 'plataforma'
               and condomifacil.condominio_atual() is null $$;
revoke all on function condomifacil.escopo_plataforma() from public;
grant execute on function condomifacil.escopo_plataforma() to app_user;

-- 1. condominio --------------------------------------------------------------------------------
alter table condomifacil.condominio
  add constraint condominio_nome_tamanho
    check (char_length(nome) between 1 and 120) not valid,
  add constraint condominio_cnpj_obrigatorio
    check (documento_protegido is not null
           and documento_protegido ~ '^[0-9A-Z]{12}[0-9]{2}$') not valid,
  add constraint condominio_modalidade_obrigatoria
    check (modalidade_gestao is not null) not valid;
create unique index condominio_cnpj_unico on condomifacil.condominio (documento_protegido);

create policy condominio_leitura_plataforma on condomifacil.condominio
  for select to app_user using (condomifacil.escopo_plataforma());
create policy condominio_inclusao_plataforma on condomifacil.condominio
  for insert to app_user with check (condomifacil.escopo_plataforma());
create policy condominio_alteracao_plataforma on condomifacil.condominio
  for update to app_user
  using (condomifacil.escopo_plataforma()) with check (condomifacil.escopo_plataforma());
grant insert (id, nome, documento_protegido, fuso_horario, modalidade_gestao)
  on condomifacil.condominio to app_user;
grant update (nome, documento_protegido, fuso_horario, modalidade_gestao)
  on condomifacil.condominio to app_user;

-- 2. Projeções ---------------------------------------------------------------------------------
create table condomifacil.apuracao_condominio (
  condominio_id          uuid primary key references condomifacil.condominio (id),
  unidades               integer not null default 0 check (unidades >= 0),
  solicitacoes_pendentes integer not null default 0 check (solicitacoes_pendentes >= 0)
);

-- Uma linha por mandato de síndico, e não um campo na apuração: mandatos simultâneos de um
-- condomínio não disputam a mesma linha.
create table condomifacil.vigencia_sindico (
  mandato_id    uuid primary key,
  condominio_id uuid not null references condomifacil.condominio (id),
  inicio        timestamptz not null,
  fim           timestamptz,
  foreign key (condominio_id, mandato_id) references condomifacil.mandato (condominio_id, id)
);
create index vigencia_sindico_condominio on condomifacil.vigencia_sindico (condominio_id);

-- Linhas existentes. O dono está sujeito à RLS forçada e não tem política de leitura: a força sai
-- só durante a carga, com ACCESS EXCLUSIVE mantido até o commit.
alter table condomifacil.condominio no force row level security;
alter table condomifacil.unidade no force row level security;
alter table condomifacil.mandato no force row level security;
insert into condomifacil.apuracao_condominio (condominio_id, unidades)
  select c.id, (select count(*) from condomifacil.unidade u where u.condominio_id = c.id)
  from condomifacil.condominio c;
insert into condomifacil.vigencia_sindico (mandato_id, condominio_id, inicio, fim)
  select id, condominio_id, inicio, fim from condomifacil.mandato
  where funcao in ('sindico_morador', 'sindico_profissional');
alter table condomifacil.condominio force row level security;
alter table condomifacil.unidade force row level security;
alter table condomifacil.mandato force row level security;

create function condomifacil.abrir_apuracao() returns trigger
  language plpgsql
  as $$
begin
  insert into condomifacil.apuracao_condominio (condominio_id) values (new.id);
  return null;
end
$$;
revoke all on function condomifacil.abrir_apuracao() from public;
create trigger condominio_abre_apuracao
  after insert on condomifacil.condominio
  for each row execute function condomifacil.abrir_apuracao();

create function condomifacil.apurar_unidade() returns trigger
  language plpgsql
  as $$
begin
  update condomifacil.apuracao_condominio
    set unidades = unidades + case tg_op when 'INSERT' then 1 else -1 end
    where condominio_id = case tg_op when 'INSERT' then new.condominio_id else old.condominio_id end;
  return null;
end
$$;
revoke all on function condomifacil.apurar_unidade() from public;
create trigger unidade_apurada
  after insert or delete on condomifacil.unidade
  for each row execute function condomifacil.apurar_unidade();

create function condomifacil.projetar_vigencia_do_sindico() returns trigger
  language plpgsql
  as $$
begin
  if tg_op = 'INSERT' then
    insert into condomifacil.vigencia_sindico (mandato_id, condominio_id, inicio, fim)
      values (new.id, new.condominio_id, new.inicio, new.fim);
  else
    update condomifacil.vigencia_sindico set fim = new.fim where mandato_id = new.id;
  end if;
  return null;
end
$$;
revoke all on function condomifacil.projetar_vigencia_do_sindico() from public;
create trigger mandato_projeta_vigencia
  after insert or update of fim on condomifacil.mandato
  for each row when (new.funcao in ('sindico_morador', 'sindico_profissional'))
  execute function condomifacil.projetar_vigencia_do_sindico();

-- Os gatilhos acima rodam com os direitos de quem escreveu, então o app_user tem o grant; só não
-- consegue alterar a projeção por fora deles. Regravar sem mudar é permitido: é como se trava.
create function condomifacil.recusar_escrita_direta() returns trigger
  language plpgsql
  as $$
begin
  raise exception '% é mantida só por gatilho', tg_table_name
    using errcode = '42501', constraint = 'projecao_so_por_gatilho';
end
$$;
revoke all on function condomifacil.recusar_escrita_direta() from public;
create trigger apuracao_inclusao_so_por_gatilho
  before insert on condomifacil.apuracao_condominio
  for each row when (pg_trigger_depth() = 0)
  execute function condomifacil.recusar_escrita_direta();
create trigger apuracao_so_por_gatilho
  before update on condomifacil.apuracao_condominio
  for each row when (pg_trigger_depth() = 0 and old is distinct from new)
  execute function condomifacil.recusar_escrita_direta();
create trigger vigencia_sindico_so_por_gatilho
  before insert or update on condomifacil.vigencia_sindico
  for each row when (pg_trigger_depth() = 0)
  execute function condomifacil.recusar_escrita_direta();

alter table condomifacil.apuracao_condominio enable row level security;
alter table condomifacil.apuracao_condominio force row level security;
create policy apuracao_condominio_leitura on condomifacil.apuracao_condominio
  for select to app_user
  using (condominio_id = condomifacil.condominio_atual() or condomifacil.escopo_plataforma());
create policy apuracao_condominio_inclusao_plataforma on condomifacil.apuracao_condominio
  for insert to app_user with check (condomifacil.escopo_plataforma());
create policy apuracao_condominio_alteracao on condomifacil.apuracao_condominio
  for update to app_user
  using (condominio_id = condomifacil.condominio_atual() or condomifacil.escopo_plataforma())
  with check (condominio_id = condomifacil.condominio_atual() or condomifacil.escopo_plataforma());
grant select on condomifacil.apuracao_condominio to app_user;
grant insert (condominio_id) on condomifacil.apuracao_condominio to app_user;
grant update (unidades, solicitacoes_pendentes) on condomifacil.apuracao_condominio to app_user;

alter table condomifacil.vigencia_sindico enable row level security;
alter table condomifacil.vigencia_sindico force row level security;
create policy vigencia_sindico_leitura on condomifacil.vigencia_sindico
  for select to app_user
  using (condominio_id = condomifacil.condominio_atual() or condomifacil.escopo_plataforma());
create policy vigencia_sindico_inclusao_tenant on condomifacil.vigencia_sindico
  for insert to app_user with check (condominio_id = condomifacil.condominio_atual());
-- Na plataforma, só para travar a linha na transição (WITH CHECK falso: nada é gravado).
create policy vigencia_sindico_trava_plataforma on condomifacil.vigencia_sindico
  for update to app_user using (condomifacil.escopo_plataforma()) with check (false);
create policy vigencia_sindico_alteracao_tenant on condomifacil.vigencia_sindico
  for update to app_user
  using (condominio_id = condomifacil.condominio_atual())
  with check (condominio_id = condomifacil.condominio_atual());
grant select on condomifacil.vigencia_sindico to app_user;
grant insert (mandato_id, condominio_id, inicio, fim) on condomifacil.vigencia_sindico to app_user;
grant update (fim) on condomifacil.vigencia_sindico to app_user;
