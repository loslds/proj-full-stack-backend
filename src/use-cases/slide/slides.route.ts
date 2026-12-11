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

// GET -> O que a Home e os Visitantes mostram: os da empresa, senão os padrão
slidesRoute.get('/apresentacao', async (_req, res, next) => {
  try {
    const todos = await slidesRepository.findSlidesAll({ ativo: 1, id_clientes: 0, id_consumidores: 0 });
    const empresa = todos.find(s => s.id_empresas > 0)?.id_empresas ?? 0;
    res.json({ success: true, slides: todos.filter(s => s.id_empresas === empresa) });
  } catch (erro) {
    next(erro);
  }
});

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
