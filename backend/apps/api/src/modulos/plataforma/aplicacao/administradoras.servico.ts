// Administradoras e suas equipes (RF-AD-22, RN-PL-09). Encerrar a administradora encerra a equipe e
// é recusado com administração vigente: quem garante é o banco.
import { randomUUID } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import type { ComponentesPlataforma } from '@condomifacil/shared-types/plataforma';
import { Conflito, RecursoNaoEncontrado } from '../../../compartilhado/erros/index.js';
import { sql, TenantContext, type Transacao } from '../../../compartilhado/tenant/index.js';
import { AuditoriaServico } from '../../auditoria/index.js';
import { acharOuCriarConta, pessoaDoCorpo, texto } from '../../condominio/index.js';
import {
  administradoraEncerrada,
  autoconcessao,
  mascarar,
  traduzir,
  valorDoCursor,
} from './comum.js';

type Esq = ComponentesPlataforma['schemas'];
export type Administradora = Esq['AdministradoraPlataforma'];
export type EntradaDeAdministradora = Esq['AdministradoraEntradaPlataforma'];
export type MembroDaEquipe = Esq['MembroEquipePlataforma'];
export type EntradaDeMembro = Esq['MembroEquipeEntradaPlataforma'];

interface Pagina {
  limite: number;
  depoisDe?: string;
}

const COLUNAS = ['id', 'nome', 'documento_protegido', 'encerrada_em'] as const;

// Os instantes saem como Date e viram texto ISO no JSON.
const saida = (a: {
  id: string;
  nome: string;
  documento_protegido: string;
  encerrada_em: Date | null;
}): Administradora => ({
  id: a.id,
  nome: a.nome,
  documento_mascarado: mascarar(a.documento_protegido)!,
  encerrada_em: a.encerrada_em as unknown as string | null,
});

@Injectable()
export class AdministradorasServico {
  constructor(
    @Inject(TenantContext) private readonly tenant: TenantContext,
    @Inject(AuditoriaServico) private readonly auditoria: AuditoriaServico,
  ) {}

  /** Todas, inclusive as encerradas, por nome. */
  listar(usuarioId: string, f: Pagina): Promise<Administradora[]> {
    return this.tenant.executarComoPlataforma({ usuarioId }, async (tx) => {
      let q = tx
        .selectFrom('administradora')
        .select(COLUNAS)
        .orderBy('nome')
        .orderBy('id')
        .limit(f.limite + 1);
      if (f.depoisDe) {
        const nome = await valorDoCursor(tx, 'administradora', 'nome', f.depoisDe);
        q = q.where(sql<boolean>`(nome, id) > (${nome}, ${f.depoisDe}::uuid)`);
      }
      return (await q.execute()).map(saida);
    });
  }

  cadastrar(usuarioId: string, e: EntradaDeAdministradora): Promise<Administradora> {
    const nome = texto('nome', e.nome);
    return this.tenant
      .executarComoPlataforma({ usuarioId }, async (tx) => {
        const id = randomUUID();
        const a = await tx
          .insertInto('administradora')
          .values({ id, nome, documento_protegido: e.documento })
          .returning(COLUNAS)
          .executeTakeFirstOrThrow();
        await this.auditar(tx, usuarioId, 'administradora.cadastrar', 'administradora', id, {});
        return saida(a);
      })
      .catch(traduzir);
  }

  encerrar(usuarioId: string, id: string): Promise<Administradora> {
    return this.tenant
      .executarComoPlataforma({ usuarioId }, async (tx) => {
        await this.exigirExistente(tx, id);
        const a = await tx
          .updateTable('administradora')
          .set({ encerrada_em: sql<Date>`now()` })
          .where('id', '=', id)
          .where('encerrada_em', 'is', null)
          .returning(COLUNAS)
          .executeTakeFirst();
        if (!a) throw administradoraEncerrada();
        await this.auditar(tx, usuarioId, 'administradora.encerrar', 'administradora', id, {
          encerrada_em: a.encerrada_em!.toISOString(),
        });
        return saida(a);
      })
      .catch(traduzir);
  }

