// Apoio dos testes HTTP das rotas da plataforma (RM-22): banco próprio, Admin fictício e os atos.
import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { validarPlataforma } from '@condomifacil/shared-types/plataforma';
import request from 'supertest';
import { expect } from 'vitest';
import { cnpjFicticio } from '../../db/seeds/fixtures.js';
import { ambienteDeApi, type Pessoa } from './apoio-api.js';

export const DESDE = '2025-01-01T00:00:00Z';
export const BASE = '/v1/plataforma';
export const CONDOMINIOS = `${BASE}/condominios`;
export const ADMINISTRADORAS = `${BASE}/administradoras`;
export const AUTORIZACOES = `${BASE}/autorizacoes-suporte`;
export const ACESSOS = `${BASE}/acessos-suporte`;
export const MANDATOS = '/v1/administradora/mandatos';

export type Verbo = 'get' | 'post' | 'put';

/** Chamar no topo do arquivo de teste; `iniciar` no beforeAll devolve a API e o Admin. */
export function ambienteDaPlataforma(banco: string) {
  const ambiente = ambienteDeApi(banco);
  const { fx, su, pessoa, atribuir, token, proximo, fechar } = ambiente;
  let app: INestApplication;
  let admin: Pessoa;

  async function iniciar() {
    app = await ambiente.iniciar();
    admin = await pessoa();
    await atribuir(admin, 'admin', null);
    return { app, admin };
  }

  // ---- HTTP ----
  type Esquema = Parameters<typeof validarPlataforma>[0];

  async function pedir(p: Pessoa, verbo: Verbo, rota: string, corpo?: object, c?: string) {
    const r = request(app.getHttpServer())
      [verbo](rota)
      .set('Authorization', `Bearer ${await token(p)}`);
    if (c) r.set('X-Condominio-Id', c).set('Idempotency-Key', randomUUID());
    return corpo === undefined ? r : r.send(corpo);
  }

  /** A resposta, de sucesso ou de erro, tem de valer no esquema da operação no contrato. */
  async function op(
    operacao: string,
    p: Pessoa,
    verbo: Verbo,
    rota: string,
    corpo?: object,
  ): Promise<request.Response> {
    const r = await pedir(p, verbo, rota, corpo);
    const esquema = `res_plataforma${operacao}_${r.status}` as Esquema;
    expect(validarPlataforma(esquema, r.body), `${esquema} ${JSON.stringify(r.body)}`).toEqual({
      valido: true,
    });
    return r;
  }
  const codigo = (r: request.Response) => [r.status, r.body.codigo];
  const campos = (r: request.Response) =>
    (r.body.detalhes as { campo: string }[] | undefined)?.map((d) => d.campo);

  // ---- atos por HTTP ----
  const cnpj = () => cnpjFicticio(randomUUID());

  async function novaAdministradora(nome = `Administradora Fictícia ${proximo()}`) {
    const documento = cnpj();
    const r = await op('CadastrarAdministradora', admin, 'post', ADMINISTRADORAS, {
      nome,
      documento,
    });
    expect(r.status, JSON.stringify(r.body)).toBe(201);
    return { id: r.body.id as string, documento, nome };
  }
  const entradaDeCondominio = (modalidade: string, extra: object = {}) => ({
    nome: `Condomínio Fictício ${proximo()}`,
    documento: cnpj(),
    plano_codigo: modalidade === 'gestao_suporte' ? 'gestao_suporte' : 'essencial',
    modalidade_gestao: modalidade,
    ...extra,
  });
  const cadastrar = (entrada: object) =>
    op('CadastrarCondominio', admin, 'post', CONDOMINIOS, entrada);
  async function novoCondominio(modalidade = 'gestao_suporte', extra: object = {}) {
    const r = await cadastrar(entradaDeCondominio(modalidade, extra));
    expect(r.status, JSON.stringify(r.body)).toBe(201);
    return r.body.id as string;
  }
  const adicionar = (administradora: string, p: { nome: string; email: string }) =>
    op('AdicionarPessoaNaEquipe', admin, 'post', `${ADMINISTRADORAS}/${administradora}/equipe`, {
      nome: p.nome,
      email: p.email,
    });
  async function suporte() {
    const p = await pessoa();
    return { p, atribuicao: await atribuir(p, 'suporte', admin) };
  }
  const conceder = (p: { email: string }, c: string, extra: object = {}) =>
    op('ConcederAcessoDeSuporte', admin, 'post', AUTORIZACOES, {
      email: p.email,
      condominio_id: c,
      ...extra,
    });
  const encerrarAutorizacao = (id: string, corpo?: object) =>
    op('EncerrarAcessoDeSuporte', admin, 'post', `${AUTORIZACOES}/${id}/encerramento`, corpo);
  const abrir = (p: Pessoa, c: string, finalidade = 'Atendimento fictício') =>
    op('AbrirContextoDeSuporte', p, 'post', `${CONDOMINIOS}/${c}/contexto-suporte`, { finalidade });
  const encerrarAcesso = (p: Pessoa, id: string) =>
    op('EncerrarContextoDeSuporte', p, 'post', `${ACESSOS}/${id}/encerramento`);

  const listar = async (operacao: string, rota: string) => {
    const r = await op(operacao, admin, 'get', rota);
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    return r.body as {
      dados: { id: string; nome?: string }[];
      paginacao: { proximo_cursor: string | null; tem_mais: boolean };
    };
  };
  /** Percorre todas as páginas e devolve os ids na ordem. */
  async function paginas(operacao: string, rota: string, limite = 2) {
    const ids: string[] = [];
    let cursor: string | null = null;
    do {
      const sep = rota.includes('?') ? '&' : '?';
      const r = await listar(
        operacao,
        `${rota}${sep}limite=${limite}${cursor ? `&cursor=${cursor}` : ''}`,
      );
      expect(r.dados.length).toBeLessThanOrEqual(limite);
      ids.push(...r.dados.map((d) => d.id));
      cursor = r.paginacao.proximo_cursor;
    } while (cursor);
    return ids;
  }

  // ---- observação ----
  const contagens = async () =>
    (
      await su`select
      (select count(*)::int from condomifacil.condominio) as condominios,
      (select count(*)::int from condomifacil.assinatura_condominio) as assinaturas,
      (select count(*)::int from condomifacil.administradora) as administradoras,
      (select count(*)::int from condomifacil.usuario) as usuarios,
      (select count(*)::int from condomifacil.usuario_administradora) as equipe,
      (select count(*)::int from condomifacil.autorizacao_suporte) as autorizacoes,
      (select count(*)::int from condomifacil.acesso_suporte) as acessos,
      (select count(*)::int from condomifacil.auditoria_plataforma) as auditorias`
    )[0]!;
  /** O ato recusado não grava nada: nem linha, nem conta, nem auditoria. */
  async function semGravar<T>(fn: () => Promise<T>): Promise<T> {
    const antes = await contagens();
    const r = await fn();
    expect(await contagens()).toEqual(antes);
    return r;
  }
  const auditoria = (referencia: string) =>
    su<{ acao: string; ator_usuario_id: string; depois: Record<string, unknown> }[]>`
    select acao, ator_usuario_id, depois_sanitizado as depois
    from condomifacil.auditoria_plataforma
    where entidade_referencia = ${referencia} order by registrada_em, acao`;
  const acoes = async (referencia: string) => (await auditoria(referencia)).map((a) => a.acao);

  return {
    fx,
    su,
    pessoa,
    atribuir,
    token,
    proximo,
    fechar,
    iniciar,
    pedir,
    op,
    codigo,
    campos,
    cnpj,
    novaAdministradora,
    entradaDeCondominio,
    cadastrar,
    novoCondominio,
    adicionar,
    suporte,
    conceder,
    encerrarAutorizacao,
    abrir,
    encerrarAcesso,
    listar,
    paginas,
    contagens,
    semGravar,
    auditoria,
    acoes,
  };
}
