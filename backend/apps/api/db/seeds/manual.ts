// Seed manual mínimo: três condomínios fictícios (RM-25) e os documentos globais fictícios com a
// versão 1 publicada (RM-20), mais unidades, moradores, mandatos e
// funcionários (RM-21), e a plataforma: dois Admins, Suporte, administradora e assinaturas (RM-22); o Beta não tem blocos e tem síndico profissional.
import {
  condominio,
  documento,
  documentoVersao,
  governanca,
  juntar,
  type Manifesto,
  moradores,
  plataforma,
} from './fixtures.js';

const CENARIO = 'seed-manual';

const DOCUMENTOS = [
  documento(CENARIO, 'termos-de-uso', {
    tipo: 'termos_de_uso',
    titulo: 'Termos de uso (fictício)',
  }),
  documento(CENARIO, 'politica-de-privacidade', {
    tipo: 'politica_de_privacidade',
    titulo: 'Política de privacidade (fictício)',
  }),
  documento(CENARIO, 'como-funciona', {
    tipo: 'como_funciona',
    titulo: 'Como funciona (fictício)',
  }),
];

const ALFA = condominio(CENARIO, 'alfa', {
  nome: 'Condomínio Residencial Alfa (fictício)',
  modalidade_gestao: 'com_administradora',
});
const BETA = condominio(CENARIO, 'beta', {
  nome: 'Condomínio Residencial Beta (fictício)',
  modalidade_gestao: 'autogestao_essencial',
});
const GAMA = condominio(CENARIO, 'gama', {
  nome: 'Condomínio Residencial Gama (fictício)',
  fuso_horario: 'America/Manaus',
  modalidade_gestao: 'gestao_suporte',
});

const MORADORES_ALFA = moradores(CENARIO, ALFA, { comBlocos: true });
const MORADORES_BETA = moradores(CENARIO, BETA, { comBlocos: false });
const MORADORES_GAMA = moradores(CENARIO, GAMA, { comBlocos: true });

export const SEED_MANUAL: Manifesto = {
  cenario: CENARIO,
  condominios: [ALFA, BETA, GAMA],
  documentos: DOCUMENTOS,
  documentoVersoes: DOCUMENTOS.map((d) => documentoVersao(CENARIO, d, 1)),
  ...juntar([
    MORADORES_ALFA,
    MORADORES_BETA,
    MORADORES_GAMA,
    governanca(CENARIO, ALFA, MORADORES_ALFA, { comSubstituicao: true }),
    governanca(CENARIO, BETA, MORADORES_BETA, { profissional: true }),
    governanca(CENARIO, GAMA, MORADORES_GAMA),
    plataforma(CENARIO, [ALFA, BETA, GAMA]),
  ]),
};
