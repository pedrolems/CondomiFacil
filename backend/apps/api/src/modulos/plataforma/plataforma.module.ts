import { Global, Module } from '@nestjs/common';
import { FONTE_PAPEL_ADMINISTRADORA, FONTE_PAPEL_SUPORTE } from '../acesso/index.js';
import { fontePapelAdministradora, fontePapelSuporte } from './infra/papeis.js';

// Global: os módulos acesso e condominio consomem as portas sem importar plataforma (sem ciclo).
@Global()
@Module({
  providers: [
    { provide: FONTE_PAPEL_ADMINISTRADORA, useValue: fontePapelAdministradora },
    { provide: FONTE_PAPEL_SUPORTE, useValue: fontePapelSuporte },
  ],
  exports: [FONTE_PAPEL_ADMINISTRADORA, FONTE_PAPEL_SUPORTE],
})
export class PlataformaModule {}
