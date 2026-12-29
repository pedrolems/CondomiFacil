import { Global, Module } from '@nestjs/common';
import { FONTE_PAPEL_ADMINISTRADORA } from '../acesso/index.js';
import { AuditoriaModule } from '../auditoria/index.js';
import { AdministradorasServico } from './aplicacao/administradoras.servico.js';
import { CondominiosDaPlataformaServico } from './aplicacao/condominios.servico.js';
import { GestaoServico } from './aplicacao/gestao.servico.js';
import { fontePapelAdministradora } from './infra/papeis.js';

const SERVICOS = [CondominiosDaPlataformaServico, AdministradorasServico, GestaoServico];

// Global: os módulos acesso e condominio consomem a porta sem importar plataforma (sem ciclo).
@Global()
@Module({
  imports: [AuditoriaModule],
  providers: [
    ...SERVICOS,
    { provide: FONTE_PAPEL_ADMINISTRADORA, useValue: fontePapelAdministradora },
  ],
  exports: [FONTE_PAPEL_ADMINISTRADORA, ...SERVICOS],
})
export class PlataformaModule {}
