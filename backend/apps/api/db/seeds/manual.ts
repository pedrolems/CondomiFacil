// Seed manual mínimo: três condomínios fictícios (RM-25) e os documentos globais fictícios com a
// versão 1 publicada (RM-20), mais unidades e moradores (RM-21); o Beta não tem blocos.
import {
  condominio,
  documento,
  documentoVersao,
  juntar,
  type Manifesto,
  moradores,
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

const MORADORES = [
  moradores(CENARIO, ALFA, { comBlocos: true }),
  moradores(CENARIO, BETA, { comBlocos: false }),
  moradores(CENARIO, GAMA, { comBlocos: true }),
];

export const SEED_MANUAL: Manifesto = {
  cenario: CENARIO,
  condominios: [ALFA, BETA, GAMA],
  documentos: DOCUMENTOS,
  documentoVersoes: DOCUMENTOS.map((d) => documentoVersao(CENARIO, d, 1)),
  ...juntar(MORADORES),
};
