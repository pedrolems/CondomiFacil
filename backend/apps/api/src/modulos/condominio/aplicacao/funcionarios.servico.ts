// Funcionários: listar e desligar (RN-CD-03, 08, 09). Quem cadastra é o pré-cadastro
// (pessoas.servico.ts). As mesmas regras valem para a administradora e para a autogestão.
import { Inject, Injectable } from '@nestjs/common';
import type { ComponentesAdministradora } from '@condomifacil/shared-types/administradora';
import { Conflito, RecursoNaoEncontrado } from '../../../compartilhado/erros/index.js';
import { Idempotencia, type Requisicao } from '../../../compartilhado/idempotencia/index.js';
import { sql, TenantContext, type Transacao } from '../../../compartilhado/tenant/index.js';
import { dataLocal, somarDias } from '../../acesso/index.js';
import { AuditoriaServico } from '../../auditoria/index.js';
import { RELOGIO, type Relogio } from '../../autenticacao/index.js';
import { data, recusarFuturo } from './datas.js';
import { invalido, type Ator, type Pagina } from './estrutura.servico.js';
import {
  ateAgora,
  encerrarSemLaco,
  meiaNoite,
  momentoDoCondominio,
  travarVinculos,
} from './unidade-em-uso.js';

type Esq = ComponentesAdministradora['schemas'];
export type Funcionario = Esq['FuncionarioAdministradora'];
export type EntradaDeDesligamento = Esq['DesligarFuncionarioEntradaAdministradora'];
export type Desligamento = Esq['DesligamentoFuncionarioAdministradora'];

export interface FiltrosDeFuncionario extends Pagina {
  setor?: string;
  busca?: string;
  ordenarPor: 'nome' | 'admitido_em';
  decrescente: boolean;
}

@Injectable()
export class FuncionariosServico {
  constructor(
    @Inject(TenantContext) private readonly tenant: TenantContext,
    @Inject(Idempotencia) private readonly idempotencia: Idempotencia,
    @Inject(AuditoriaServico) private readonly auditoria: AuditoriaServico,
    @Inject(RELOGIO) private readonly relogio: Relogio,
  ) {}

  /** Só quem não foi desligado, sem conta anonimizada (D24). */
  listar(ator: Ator, f: FiltrosDeFuncionario): Promise<Funcionario[]> {
    return this.tenant.executar(ator, async (tx) => {
      const coluna = f.ordenarPor === 'nome' ? 'u.nome' : 'f.admitido_em';
      const direcao = f.decrescente ? 'desc' : 'asc';
      let q = this.funcionarios(tx, ator)
        .where('f.desligado_em', 'is', null)
        .where('u.anonimizado_em', 'is', null)
        .orderBy(coluna, direcao)
        .orderBy('f.id', direcao)
        .limit(f.limite + 1);
      // Gravado em minúsculas (pré-cadastro).
      if (f.setor !== undefined) q = q.where('f.setor', '=', f.setor.trim().toLowerCase());
      if (f.busca) {
        // % e _ são texto na busca; a barra é o escape padrão do LIKE.
        const trecho = `%${f.busca.replace(/[\\%_]/g, '\\$&')}%`;
        q = q.where((eb) =>
          eb.or([eb('u.nome', 'ilike', trecho), eb('f.empresa_nome', 'ilike', trecho)]),
        );
      }
      if (f.depoisDe) {
        // Sem o filtro de ativos: quem saiu entre uma página e outra ainda serve de cursor.
        const ultima = await this.funcionarios(tx, ator)
          .where('f.id', '=', f.depoisDe)
          .executeTakeFirst();
        if (!ultima) throw invalido('cursor');
        q = q.where((eb) =>
          eb(
            eb.refTuple(coluna, 'f.id'),
            f.decrescente ? '<' : '>',
            eb.tuple(ultima[f.ordenarPor], ultima.id),
          ),
        );
      }
      return q.execute();
    });
  }

  /** A guarda de idempotência fica só com o id: a resposta é sempre lida do banco. */
  async desligar(
    ator: Ator,
    requisicao: Requisicao,
    funcionarioId: string,
    e: EntradaDeDesligamento,
  ): Promise<Desligamento> {
    const c = ator.condominioId;
    const dia = data('desligado_em', e.desligado_em);
    await this.idempotencia.executar(ator, requisicao, async (tx) => {
      await travarVinculos(tx, c);
      const { agora, fuso } = await momentoDoCondominio(tx, c, this.relogio);
      // Sem FOR UPDATE: a política de alteração esconderia o já desligado (404 em vez de 409). Quem
      // escreve aqui já está em fila pelo bloqueio acima.
      const f = await this.funcionarios(tx, ator)
        .where('f.id', '=', funcionarioId)
        .executeTakeFirst();
      if (!f) throw new RecursoNaoEncontrado();
      if (f.desligado_em) throw new Conflito();
      recusarFuturo(dia > dataLocal(agora, fuso));
      if (dia < f.admitido_em) throw invalido('desligado_em');
      await tx
        .updateTable('funcionario')
        .set({ desligado_em: dia })
        .where('condominio_id', '=', c)
        .where('id', '=', f.id)
        .execute();
      // Hoje: agora. Dia passado: o início do dia seguinte.
      await encerrarSemLaco(
        tx,
        c,
        [{ id: f.id, vinculo_condominio_id: f.vinculo_condominio_id }],
        sql<Date>`least(${meiaNoite(somarDias(dia, 1), fuso)}, ${ateAgora(agora)})`,
        [], // nenhum vínculo de unidade sai junto
      );
      await this.auditoria.registrar(tx, {
        condominioId: c,
        ator: { usuarioId: ator.usuarioId },
        papelEfetivo: ator.papel,
        acao: 'funcionario.desligar',
        entidadeTipo: 'funcionario',
        entidadeReferencia: f.id,
        depois: { vinculo_condominio_id: f.vinculo_condominio_id, desligado_em: dia },
        motivo: e.motivo ?? undefined,
        correlacaoOperacao: ator.correlacao,
      });
      return { status: 200, corpo: { id: f.id } };
    });
    const funcionario = await this.tenant.executar(ator, (tx) =>
      this.funcionarios(tx, ator).where('f.id', '=', funcionarioId).executeTakeFirstOrThrow(),
    );
    // Chamados ainda não existem (C21-06).
    return { funcionario, chamados_devolvidos_a_fila: 0 };
  }

  // Do usuario só sai o nome.
  private funcionarios(tx: Transacao, ator: Ator) {
    return tx
      .selectFrom('funcionario as f')
      .innerJoin('vinculo_condominio as vc', 'vc.id', 'f.vinculo_condominio_id')
      .innerJoin('usuario as u', 'u.id', 'vc.usuario_id')
      .where('f.condominio_id', '=', ator.condominioId)
      .select([
        'f.id',
        'f.vinculo_condominio_id',
        'u.nome',
        'f.setor',
        'f.empresa_nome',
        sql<string>`f.admitido_em::text`.as('admitido_em'),
        sql<string | null>`f.desligado_em::text`.as('desligado_em'),
      ]);
  }
}
