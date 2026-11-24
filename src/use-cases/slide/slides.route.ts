// C:\repository\proj-full-stack-backend\src\use-cases\slide\slides.route.ts

import { Router } from 'express';
import { AppDataSource } from '../../config/db';
import { SlidesController } from './slides.controller';
import { SlidesRepository } from './slides.repository';
import {
  slidescreateValidation,
  slidesupdateValidation
} from './slides.validation';

const slidesRepository = new SlidesRepository(AppDataSource);
const controller = new SlidesController(slidesRepository);
const slidesRoute = Router();

// ==========================================================
// ROTAS FIXAS
// Sempre declarar antes das rotas dinâmicas
// ==========================================================

// GET -> Lista todos os slides
slidesRoute.get('/', controller.findAllSlides.bind(controller));

// GET -> Pesquisa combinada
slidesRoute.get('/search', controller.searchSlidesAll.bind(controller));

// POST -> Cria novo slide
slidesRoute.post(
  '/',
  slidescreateValidation,
  controller.createNewSlides.bind(controller)
);

// ==========================================================
// ROTAS DINÂMICAS
// ==========================================================

// GET -> Busca por ID
slidesRoute.get('/:slidesId', controller.getOneSlidesId.bind(controller));

// PATCH -> Atualiza por ID
slidesRoute.patch(
  '/:slidesId',
  slidesupdateValidation,
  controller.updateIdSlides.bind(controller)
);

// DELETE -> Remove por ID
slidesRoute.delete('/:slidesId', controller.removeIdSlides.bind(controller));

export { slidesRoute as slidesRoutes };
