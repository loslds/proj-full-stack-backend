// C:\repository\proj-full-stack-backend\src\use-cases\slide\slides.controller.ts
import { NextFunction, Request, Response } from 'express';
import { SlidesRepository } from './slides.repository';
import { SlidesCreate, SlidesUpdate } from './slides.dto';
import { HttpException } from '../../exceptions/HttpException';

export class SlidesController {
  constructor(private readonly slidesRepository: SlidesRepository) {}

  // ============================================================
  // * CRUD *
  // ============================================================

  /** POST → Criar novo slide */
  async createNewSlides(
    req: Request<{}, {}, SlidesCreate>,
    res: Response,
    next: NextFunction
  ) {
    try {
      const slides = await this.slidesRepository.createSlides(req.body);

      return res.status(201).send({
        success: true,
        slides
      });
    } catch (error) {
      next(error);
    }
  }

  /** PATCH → Atualizar pelo ID */
  async updateIdSlides(
    req: Request<{ slidesId: string }, {}, SlidesUpdate>,
    res: Response,
    next: NextFunction
  ) {
    try {
      const slidesId = Number(req.params.slidesId);

      if (Number.isNaN(slidesId) || slidesId <= 0) {
        throw new HttpException(400, 'ID do slide inválido');
      }

      const slides = await this.slidesRepository.updateSlidesId(
        slidesId,
        req.body
      );

      return res.status(200).send({
        success: true,
        slides
      });
    } catch (error) {
      next(error);
    }
  }

  /** DELETE → Remover pelo ID */
  async removeIdSlides(
    req: Request<{ slidesId: string }>,
    res: Response,
    next: NextFunction
  ) {
    try {
      const slidesId = Number(req.params.slidesId);

      if (Number.isNaN(slidesId) || slidesId <= 0) {
        throw new HttpException(400, 'ID inválido');
      }

      await this.slidesRepository.deleteSlidesId(slidesId);

      return res.status(200).send({
        success: true
      });
    } catch (error) {
      next(error);
    }
  }

  /** GET → Buscar pelo ID */
  async getOneSlidesId(
    req: Request<{ slidesId: string }>,
    res: Response,
    next: NextFunction
  ) {
    try {
      const slidesId = Number(req.params.slidesId);

      if (Number.isNaN(slidesId) || slidesId <= 0) {
        throw new HttpException(400, 'ID inválido');
      }

      const slides = await this.slidesRepository.findOneSlidesById(slidesId);

      return res.status(200).send({
        success: true,
        slides
      });
    } catch (error) {
      next(error);
    }
  }

  /** GET → Lista todos */
  async findAllSlides(req: Request, res: Response, next: NextFunction) {
    try {
      const slides = await this.slidesRepository.findSlidesAll(undefined, {
        id: 'DESC'
      });

      return res.status(200).send({
        success: true,
        slides
      });
    } catch (error) {
      next(error);
    }
  }

  // ============================================================
  // * CONSULTAS PERSONALIZADAS *
  // ============================================================

  /** GET → Pesquisa combinada */
  async searchSlidesAll(req: Request, res: Response, next: NextFunction) {
    try {
      const { nome } = req.query;

      // filtro numérico: valor inválido é recusado, nunca ignorado
      const numero = (campo: string): number | undefined => {
        const valor = req.query[campo];
        if (valor === undefined) return undefined;

        if (typeof valor !== 'string' || !/^\d+$/.test(valor)) {
          throw new HttpException(400, `Filtro ${campo} inválido`);
        }

        return Number(valor);
      };

      const slides = await this.slidesRepository.searchSlides({
        id: numero('id'),
        id_empresas: numero('id_empresas'),
        id_clientes: numero('id_clientes'),
        id_consumidores: numero('id_consumidores'),
        ativo: numero('ativo'),
        nome: nome !== undefined ? String(nome) : undefined
      });

      return res.status(200).send({
        success: true,
        slides
      });
    } catch (error) {
      next(error);
    }
  }
}
