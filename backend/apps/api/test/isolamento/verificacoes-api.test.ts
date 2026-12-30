// RM-22, etapa 5b: pedidos de verificação e comprovantes. Banco próprio; HTTP real, com app_user e
// app_verificacao. Só dados fictícios.
import { execFile } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { request as pedidoHttp } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import { promisify } from 'node:util';
import { validarPlataforma } from '@condomifacil/shared-types/plataforma';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { armazenamentoLocal } from '../../src/integracoes/armazenamento/pasta-local.armazenamento.js';
import { lerCorpo } from '../../src/interfaces/http/plataforma/corpo-binario.js';
import type { Pessoa } from './apoio-api.js';
import { ambienteDaPlataforma, BASE } from './apoio-plataforma.js';

const ROTA = `${BASE}/verificacoes`;
const LIMITE = 10 * 1024 * 1024;
const pasta = await mkdtemp(path.join(tmpdir(), 'condomifacil-comprovantes-'));
const log: string[] = [];
const local = armazenamentoLocal('dev', pasta);
let falharAoApagar = false;
const armazenamento = {
  ...local,
  apagar: (id: string) =>
    falharAoApagar ? Promise.reject(new Error(`falha em ${pasta}`)) : local.apagar(id),
};

const { su, pessoa, atribuir, token, fechar, iniciar, op, pedir, codigo, campos, novoCondominio } =
  ambienteDaPlataforma('condomifacil_teste_verificacoes_api', (l) => log.push(l), armazenamento);
let app: INestApplication;
let admin: Pessoa;
let outro: Pessoa;

beforeAll(async () => {
  ({ app, admin } = await iniciar());
  // Uma porta só: pedidos simultâneos e o envio em partes precisam do servidor já ouvindo.
  await app.listen(0, '127.0.0.1');
  outro = await pessoa();
  await atribuir(outro, 'admin', admin);
});
afterAll(async () => {
  await fechar();
  await rm(pasta, { recursive: true, force: true });
});

// ---- entradas ----
let n = 0;
const interessado = () => ({
  nome: 'Marta Interessada Fictícia',
  email: `interessada${++n}@exemplo.test`,
});
const mandato = { funcao: 'sindico_morador', inicio: '2026-11-01', fim: '2028-10-31' };
const unidade = { identificacao: '302', bloco_nome: 'Bloco B' };
const DADOS: Record<string, object> = {
  primeira_habilitacao: { mandato, unidade },
  posse: { mandato: { funcao: 'sindico_profissional', inicio: '2026-11-01' } },
  recuperacao: { mandato: { ...mandato, funcao: 'subsindico' }, unidade: { identificacao: '1' } },
  renuncia_ou_destituicao: { encerramento: { motivo: 'renuncia', data: '2026-01-10' } },
  vacancia: { encerramento: { motivo: 'desligamento', data: '2026-01-10' } },
  emergencia: {
    substituicao: {
      inicio: '2026-11-01T08:00:00-03:00',
      fim_previsto: '2026-11-05T08:00:00-03:00',
    },
  },
};
const entrada = (condominio: string, evento = 'primeira_habilitacao', extra: object = {}) => ({
  condominio_id: condominio,
  evento,
  interessado: interessado(),
  ...DADOS[evento],
  ...extra,
});
const registrar = (corpo: object, p = admin) => op('RegistrarVerificacao', p, 'post', ROTA, corpo);
async function novoPedido(evento = 'primeira_habilitacao', extra: object = {}) {
  const r = await registrar(entrada(await novoCondominio(), evento, extra));
  expect(r.status, JSON.stringify(r.body)).toBe(201);
  return r.body as { id: string; condominio_id: string; interessado: { email: string } };
}

const pdf = (texto: string = randomUUID()) => Buffer.from(`%PDF-1.7\n${texto}`);
const png = () =>
  Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), Buffer.from(randomUUID())]);
