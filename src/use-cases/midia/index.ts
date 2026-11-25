// C:\repository\proj-full-stack-backend\src\use-cases\midia\index.ts
import { MidiasRepository } from './midias.repository';

export { MidiasController } from './midias.controller';
export { MidiasEntity } from './midias.entity';
export { MidiasRepository } from './midias.repository';
export { midiasRoutes } from './midias.route';

export * from './midias.dto';
export * from './midias.validation';

export const midiasConfig = {
  tableName: 'midias',
  repoClass: MidiasRepository,
  findAll: 'findMidiasAll'
};
