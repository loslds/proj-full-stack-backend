// C:\repository\proj-full-stack-backend\src\use-cases\slide\slides.repository.ts
import { assertSemDependentes } from '../../services/dependentes/dependentes.service';
import {
  DataSource,
  DeepPartial,
  FindOptionsWhere,
  FindOptionsOrder,
  Repository
} from 'typeorm';

import { SlidesEntity } from './slides.entity';
import type { SlidesCreate } from './slides.dto';

export class SlidesRepository {
  private repo: Repository<SlidesEntity>;

  constructor(private readonly dataSource: DataSource) {
    this.repo = this.dataSource.getRepository(SlidesEntity);
  }

  // ============================================================
  // * CRUD *
  // ============================================================
  async findSlidesAll(
    where?: FindOptionsWhere<SlidesEntity> | FindOptionsWhere<SlidesEntity>[],
    orderBy: FindOptionsOrder<SlidesEntity> = { id: 'ASC' }
  ): Promise<SlidesEntity[]> {
    return this.repo.find({
      where,
      order: orderBy
    });
  }

  async createSlides(slides: SlidesCreate): Promise<SlidesEntity> {
    const data = this.repo.create({
      ...slides,
      createdBy: slides.createdBy ?? 0,
      updatedBy: slides.updatedBy ?? 0
    });

    return this.repo.save(data);
  }

  async findOneSlidesById(slidesId: number): Promise<SlidesEntity | null> {
    this.validateId(slidesId);

    return this.repo.findOne({
      where: { id: slidesId }
    });
  }

  async updateSlidesId(
    slidesId: number,
    slides: DeepPartial<SlidesEntity>
  ): Promise<SlidesEntity> {
    this.validateId(slidesId);

    const current = await this.repo.findOne({
      where: { id: slidesId }
    });

    if (!current) {
      throw new Error(`Slide com ID ${slidesId} não encontrado.`);
    }

    const data = this.repo.create({
      ...current,
      ...slides,
      id: slidesId
    });

    return this.repo.save(data);
  }

  async deleteSlidesId(slidesId: number): Promise<boolean> {
    await assertSemDependentes('slides', Number(slidesId));
    this.validateId(slidesId);

    const result = await this.repo.delete(slidesId);

    if (result.affected === 0) {
      throw new Error(`Slide com ID ${slidesId} não encontrado.`);
    }

    return true;
  }

  // ============================================================
  // * CONSULTAS PERSONALIZADAS *
  // ============================================================
  async searchSlides(params: {
    id?: number;
    id_empresas?: number;
    tipo?: string;
    ativo?: number;
    nome?: string;
  }): Promise<SlidesEntity[]> {
    const query = this.repo
      .createQueryBuilder('slides')
      .orderBy('slides.id', 'ASC');

    if (typeof params.id === 'number') {
      query.andWhere('slides.id = :id', { id: params.id });
    }

    if (typeof params.id_empresas === 'number') {
      query.andWhere('slides.id_empresas = :id_empresas', {
        id_empresas: params.id_empresas
      });
    }

    if (params.tipo) {
      query.andWhere('slides.tipo = :tipo', { tipo: params.tipo });
    }

    if (typeof params.ativo === 'number') {
      query.andWhere('slides.ativo = :ativo', { ativo: params.ativo });
    }

    if (params.nome) {
      query.andWhere('slides.nome LIKE :nome COLLATE utf8mb4_general_ci', {
        nome: `%${params.nome}%`
      });
    }

    return query.getMany();
  }

  // ============================================================
  // * UTIL *
  // ============================================================
  private validateId(id: number): void {
    if (typeof id !== 'number' || isNaN(id) || id <= 0) {
      throw new Error('Invalid slidesId');
    }
  }
}