const jpg = () => Buffer.concat([Buffer.from('ffd8ffe0', 'hex'), Buffer.from(randomUUID())]);
const pdfDe = (tamanho: number) => {
  const b = Buffer.alloc(tamanho, 'a');
  b.write('%PDF-1.7\n');
  return b;
};

async function anexar(
  pedido: string,
  conteudo: Buffer,
  { tipo = 'ata_ou_termo', midia = 'application/pdf', p = admin } = {},
) {
  const r = await request(app.getHttpServer())
    .post(`${ROTA}/${pedido}/comprovantes?tipo=${tipo}`)
    .set('Authorization', `Bearer ${await token(p)}`)
    .set('Content-Type', midia)
    .send(conteudo);
  conferir(`AnexarComprovante_${r.status}`, r.body);
  return r;
}
function conferir(operacao: string, corpo: unknown) {
  const esquema = `res_plataforma${operacao}` as Parameters<typeof validarPlataforma>[0];
  expect(validarPlataforma(esquema, corpo), `${esquema} ${JSON.stringify(corpo)}`).toEqual({
    valido: true,
  });
}
const EXIGIDOS = ['identidade_solicitante', 'identificacao_condominio', 'ata_ou_termo'];
async function emAnalise() {
  const p = await novoPedido();
  for (const tipo of EXIGIDOS) expect((await anexar(p.id, pdf(), { tipo })).status).toBe(201);
  return p;
}
const complemento = (id: string, p = admin, corpo: object = { motivo: 'A ata está ilegível.' }) =>
  op('PedirComplemento', p, 'post', `${ROTA}/${id}/complemento`, corpo);
const contestar = (id: string, p = admin) =>
  op('ContestarVerificacao', p, 'post', `${ROTA}/${id}/contestacao`, { motivo: 'Há ata nova.' });
/** A recusa é da entrega 5c: aqui a decisão entra direto no banco. */
const recusar = (pedido: string, condominio: string) => su`
  insert into condomifacil.decisao_verificacao
    (id, condominio_id, pedido_id, etapa, resultado, motivo, decidido_por_id)
  values (${randomUUID()}, ${condominio}, ${pedido}, 'decisao', 'recusada', 'Falta a ata.', ${outro.id})`;

async function baixar(pedido: string, comprovante: string, p = admin) {
  return request(app.getHttpServer())
    .get(`${ROTA}/${pedido}/comprovantes/${comprovante}`)
    .set('Authorization', `Bearer ${await token(p)}`)
    .buffer(true)
    .parse((res, fim) => {
      const partes: Buffer[] = [];
      res.on('data', (d: Buffer) => partes.push(d));
      res.on('end', () => fim(null, Buffer.concat(partes)));
    });
}

const objetos = () => readdir(pasta).catch(() => [] as string[]);
const contagens = async () => ({
  ...(
    await su`select
      (select count(*)::int from condomifacil.pedido_verificacao) as pedidos,
      (select count(*)::int from condomifacil.arquivo) as arquivos,
      (select count(*)::int from condomifacil.comprovante_verificacao) as comprovantes,
      (select count(*)::int from condomifacil.auditoria_plataforma) as auditorias,
      (select string_agg(estado, ',' order by id) from condomifacil.pedido_verificacao) as estados`
  )[0]!,
  objetos: (await objetos()).sort(),
});
async function semEfeito<T>(fn: () => Promise<T>): Promise<T> {
  const antes = await contagens();
  const r = await fn();
  expect(await contagens()).toEqual(antes);
  return r;
}
const auditorias = (referencia: string) => su<{ acao: string; depois: unknown }[]>`
  select acao, depois_sanitizado as depois from condomifacil.auditoria_plataforma
  where entidade_referencia = ${referencia} order by registrada_em`;

