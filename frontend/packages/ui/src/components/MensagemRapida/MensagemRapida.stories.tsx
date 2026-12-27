// Mensagem rápida (DS 10.11).
import { MensagemRapida } from './MensagemRapida';

export default { title: 'Feedback/Mensagem rápida', component: MensagemRapida };

export const Confirmacao = {
  name: 'Confirmação',
  args: { texto: 'Mostrando Bloco B · Apto 302', aoFechar: () => {}, duracaoMs: 600_000 },
};
