// Consultas de quem mora ou é dono da unidade (RN-CD-05, RN-CD-19). Só leitura: a carência vale na
// consulta e nada é gravado aqui.
import { Inject, Injectable } from '@nestjs/common';
import type { ComponentesMorador } from '@condomifacil/shared-types/morador';
import type { ComponentesProprietarioNaoResidente } from '@condomifacil/shared-types/proprietario-nao-residente';
import { VinculoInvalido } from '../../../compartilhado/erros/index.js';
import { sql, TenantContext, type Transacao } from '../../../compartilhado/tenant/index.js';
import { dataLocal, fimDaLocacao, unidadesDosVinculos } from '../../acesso/index.js';
import { RELOGIO, type Relogio } from '../../autenticacao/index.js';
import type { Ator } from './estrutura.servico.js';
import {
  momentoDoCondominio,
  saidasPendentes,
  vinculosDeLocacao,
  type Momento,
} from './unidade-em-uso.js';

type Condominio = ComponentesMorador['schemas']['CondominioMorador'];
type UnidadeDoMorador = ComponentesMorador['schemas']['UnidadeMorador'];
type UnidadeDoProprietario =
  ComponentesProprietarioNaoResidente['schemas']['UnidadeProprietarioNaoResidente'];

export type AtorDaUnidade = Ator & { vinculoCondominioId: string; unidadeId: string };

/** D35: dias de hoje, no fuso do condomínio, até o último dia; nulo sem fim ou depois dele. */
function venceEmDias(fim: string | null, { agora, fuso }: Momento): number | null {
  const hoje = dataLocal(agora, fuso);
  return fim && fim >= hoje ? (Date.parse(fim) - Date.parse(hoje)) / 86_400_000 : null;
}

@Injectable()
export class ConsultasDoTitularServico {
  constructor(
    @Inject(TenantContext) private readonly tenant: TenantContext,
    @Inject(RELOGIO) private readonly relogio: Relogio,
  ) {}

  condominio(ator: Ator): Promise<Condominio> {
    return this.tenant.executar(ator, async (tx) => {
      const c = await tx
        .selectFrom('condominio')
        .where('id', '=', ator.condominioId)
        .select(['id', 'nome'])
        .executeTakeFirstOrThrow();
      const blocos = await tx
        .selectFrom('bloco')
        .where('condominio_id', '=', ator.condominioId)
        .orderBy('nome')
        .orderBy('id')
        .select(['id', 'nome'])
        .execute();
      // Fixos até o módulo de cobrança existir (C21-15).
      return { ...c, cobranca_ativa: false, meios_cobranca_aceitos: [], blocos };
    });
  }

  unidadeDoMorador(ator: AtorDaUnidade): Promise<UnidadeDoMorador> {
    return this.tenant.executar(ator, async (tx) => {
      const momento = await momentoDoCondominio(tx, ator.condominioId, this.relogio);
      const { vinculo, situacao } = await this.unidadeDoTitular(tx, ator, momento, 'morador');
      // Só quem tem vínculo preso a contrato (inquilino e dependentes dele) recebe o fim.
      const contrato = (await vinculosDeLocacao(tx, ator.condominioId, ator.unidadeId, momento))
        .filter((v) => v.vinculo_condominio_id === ator.vinculoCondominioId && !v.alemDaCarencia)
        // O contrato em aberto vale antes de um encerrado.
        .sort((a, b) => Number(a.encerrado_em !== null) - Number(b.encerrado_em !== null))[0];
      // RN-FI-03, padrão até a cobrança existir (D36): o habilitado paga as ordinárias; as
      // extraordinárias são do proprietário.
      const habilitado = vinculo.morador_habilitado;
      const fim = contrato
        ? fimDaLocacao(momento.fuso, {
            encerradoEm: contrato.encerrado_em,
            fimContratual: contrato.fim_contratual,
          })
        : null;
      return {
        id: ator.unidadeId,
        identificacao: vinculo.identificacao,
        bloco: vinculo.bloco_nome,
        situacao_ocupacao: situacao as UnidadeDoMorador['situacao_ocupacao'],
        meu_vinculo: vinculo.tipo_vinculo,
        morador_habilitado: habilitado,
        contrato_fim: fim,
        contrato_vence_em_dias: venceEmDias(fim, momento),
        responsavel_financeiro: {
          ordinarias: habilitado && vinculo.tipo_vinculo !== 'dependente',
          extraordinarias: habilitado && vinculo.tipo_vinculo === 'proprietario_representante',
        },
      };
    });
  }

  unidadeDoProprietario(ator: AtorDaUnidade): Promise<UnidadeDoProprietario> {
    return this.tenant.executar(ator, async (tx) => {
      const momento = await momentoDoCondominio(tx, ator.condominioId, this.relogio);
      const { vinculo, situacao } = await this.unidadeDoTitular(
        tx,
        ator,
        momento,
        'proprietario_nao_residente',
      );
      // Saída por carência ainda não gravada (D6): já vale como desocupada.
      const { desocupadas } = await saidasPendentes(tx, ator.condominioId, momento, ator.unidadeId);
      const alugada = situacao === 'alugada' && !desocupadas.length;
      const contrato = alugada ? await this.ultimoContrato(tx, ator) : undefined;
      const fim = contrato
        ? fimDaLocacao(momento.fuso, {
            encerradoEm: contrato.encerrado_em,
            fimContratual: contrato.fim_contratual,
          })
        : null;
      return {
        id: ator.unidadeId,
        identificacao: vinculo.identificacao,
        bloco: vinculo.bloco_nome,
        situacao_ocupacao: alugada ? 'alugada' : 'desocupada',
        contrato_inicio: contrato?.inicio_contratual ?? null,
        contrato_fim: fim,
        contrato_vence_em_dias: venceEmDias(fim, momento),
      };
    });
  }

  /** O guard já conferiu; se a unidade deixou de valer até aqui, a recusa é a mesma (C21-11). */
  private async unidadeDoTitular(
    tx: Transacao,
    ator: AtorDaUnidade,
    { agora, fuso }: Momento,
    papel: 'morador' | 'proprietario_nao_residente',
  ) {
    const vinculo = (await unidadesDosVinculos(tx, [ator.vinculoCondominioId], fuso, agora)).find(
      (u) => u.unidade_id === ator.unidadeId && u.papel === papel,
    );
    if (!vinculo) throw new VinculoInvalido();
    const { situacao_ocupacao } = await tx
      .selectFrom('unidade')
      .where('condominio_id', '=', ator.condominioId)
      .where('id', '=', ator.unidadeId)
      .select('situacao_ocupacao')
      .executeTakeFirstOrThrow();
    return { vinculo, situacao: situacao_ocupacao };
  }

  /** O contrato em aberto ou, sem ele, o encerrado por último, com a versão vigente. */
  private ultimoContrato(tx: Transacao, ator: AtorDaUnidade) {
    return (
      tx
        .selectFrom('contrato_locacao as cl')
        .innerJoin('versao_locacao as v', 'v.contrato_locacao_id', 'cl.id')
        .where('cl.condominio_id', '=', ator.condominioId)
        .where('cl.unidade_id', '=', ator.unidadeId)
        // DESC no PostgreSQL põe os nulos (em aberto) primeiro.
        .orderBy('cl.encerrado_em', 'desc')
        .orderBy('v.numero', 'desc')
        .select([
          'cl.encerrado_em',
          sql<string>`v.inicio_contratual::text`.as('inicio_contratual'),
          sql<string | null>`v.fim_contratual::text`.as('fim_contratual'),
        ])
        .limit(1)
        .executeTakeFirst()
    );
  }
}