describe('pedido', () => {
  test('registra, anexa até em análise e detalha, com auditoria sem dado pessoal', async () => {
    const p = await novoPedido();
    expect(p).toMatchObject({
      estado: 'aguardando_comprovantes',
      comprovantes_faltantes: EXIGIDOS,
    });
    const arquivos = [pdf(), png(), jpg()];
    const midias = ['application/pdf', 'image/png', 'image/jpeg'];
    let r;
    for (const [i, tipo] of EXIGIDOS.entries()) {
      r = await anexar(p.id, arquivos[i]!, { tipo, midia: midias[i]! });
      expect(r.status, JSON.stringify(r.body)).toBe(201);
      expect(r.body.estado).toBe(i < 2 ? 'aguardando_comprovantes' : 'em_analise');
    }
    const detalhe = await op('ObterVerificacao', admin, 'get', `${ROTA}/${p.id}`);
    expect(detalhe.body).toEqual(r!.body);
    expect(detalhe.body).toMatchObject({
      comprovantes_faltantes: [],
      mandato,
      unidade,
      encerramento: null,
      registrada_por: { nome: admin.nome },
      decidida_por: null,
    });

    for (const [i, c] of (detalhe.body.comprovantes as { id: string }[]).entries()) {
      const d = await baixar(p.id, c.id);
      expect(d.status).toBe(200);
      expect(Buffer.compare(d.body as Buffer, arquivos[i]!)).toBe(0);
      expect(d.headers).toMatchObject({
        'content-type': midias[i],
        'content-length': String(arquivos[i]!.length),
        'x-content-type-options': 'nosniff',
        'cache-control': 'no-store',
      });
      expect(d.headers['content-disposition']).toMatch(/^attachment; filename="comprovante\.\w+"$/);
      expect((await auditorias(c.id)).map((a) => a.acao)).toEqual([
        'verificacao.anexar_comprovante',
        'verificacao.baixar_comprovante',
      ]);
    }

    const [linha] = await su`select a.id, a.hash_conteudo from condomifacil.arquivo a
      where a.condominio_id = ${p.condominio_id} and a.tipo_midia = 'application/pdf'`;
    const hash = createHash('sha256').update(arquivos[0]!).digest('hex');
    expect(linha!.hash_conteudo).toBe(hash);
    expect(await readFile(path.join(pasta, linha!.id as string))).toEqual(arquivos[0]);

    const trilha = JSON.stringify(await su`select * from condomifacil.auditoria_plataforma`).concat(
      log.join(''),
    );
    for (const segredo of [p.interessado.email, 'Marta', hash, pasta]) {
      expect(trilha).not.toContain(segredo);
    }
    expect((await auditorias(p.id)).map((a) => a.acao)).toEqual(['verificacao.registrar']);
  });

  test('os seis eventos registram só com os seus dados', async () => {
    const c = await novoCondominio();
    for (const evento of Object.keys(DADOS)) {
      const r = await registrar(entrada(c, evento));
      expect(r.status, `${evento} ${JSON.stringify(r.body)}`).toBe(201);
      expect(r.body).toMatchObject({ evento, comprovantes: [] });
    }
    const profissional = await op('ListarVerificacoes', admin, 'get', `${ROTA}?condominio_id=${c}`);
    const posse = profissional.body.dados.find((d: { evento: string }) => d.evento === 'posse');
    expect(posse.unidade).toBeNull();
    expect(posse.mandato.fim).toBeNull();
    expect(posse.comprovantes_faltantes).toEqual([...EXIGIDOS, 'contrato', 'prova_autorizacao']);
  });

  test('falta, sobra e valor inválido dão 400 no campo, sem gravar', async () => {
    const c = await novoCondominio();
    const casos: [string, object, string][] = [
      ['primeira_habilitacao', { mandato: undefined }, 'mandato'],
      ['primeira_habilitacao', { unidade: null }, 'unidade'],
      ['posse', { unidade }, 'unidade'],
      ['posse', DADOS.vacancia!, 'encerramento'],
      ['vacancia', { encerramento: null }, 'encerramento'],
      ['vacancia', { mandato }, 'mandato'],
      ['vacancia', { unidade }, 'unidade'],
      ['emergencia', { substituicao: undefined }, 'substituicao'],
      ['primeira_habilitacao', DADOS.emergencia!, 'substituicao'],
      ['primeira_habilitacao', { mandato: { ...mandato, fim: '2026-10-31' } }, 'mandato.fim'],
      ['primeira_habilitacao', { unidade: { identificacao: '  ' } }, 'unidade.identificacao'],
      [
        'primeira_habilitacao',
        { interessado: { nome: ' ', email: 'x@exemplo.test' } },
        'interessado.nome',
      ],
      [
        'vacancia',
        { encerramento: { motivo: 'renuncia', data: '2999-01-01' } },
        'encerramento.data',
      ],
      [
        'emergencia',
        { substituicao: { inicio: '2026-11-05T08:00:00Z', fim_previsto: '2026-11-05T08:00:00Z' } },
        'substituicao.fim_previsto',
      ],
      ['primeira_habilitacao', { condominio_id: randomUUID() }, 'condominio_id'],
    ];
    for (const [evento, extra, campo] of casos) {
      const r = await semEfeito(() => registrar(entrada(c, evento, extra)));
      expect(codigo(r), `${evento} ${campo}`).toEqual([400, 'REQUISICAO_INVALIDA']);
      expect(campos(r), `${evento} ${campo}`).toContain(campo);
    }
  });

  test('encerramento e emergência só na autogestão', async () => {
    const adm = await op('CadastrarAdministradora', admin, 'post', `${BASE}/administradoras`, {
      nome: 'Administradora Fictícia',
      documento: '11222333000181',
    });
    const c = await novoCondominio('com_administradora', { administradora_id: adm.body.id });
    for (const evento of ['renuncia_ou_destituicao', 'vacancia', 'emergencia']) {
      const r = await semEfeito(() => registrar(entrada(c, evento)));
      expect(codigo(r)).toEqual([422, 'VERIFICACAO_EVENTO_FORA_DA_MODALIDADE']);
    }
    for (const evento of ['primeira_habilitacao', 'posse', 'recuperacao']) {
      expect((await registrar(entrada(c, evento))).status).toBe(201);
    }
  });

  test('um pedido em andamento por condomínio e evento, inclusive concorrente', async () => {
    const c = await novoCondominio();
    const r = await Promise.all([registrar(entrada(c)), registrar(entrada(c))]);
    expect(r.map(codigo).sort()).toEqual([
      [201, undefined],
      [409, 'VERIFICACAO_JA_ABERTA'],
    ]);
    const repetido = await semEfeito(() => registrar(entrada(c)));
    expect(codigo(repetido)).toEqual([409, 'VERIFICACAO_JA_ABERTA']);
  });

  test('o Admin interessado é barrado nas seis operações, sem efeito, e não vê na lista', async () => {
    const eu = { nome: 'Outro Admin', email: outro.email.toUpperCase() };
    const c = await novoCondominio();
    const meu = await registrar(entrada(c, 'primeira_habilitacao', { interessado: eu }));
    expect(meu.status, JSON.stringify(meu.body)).toBe(201);
    const id = meu.body.id as string;
    const anexo = await anexar(id, pdf());
    const comprovante = anexo.body.comprovantes[0].id as string;

    await semEfeito(async () => {
      // Antes do 409 de pedido em andamento.
      const novo = await registrar(entrada(c, 'primeira_habilitacao', { interessado: eu }), outro);
      const respostas = [
        novo,
        await op('ObterVerificacao', outro, 'get', `${ROTA}/${id}`),
        await anexar(id, pdf(), { p: outro }),
        await complemento(id, outro),
        await contestar(id, outro),
      ];
      for (const r of respostas) expect(codigo(r)).toEqual([403, 'VERIFICADOR_ENVOLVIDO']);
      const d = await baixar(id, comprovante, outro);
      expect(d.status).toBe(403);
      expect(JSON.parse(String(d.body)).codigo).toBe('VERIFICADOR_ENVOLVIDO');
    });

    const visto = async (p: Pessoa) =>
      (await op('ListarVerificacoes', p, 'get', `${ROTA}?condominio_id=${c}`)).body.dados;
    expect(await visto(outro)).toEqual([]);
    expect(await visto(admin)).toHaveLength(1);
  });

  test('lista do mais antigo para o mais novo, com cursor e filtros', async () => {
    const c = await novoCondominio();
    const ids: string[] = [];
    for (const evento of Object.keys(DADOS)) {
      // Um deles é do próprio Admin que lista: o filtro vem antes da paginação.
      const meu =
        evento === 'recuperacao' ? { interessado: { nome: 'Eu', email: outro.email } } : {};
      const r = await registrar(entrada(c, evento, meu));
      if (evento !== 'recuperacao') ids.push(r.body.id as string);
    }
    const vistos: string[] = [];
    let cursor: string | null = null;
    do {
      const r = await op(
        'ListarVerificacoes',
        outro,
        'get',
        `${ROTA}?condominio_id=${c}&limite=2${cursor ? `&cursor=${cursor}` : ''}`,
      );
      expect(r.status).toBe(200);
      expect(r.body.dados.length).toBeLessThanOrEqual(2);
      vistos.push(...r.body.dados.map((d: { id: string }) => d.id));
      cursor = r.body.paginacao.proximo_cursor;
    } while (cursor);
    expect(vistos).toEqual(ids);

    const filtrar = async (estado: string) =>
      (await op('ListarVerificacoes', outro, 'get', `${ROTA}?condominio_id=${c}&estado=${estado}`))
        .body.dados.length;
    expect(await filtrar('em_analise')).toBe(0);
    expect(await filtrar('em_analise,aguardando_comprovantes')).toBe(5);
    for (const [query, campo] of [
      ['estado=outro', 'estado'],
      ['condominio_id=1', 'condominio_id'],
      [`cursor=${Buffer.from(randomUUID()).toString('base64url')}`, 'cursor'],
    ]) {
      const r = await op('ListarVerificacoes', admin, 'get', `${ROTA}?${query}`);
      expect(codigo(r)).toEqual([400, 'REQUISICAO_INVALIDA']);
      expect(campos(r)).toContain(campo);
    }
  });

  test('quem não é Admin recebe 403 nas sete operações, e inexistente é 404', async () => {
    const alguem = await pessoa();
    const p = await novoPedido();
    const c = (await anexar(p.id, pdf())).body.comprovantes[0].id as string;
    await semEfeito(async () => {
      for (const r of [
        await registrar(entrada(p.condominio_id), alguem),
        await op('ListarVerificacoes', alguem, 'get', ROTA),
        await op('ObterVerificacao', alguem, 'get', `${ROTA}/${p.id}`),
        await anexar(p.id, pdf(), { p: alguem }),
        await complemento(p.id, alguem),
        await contestar(p.id, alguem),
      ]) {
        expect(codigo(r)).toEqual([403, 'SEM_PERMISSAO']);
      }
      expect((await baixar(p.id, c, alguem)).status).toBe(403);

      const outroPedido = randomUUID();
      for (const r of [
        await op('ObterVerificacao', admin, 'get', `${ROTA}/${outroPedido}`),
        await op('ObterVerificacao', admin, 'get', `${ROTA}/nao-e-uuid`),
        await anexar(outroPedido, pdf()),
        await complemento(outroPedido),
        await contestar(outroPedido),
      ]) {
        expect(codigo(r)).toEqual([404, 'RECURSO_NAO_ENCONTRADO']);
      }
      expect((await baixar(p.id, randomUUID())).status).toBe(404);
      expect((await baixar(p.id, '..%2F..%2Fetc')).status).toBe(404);
    });
    // Comprovante de outro pedido não sai por este.
    const q = await novoPedido();
    expect((await baixar(q.id, c)).status).toBe(404);
  });

  test('complemento volta a aguardar, o envio devolve à análise, e contestação é uma só', async () => {
    const p = await emAnalise();
    const c = await complemento(p.id);
    expect(c.body).toMatchObject({
      estado: 'aguardando_comprovantes',
      motivo: 'A ata está ilegível.',
    });
    const invalido = await semEfeito(() => complemento(p.id));
    expect(codigo(invalido)).toEqual([409, 'VERIFICACAO_ESTADO_INVALIDO']);
    expect(codigo(await semEfeito(() => complemento(p.id, admin, { motivo: '  ' })))).toEqual([
      400,
      'REQUISICAO_INVALIDA',
    ]);
    expect((await anexar(p.id, pdf())).body.estado).toBe('em_analise');

    expect(codigo(await semEfeito(() => contestar(p.id)))).toEqual([
      409,
      'VERIFICACAO_ESTADO_INVALIDO',
    ]);
    await recusar(p.id, p.condominio_id);
    for (const r of [await complemento(p.id), await anexar(p.id, pdf())]) {
      expect(codigo(r)).toEqual([409, 'VERIFICACAO_ESTADO_INVALIDO']);
    }
    const r = await contestar(p.id);
    expect(r.body).toMatchObject({
      estado: 'em_revisao',
      motivo_contestacao: 'Há ata nova.',
      decidida_por: { nome: outro.nome },
      revisada_por: null,
    });
    expect((await anexar(p.id, pdf())).status).toBe(201);
    expect(codigo(await semEfeito(() => contestar(p.id)))).toEqual([
      409,
      'VERIFICACAO_ESTADO_INVALIDO',
    ]);
    expect(codigo(await semEfeito(() => complemento(p.id)))).toEqual([
      409,
      'VERIFICACAO_ESTADO_INVALIDO',
    ]);
  });

  test('contestar com outro pedido do mesmo evento em andamento é recusado', async () => {
    const p = await emAnalise();
    await recusar(p.id, p.condominio_id);
    expect((await registrar(entrada(p.condominio_id))).status).toBe(201);
    const r = await semEfeito(() => contestar(p.id));
    expect(codigo(r)).toEqual([409, 'VERIFICACAO_JA_ABERTA']);
  });
});

