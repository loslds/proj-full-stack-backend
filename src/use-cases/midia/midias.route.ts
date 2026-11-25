// C:\repository\proj-full-stack-backend\src\use-cases\midia\midias.route.ts
import { Router } from 'express';
import { AppDataSource } from '../../config/db';
import { MidiasController } from './midias.controller';
import { MidiasRepository } from './midias.repository';
import {
  midiascreateValidation,
  midiasupdateValidation
} from './midias.validation';

const midiasRepository = new MidiasRepository(AppDataSource);
const controller = new MidiasController(midiasRepository);
const midiasRoute = Router();

// ==========================================================
// ROTAS FIXAS
// Sempre declarar antes das rotas dinâmicas
// ==========================================================

// GET -> Lista todas as mídias
midiasRoute.get('/', controller.findAllMidias.bind(controller));

// GET -> Pesquisa por nome aproximado
midiasRoute.get('/search-nome', controller.searchMidiasNome.bind(controller));

// POST -> Cria nova mídia
midiasRoute.post(
  '/',
  midiascreateValidation,
  controller.createNewMidias.bind(controller)
);

// ==========================================================
// ROTAS DINÂMICAS
// ==========================================================

// GET -> Busca por ID
midiasRoute.get('/:midiasId', controller.getOneMidiasId.bind(controller));

// PATCH -> Atualiza por ID
midiasRoute.patch(
  '/:midiasId',
  midiasupdateValidation,
  controller.updateIdMidias.bind(controller)
);

// DELETE -> Remove por ID
midiasRoute.delete('/:midiasId', controller.removeIdMidias.bind(controller));

export { midiasRoute as midiasRoutes };
