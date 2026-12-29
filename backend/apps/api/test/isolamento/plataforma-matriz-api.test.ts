// RM-22, etapa 3, entrega 2a: fluxo de ponta a ponta, concorrência e matriz de papéis das rotas da
// plataforma. Banco próprio; HTTP real com app_user. Só dados fictícios.
import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { validarAdministradora } from '@condomifacil/shared-types/administradora';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import type { Pessoa } from './apoio-api.js';
import {
  ambienteDaPlataforma,
  type Verbo,
  DESDE,
  CONDOMINIOS,
  ADMINISTRADORAS,
  MANDATOS,
} from './apoio-plataforma.js';
import { provarRevogacao } from './apoio-revogacao.js';

const BANCO = 'condomifacil_teste_plataforma_matriz_api';
const {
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
  cnpj,
  novaAdministradora,
  entradaDeCondominio,
  cadastrar,
  novoCondominio,
  adicionar,
  contagens,
  semGravar,
} = ambienteDaPlataforma(BANCO);
let app: INestApplication;
let admin: Pessoa;

beforeAll(async () => {
  ({ app, admin } = await iniciar());
});
afterAll(() => fechar());

describe('ponta a ponta só por HTTP', () => {
  const escrever = async (p: Pessoa, c: string) => {
    const nada = await pedir(p, 'get', MANDATOS, undefined, c);
    if (nada.status === 200) {
      expect(validarAdministradora('res_administradoraListarMandatos_200', nada.body)).toEqual({
        valido: true,
      });
    }
    return codigo(nada);
  };
  const negado = [403, 'VINCULO_INVALIDO'];

  test('administradora, equipe e condomínio: a equipe opera e perde o acesso ao sair', async () => {
    const adm = await novaAdministradora();
    const p = await pessoa();
    const membro = (await adicionar(adm.id, p)).body.id as string;
    const c = await novoCondominio('com_administradora', { administradora_id: adm.id });
    await provarRevogacao(
      () =>
        op(
          'EncerrarPessoaDaEquipe',
          admin,
          'post',
          `${ADMINISTRADORAS}/${adm.id}/equipe/${membro}/encerramento`,
        ),
      { nome: 'mandatos', acessar: () => escrever(p, c), permitido: [200, undefined], negado },
    );
  });
});

describe('concorrência: um vence, o outro recebe o 409 do contrato', () => {
  /** O único vencedor deixa uma linha de auditoria. */
  async function disputa(
    fn: () => Promise<request.Response>,
    sucesso: number,
    esperado: string,
  ): Promise<void> {
    const antes = (await contagens()).auditorias;
    const r = await Promise.all([fn(), fn()]);
    expect(r.map((x) => x.status).sort()).toEqual([sucesso, 409]);
    expect(r.find((x) => x.status === 409)!.body.codigo).toBe(esperado);
    expect((await contagens()).auditorias - antes).toBe(1);
  }

  test.each([1, 2, 3])('rodada %i', async () => {
    const entrada = entradaDeCondominio('autogestao_essencial');
    await disputa(() => cadastrar(entrada), 201, 'CONDOMINIO_JA_CADASTRADO');

    const documento = cnpj();
    await disputa(
      () =>
        op('CadastrarAdministradora', admin, 'post', ADMINISTRADORAS, { nome: 'Gêmea', documento }),
      201,
      'ADMINISTRADORA_JA_EXISTE',
    );

    const adm = await novaAdministradora();
    const nova = { nome: 'Disputada', email: `disputa${proximo()}@exemplo.test` };
    const contas = (await contagens()).usuarios;
    await disputa(() => adicionar(adm.id, nova), 201, 'PESSOA_JA_NA_EQUIPE');
    expect((await contagens()).usuarios).toBe(contas + 1);
    const [m] = await su`select id from condomifacil.usuario_administradora
      where administradora_id = ${adm.id}`;
    await disputa(
      () =>
        op(
          'EncerrarPessoaDaEquipe',
          admin,
          'post',
          `${ADMINISTRADORAS}/${adm.id}/equipe/${m!.id}/encerramento`,
        ),
      200,
      'EQUIPE_ESTADO_INVALIDO',
    );
    await disputa(
      () =>
        op('EncerrarAdministradora', admin, 'post', `${ADMINISTRADORAS}/${adm.id}/encerramento`),
      200,
      'ADMINISTRADORA_ESTADO_INVALIDO',
    );
  });
});