describe('comprovante', () => {
  test('falso, vazio, incoerente e tipo ausente são recusados sem gravar', async () => {
    const p = await novoPedido();
    for (const [conteudo, midia] of [
      [Buffer.from('isto não é um pdf'), 'application/pdf'],
      [Buffer.alloc(0), 'application/pdf'],
      [pdf(), 'image/png'],
      [pdf(), 'text/plain'],
      [pdf(), 'application/octet-stream'],
    ] as const) {
      const r = await semEfeito(() => anexar(p.id, conteudo, { midia }));
      expect(codigo(r), midia).toEqual([422, 'COMPROVANTE_TIPO_INVALIDO']);
    }
    const r = await semEfeito(() => anexar(p.id, pdf(), { tipo: 'outro' }));
    expect(codigo(r)).toEqual([400, 'REQUISICAO_INVALIDA']);
  });

  test('o limite de 10 MB vale exato, com e sem Content-Length', async () => {
    const p = await novoPedido();
    const exato = await anexar(p.id, pdfDe(LIMITE));
    expect(exato.status, JSON.stringify(exato.body)).toBe(201);
    expect(exato.body.comprovantes[0].tamanho_bytes).toBe(LIMITE);
    const acima = await semEfeito(() => anexar(p.id, pdfDe(LIMITE + 1)));
    expect(codigo(acima)).toEqual([422, 'COMPROVANTE_TAMANHO_EXCEDIDO']);

    const servidor = app.getHttpServer();
    const bearer = `Bearer ${await token(admin)}`;
    const emPartes = () =>
      new Promise<[number, string]>((resolver, rejeitar) => {
        const r = pedidoHttp(
          {
            port: (servidor.address() as AddressInfo).port,
            method: 'POST',
            path: `${ROTA}/${p.id}/comprovantes?tipo=contrato`,
            // Sem Content-Length: o corpo vai em partes (chunked).
            headers: { authorization: bearer, 'content-type': 'application/pdf' },
          },
          (res) => {
            let texto = '';
            res.on('data', (d) => (texto += d));
            res.on('end', () => resolver([res.statusCode!, JSON.parse(texto).codigo]));
          },
        );
        r.on('error', rejeitar);
        r.write(pdfDe(LIMITE));
        r.end('a');
      });
    expect(await semEfeito(emPartes)).toEqual([422, 'COMPROVANTE_TAMANHO_EXCEDIDO']);
  });

  test('o mesmo conteúdo no mesmo tipo não entra duas vezes, inclusive concorrente', async () => {
    const p = await novoPedido();
    const conteudo = pdf();
    const antes = (await objetos()).length;
    const r = await Promise.all([anexar(p.id, conteudo), anexar(p.id, conteudo)]);
    expect(r.map(codigo).sort()).toEqual([
      [201, undefined],
      [409, 'COMPROVANTE_JA_ANEXADO'],
    ]);
    expect((await objetos()).length).toBe(antes + 1);
    expect(codigo(await semEfeito(() => anexar(p.id, conteudo)))).toEqual([
      409,
      'COMPROVANTE_JA_ANEXADO',
    ]);
    // Em outro tipo, o mesmo conteúdo entra.
    expect((await anexar(p.id, conteudo, { tipo: 'contrato' })).status).toBe(201);
  });

  /** O banco falha na auditoria, que vem depois de o objeto estar gravado. */
  async function comFalhaNoBanco(fn: () => Promise<void>) {
    await su.unsafe(`create function condomifacil.falhar_no_teste() returns trigger
        language plpgsql as $$ begin raise exception 'falha do teste'; end $$;
      create trigger falhar_no_teste before insert on condomifacil.auditoria_plataforma
        for each row when (new.acao = 'verificacao.anexar_comprovante')
        execute function condomifacil.falhar_no_teste()`);
    try {
      await fn();
    } finally {
      await su.unsafe(`drop trigger falhar_no_teste on condomifacil.auditoria_plataforma;
        drop function condomifacil.falhar_no_teste()`);
    }
  }

  test('falha no banco depois de gravar o objeto não deixa objeto nem registro', async () => {
    const p = await novoPedido();
    await comFalhaNoBanco(async () => {
      const r = await semEfeito(() => anexar(p.id, pdf()));
      expect(codigo(r)).toEqual([500, 'ERRO_INTERNO']);
    });
  });

  test('falha ao apagar não troca o erro original e registra só o id do arquivo', async () => {
    const p = await novoPedido();
    const antes = await objetos();
    const linhas = log.length;
    falharAoApagar = true;
    try {
      await comFalhaNoBanco(async () => {
        expect(codigo(await anexar(p.id, pdf()))).toEqual([500, 'ERRO_INTERNO']);
      });
    } finally {
      falharAoApagar = false;
    }
    const [orfao] = (await objetos()).filter((o) => !antes.includes(o));
    const novas = log.slice(linhas).map((l) => JSON.parse(l) as Record<string, unknown>);
    expect(novas.find((l) => l.evento === 'comprovante_orfao')).toEqual({
      nivel: 'erro',
      evento: 'comprovante_orfao',
      em: expect.any(String),
      arquivo_id: orfao,
    });
    // O erro registrado é o do banco, não o do apagar.
    expect(novas.find((l) => l.evento === 'erro_interno')!.causa).toContain('P0001');
    expect(log.slice(linhas).join('')).not.toContain(pasta);
    await local.apagar(orfao!);
  });

  test('objeto ausente no disco é 500 sem caminho e sem auditoria de download', async () => {
    const p = await novoPedido();
    const c = (await anexar(p.id, pdf())).body.comprovantes[0].id as string;
    const [a] =
      await su`select arquivo_id from condomifacil.comprovante_verificacao where id = ${c}`;
    await rm(path.join(pasta, a!.arquivo_id as string));
    const d = await semEfeito(() => baixar(p.id, c));
    expect(d.status).toBe(500);
    expect(String(d.body)).not.toContain(pasta);
    expect(log.join('')).not.toContain(pasta);
  });

  test('a pasta local não aceita travessia e só existe em dev', async () => {
    const local = armazenamentoLocal('dev', pasta);
    for (const id of ['../fora', `${randomUUID()}/../x`, '/etc/passwd', '']) {
      await expect(local.guardar(id, pdf())).rejects.toThrow('identificador');
      await expect(local.ler(id)).rejects.toThrow();
      await expect(async () => local.apagar(id)).rejects.toThrow('identificador');
    }
    const id = randomUUID();
    await local.guardar(id, pdf('um'));
    await expect(local.guardar(id, pdf('dois'))).rejects.toThrow();
    expect(await local.ler(id)).toEqual(pdf('um'));
    expect((await objetos()).filter((f) => f.endsWith('.parcial'))).toEqual([]);
    for (const ambiente of ['staging', 'production']) {
      await expect(armazenamentoLocal(ambiente, pasta).guardar(id, pdf())).rejects.toMatchObject({
        status: 503,
      });
    }
  });

  test('muitas partes pequenas chegam íntegras, sem acumular um buffer por parte', async () => {
    const tamanho = 1024 * 1024;
    let enviados = 0;
    let pico = 0;
    const base = process.memoryUsage().heapUsed + process.memoryUsage().arrayBuffers;
    // Cada parte é um Buffer próprio de 1 byte, como num envio chunked hostil.
    const corpo = new Readable({
      read() {
        if (enviados % 65_536 === 0) {
          const m = process.memoryUsage();
          pico = Math.max(pico, m.heapUsed + m.arrayBuffers - base);
        }
        this.push(enviados < tamanho ? Buffer.alloc(1, enviados++ % 251) : null);
      },
    });
    const lido = await lerCorpo(corpo, LIMITE);
    expect(lido.equals(Uint8Array.from({ length: tamanho }, (_, i) => i % 251))).toBe(true);
    // Guardar as partes passaria de 80 MB (cerca de 100 bytes por objeto); a margem é do coletor.
    expect(pico).toBeLessThan(64 * 1024 * 1024);
    // A capacidade nunca passa do limite.
    expect(lido.buffer.byteLength).toBeLessThanOrEqual(LIMITE);
  });

  test('corpo já destruído é recusado na hora; já terminado sai vazio', async () => {
    const destruido = new Readable({ read() {} });
    destruido.destroy();
    await expect(lerCorpo(destruido, LIMITE)).rejects.toThrow('interrompido');
    const terminado = Readable.from([]);
    terminado.resume();
    await once(terminado, 'close');
    expect(await lerCorpo(terminado, LIMITE)).toHaveLength(0);
  });

  test('o corpo JSON das demais rotas segue com o limite do parser', async () => {
    const r = await pedir(admin, 'post', ROTA, { x: 'a'.repeat(200_000) });
    expect(r.status).toBe(413);
  });
});

test('a API não sobe sem DATABASE_VERIFICACAO_URL', async () => {
  const url = 'postgres://ficticio:ficticio@127.0.0.1:1/x';
  const erro = await promisify(execFile)(process.execPath, ['--import', 'tsx', 'src/main.api.ts'], {
    cwd: path.resolve(import.meta.dirname, '../..'),
    timeout: 60_000,
    env: {
      PATH: process.env.PATH,
      APP_ENV: 'dev',
      PORT: '3999',
      DATABASE_URL: url,
      DATABASE_AUTH_URL: url,
      JWT_SIGNING_KEY: 'j'.repeat(40),
      IDENTITY_HMAC_KEY: 'h'.repeat(40),
      JWT_ISSUER: 'teste',
      JWT_AUDIENCE: 'teste',
    },
  }).then(
    () => null,
    (e: { code: number; stderr: string }) => e,
  );
  expect(erro?.code).toBe(1);
  expect(erro?.stderr.trim()).toBe('Configuração inválida ou ausente: DATABASE_VERIFICACAO_URL');
});
