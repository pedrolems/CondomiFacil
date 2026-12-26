import { Module } from '@nestjs/common';
import { Idempotencia } from '../../compartilhado/idempotencia/index.js';
import { AuditoriaModule } from '../auditoria/index.js';
import { EstruturaServico } from './aplicacao/estrutura.servico.js';

// Usa o TenantContext do TenantModule global (app_user).
@Module({
  imports: [AuditoriaModule],
  providers: [Idempotencia, EstruturaServico],
  exports: [EstruturaServico],
})
export class CondominioModule {}