  /** Só os vigentes, do mais antigo para o mais novo. */
  listarEquipe(usuarioId: string, id: string, f: Pagina): Promise<MembroDaEquipe[]> {
    return this.tenant.executarComoPlataforma({ usuarioId }, async (tx) => {
      await this.exigirExistente(tx, id);
      let q = this.membros(tx, id)
        .where('m.fim', 'is', null)
        .orderBy('m.inicio')
        .orderBy('m.id')
        .limit(f.limite + 1);
      if (f.depoisDe) {
        const inicio = await valorDoCursor(tx, 'usuario_administradora', 'inicio', f.depoisDe);
        q = q.where(sql<boolean>`(m.inicio, m.id) > (${inicio}::timestamptz, ${f.depoisDe}::uuid)`);
      }
      return (await q.execute()).map((l) => this.membro(l));
    });
  }

  /** Conta existente é reaproveitada sem alteração; a nova nasce pré-cadastrada, sem e-mail. */
  adicionar(usuarioId: string, id: string, e: EntradaDeMembro): Promise<MembroDaEquipe> {
    const { nome, email } = pessoaDoCorpo(e);
    return this.tenant
      .executarComoPlataforma({ usuarioId }, async (tx) => {
        if ((await this.exigirExistente(tx, id)).encerrada_em) throw administradoraEncerrada();
        const conta = await acharOuCriarConta(tx, nome, email);
        if (conta.id === usuarioId) throw autoconcessao();
        const membroId = randomUUID();
        await tx
          .insertInto('usuario_administradora')
          .values({
            id: membroId,
            administradora_id: id,
            usuario_id: conta.id,
            inicio: sql<Date>`now()`,
          })
          .execute();
        const membro = this.membro(
          await this.membros(tx, id).where('m.id', '=', membroId).executeTakeFirstOrThrow(),
        );
        await this.auditar(tx, usuarioId, 'equipe.adicionar', 'usuario_administradora', membroId, {
          administradora_id: id,
          usuario_id: conta.id,
        });
        return membro;
      })
      .catch(traduzir);
  }

  encerrarMembro(usuarioId: string, id: string, membroId: string): Promise<MembroDaEquipe> {
    return this.tenant
      .executarComoPlataforma({ usuarioId }, async (tx) => {
        const alvo = () => this.membros(tx, id).where('m.id', '=', membroId).executeTakeFirst();
        if (!(await alvo())) throw new RecursoNaoEncontrado();
        const gravado = await tx
          .updateTable('usuario_administradora')
          .set({ fim: sql<Date>`greatest(inicio, now())` })
          .where('id', '=', membroId)
          .where('fim', 'is', null)
          .returning('usuario_id')
          .executeTakeFirst();
        if (!gravado)
          throw new Conflito('EQUIPE_ESTADO_INVALIDO', 'Esta pessoa já saiu da equipe.');
        const membro = this.membro((await alvo())!);
        await this.auditar(tx, usuarioId, 'equipe.encerrar', 'usuario_administradora', membroId, {
          administradora_id: id,
          usuario_id: gravado.usuario_id,
        });
        return membro;
      })
      .catch(traduzir);
  }

  private async exigirExistente(tx: Transacao, id: string) {
    const a = await tx
      .selectFrom('administradora')
      .where('id', '=', id)
      .select('encerrada_em')
      .executeTakeFirst();
    if (!a) throw new RecursoNaoEncontrado();
    return a;
  }

  private membros(tx: Transacao, administradoraId: string) {
    return tx
      .selectFrom('usuario_administradora as m')
      .innerJoin('usuario as u', 'u.id', 'm.usuario_id')
      .where('m.administradora_id', '=', administradoraId)
      .select(['m.id', 'm.inicio', 'm.fim', 'u.id as usuario_id', 'u.nome', 'u.email_normalizado']);
  }

  private membro(l: {
    id: string;
    inicio: Date;
    fim: Date | null;
    usuario_id: string;
    nome: string;
    email_normalizado: string | null;
  }): MembroDaEquipe {
    return {
      id: l.id,
      usuario: { id: l.usuario_id, nome: l.nome, email: l.email_normalizado! },
      inicio: l.inicio as unknown as string,
      fim: l.fim as unknown as string | null,
    };
  }

  private auditar(
    tx: Transacao,
    atorUsuarioId: string,
    acao: string,
    entidadeTipo: string,
    entidadeReferencia: string,
    depois: Record<string, unknown>,
  ) {
    return this.auditoria.registrarPlataforma(tx, {
      atorUsuarioId,
      acao,
      entidadeTipo,
      entidadeReferencia,
      depois,
    });
  }
}