describe('matriz de papéis', () => {
  const id = randomUUID();
  const DO_ADMIN: [Verbo, string][] = [
    ['get', CONDOMINIOS],
    ['post', CONDOMINIOS],
    ['get', `${CONDOMINIOS}/${id}`],
    ['put', `${CONDOMINIOS}/${id}`],
    ['put', `${CONDOMINIOS}/${id}/assinatura`],
    ['post', `${CONDOMINIOS}/${id}/transicao`],
    ['get', ADMINISTRADORAS],
    ['post', ADMINISTRADORAS],
    ['post', `${ADMINISTRADORAS}/${id}/encerramento`],
    ['get', `${ADMINISTRADORAS}/${id}/equipe`],
    ['post', `${ADMINISTRADORAS}/${id}/equipe`],
    ['post', `${ADMINISTRADORAS}/${id}/equipe/${id}/encerramento`],
  ];
  const negadas = async (p: Pessoa) => {
    for (const [verbo, rota] of DO_ADMIN) {
      const r = await semGravar(() => pedir(p, verbo, rota, verbo === 'get' ? undefined : {}));
      expect([r.status, r.body.codigo, r.body.mensagem], `${verbo} ${rota}`).toEqual([
        403,
        'SEM_PERMISSAO',
        'Esta área é só para admin da plataforma.',
      ]);
    }
  };

  test('sem atribuição, administradora e síndico não entram em nenhuma rota', async () => {
    const adm = await novaAdministradora();
    const daEquipe = await pessoa();
    await adicionar(adm.id, daEquipe);
    const c = await novoCondominio('autogestao_essencial');
    const sindico = await pessoa();
    const v = randomUUID();
    await fx`insert into condomifacil.vinculo_condominio (id, condominio_id, usuario_id, inicio)
      values (${v}, ${c}, ${sindico.id}, ${DESDE})`;
    await fx`insert into condomifacil.mandato
        (condominio_id, vinculo_condominio_id, funcao, inicio, registrado_por_id)
      values (${c}, ${v}, 'sindico_profissional', ${DESDE}, ${admin.id})`;
    for (const p of [await pessoa(), daEquipe, sindico]) {
      await negadas(p);
    }
  });

  test('sem token, 401', async () => {
    for (const [verbo, rota] of DO_ADMIN) {
      const r = await request(app.getHttpServer())[verbo](rota);
      expect(codigo(r), rota).toEqual([401, 'SESSAO_EXPIRADA']);
    }
  });

  test('atribuição encerrada vale na requisição seguinte', async () => {
    const outro = await pessoa();
    const comoAdmin = await atribuir(outro, 'admin', admin);
    const fim = (a: string) => () =>
      su`update condomifacil.atribuicao_plataforma set fim = now() where id = ${a}`;
    await provarRevogacao(fim(comoAdmin), {
      nome: 'admin',
      acessar: async () => codigo(await pedir(outro, 'get', CONDOMINIOS)),
      permitido: [200, undefined],
      negado: [403, 'SEM_PERMISSAO'],
    });
  });

  // Por último: o documento global passa a exigir aceite de todos.
  test('aceite pendente barra antes da atribuição', async () => {
    await token(admin);
    await fx.begin(async (tx) => {
      const [d] = await tx<{ id: string }[]>`
        insert into condomifacil.documento (tipo, titulo)
        values ('termos_de_uso', 'Termos fictícios') returning id`;
      await tx`insert into condomifacil.documento_versao
          (documento_id, numero, conteudo_texto, publicado_em, vigente_desde)
        values (${d!.id}, 1, 'Texto fictício', ${DESDE}, ${DESDE})`;
    });
    for (const [verbo, rota] of DO_ADMIN) {
      const r = await semGravar(() => pedir(admin, verbo, rota, verbo === 'get' ? undefined : {}));
      expect(codigo(r), rota).toEqual([403, 'ACEITES_PENDENTES']);
    }
  });
});
