import { Global, Module } from '@nestjs/common';
import { FONTE_PAPEL_ADMINISTRADORA, FONTE_PAPEL_SUPORTE } from '../acesso/index.js';
import { AuditoriaModule } from '../auditoria/index.js';
import { AdministradorasServico } from './aplicacao/administradoras.servico.js';
import { CondominiosDaPlataformaServico } from './aplicacao/condominios.servico.js';
import { GestaoServico } from './aplicacao/gestao.servico.js';
import { SuporteServico } from './aplicacao/suporte.servico.js';
import { fontePapelAdministradora, fontePapelSuporte } from './infra/papeis.js';

const SERVICOS = [
  CondominiosDaPlataformaServico,
  AdministradorasServico,
  SuporteServico,
  GestaoServico,
];

// Global: os módulos acesso e condominio consomem as portas sem importar plataforma (sem ciclo).
@Global()
@Module({
  imports: [AuditoriaModule],
  providers: [
    ...SERVICOS,
    { provide: FONTE_PAPEL_ADMINISTRADORA, useValue: fontePapelAdministradora },
    { provide: FONTE_PAPEL_SUPORTE, useValue: fontePapelSuporte },
  ],
  exports: [FONTE_PAPEL_ADMINISTRADORA, FONTE_PAPEL_SUPORTE, ...SERVICOS],
})
export class PlataformaModule {}
