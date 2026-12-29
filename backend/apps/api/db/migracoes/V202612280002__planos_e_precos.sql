-- Objetivo: catálogo global de planos (plano) e de faixas de preço (preco_plano), com a carga
--   versionada dos dois planos e das faixas da RN 11.
-- Referência: Regras de Negócio, seção 11 (tabela de preços) e RN-PL-01, 04, 05 e 07; MER/DER (plano
--   e preco_plano); fase 2: E4 (origem carga_versionada); contrato PlanoPlataforma.
-- Pré-condições: V202612250004 (tipo chave_uuid) e V202611240001 (usuario) aplicadas.
-- Compatibilidade: só cria objetos. plano.estado fica fora: os valores não estão enumerados. O
--   app_user só lê; publicar preço está fora do RM-22.
-- Risco de lock: nenhum (objetos novos).
-- Recuperação: forward-only. Local/CI: recriar o banco ("pnpm db:instalar"). Ambiente
--   compartilhado: preço novo é linha nova, com vigência posterior, nunca editando esta.
set local lock_timeout = '5s';
set local statement_timeout = '60s';

create table condomifacil.plano (
  id     uuid primary key,
  codigo text not null unique check (codigo in ('essencial', 'gestao_suporte')),
  nome   text not null check (nome <> '')
);

create table condomifacil.preco_plano (
  id                    uuid primary key default gen_random_uuid(),
  plano_id              uuid not null references condomifacil.plano (id),
  -- Condomínio sem unidades usa a primeira faixa (decisão 9): a apuração trata 0 como 1.
  unidades_de           integer not null check (unidades_de > 0),
  unidades_ate          integer check (unidades_ate >= unidades_de), -- inclusive; nulo = sem teto
  valor_centavos        bigint check (valor_centavos > 0),
  -- Nula também no Essencial, que não tem franquia de solicitações.
  franquia_solicitacoes integer check (franquia_solicitacoes > 0),
  extra_centavos        bigint not null check (extra_centavos > 0),
  sob_consulta          boolean not null default false,
  vigente_desde         timestamptz not null,
  vigente_ate           timestamptz check (vigente_ate >= vigente_desde),
  registrado_por_id     uuid references condomifacil.usuario (id),
  registrado_em         timestamptz not null default now(),
  origem                text not null,
  versao_migracao       text,
  -- Sob consulta: valor e franquia são contratados, por isso nulos, nunca zero.
  constraint preco_plano_sob_consulta check (
    sob_consulta = (valor_centavos is null)
    and (not sob_consulta or franquia_solicitacoes is null)),
  constraint preco_plano_origem check (
    (origem = 'carga_versionada' and registrado_por_id is null and versao_migracao is not null)
    or (origem = 'usuario' and registrado_por_id is not null and versao_migracao is null)),
  constraint preco_plano_sem_sobreposicao exclude using gist (
    condomifacil.chave_uuid(plano_id, plano_id, '[]') with &&,
    int4range(unidades_de, unidades_ate, '[]') with &&,
    tstzrange(vigente_desde, vigente_ate) with &&)
);

alter table condomifacil.plano enable row level security;
alter table condomifacil.plano force row level security;
create policy plano_leitura on condomifacil.plano for select to app_user using (true);
create policy plano_carga_migrador on condomifacil.plano
  for insert to migrador with check (true);
grant select on condomifacil.plano to app_user;

alter table condomifacil.preco_plano enable row level security;
alter table condomifacil.preco_plano force row level security;
create policy preco_plano_leitura on condomifacil.preco_plano
  for select to app_user using (true);
create policy preco_plano_carga_migrador on condomifacil.preco_plano
  for insert to migrador with check (true);
grant select on condomifacil.preco_plano to app_user;

-- Ids derivados do código e registrado_em fixo: instalações diferentes ficam idênticas.
insert into condomifacil.plano (id, codigo, nome)
select md5('plano:' || codigo)::uuid, codigo, nome
from (values ('essencial', 'Essencial'), ('gestao_suporte', 'Gestão + Suporte')) as p (codigo, nome);

insert into condomifacil.preco_plano
  (id, plano_id, unidades_de, unidades_ate, valor_centavos, franquia_solicitacoes, extra_centavos,
   sob_consulta, vigente_desde, registrado_em, origem, versao_migracao)
select md5('preco_plano:' || f.codigo || ':' || f.de || ':202612280002')::uuid,
       md5('plano:' || f.codigo)::uuid, f.de, f.ate, f.valor, f.franquia, 1500, f.valor is null,
       v.desde, v.desde, 'carga_versionada', '202612280002'
from (values
  ('essencial', 1, 30, 9900, null),
  ('essencial', 31, 80, 17900, null),
  ('essencial', 81, 150, 29900, null),
  ('essencial', 151, 300, 49900, null),
  ('essencial', 301, 600, 79900, null),
  ('essencial', 601, null, null, null),
  ('gestao_suporte', 1, 30, 24900, 10),
  ('gestao_suporte', 31, 80, 32900, 10),
  ('gestao_suporte', 81, 150, 44900, 10),
  ('gestao_suporte', 151, 300, 64900, 25),
  ('gestao_suporte', 301, 600, 94900, 50),
  ('gestao_suporte', 601, null, null, null)
) as f (codigo, de, ate, valor, franquia),
  (values ('2026-12-28T00:00:00-03:00'::timestamptz)) as v (desde);
