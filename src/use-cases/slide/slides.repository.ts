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
import { EmpresasEntity } from '../empresa/empresas.entity';
import { HttpException } from '../../exceptions/HttpException';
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
    await this.assertEmpresa(slides.id_empresas);
    this.assertArquivos(slides);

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
      throw new HttpException(404, `Slide com ID ${slidesId} não encontrado.`);
    }

    const data = this.repo.create({
      ...current,
      ...slides,
      id: slidesId
    });

    await this.assertEmpresa(data.id_empresas);
    this.assertArquivos(data);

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
    id_midias?: number;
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

    if (typeof params.id_midias === 'number') {
      query.andWhere('slides.id_midias = :id_midias', {
        id_midias: params.id_midias
      });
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
  /** A empresa precisa existir; a linha 0 ("Não definido") não vale. */
  private async assertEmpresa(id_empresas: number): Promise<void> {
    const existe =
      id_empresas > 0 &&
      (await this.dataSource
        .getRepository(EmpresasEntity)
        .exists({ where: { id: id_empresas } }));

    if (!existe) {
      throw new HttpException(400, `Empresa ${id_empresas} não encontrada`);
    }
  }

  /** Os arquivos preenchidos precisam combinar com a mídia escolhida. */
  private assertArquivos(slide: {
    id_midias: number;
    arquivo_video?: string;
    arquivo_imagem?: string;
  }): void {
    const regras = [
      ['vídeo', Boolean(slide.arquivo_video), [1, 3]],
      ['imagem', Boolean(slide.arquivo_imagem), [2, 3]]
    ] as const;

    for (const [nome, preenchido, midias] of regras) {
      const exigido = (midias as readonly number[]).includes(slide.id_midias);

      if (exigido !== preenchido) {
        throw new HttpException(
          400,
          exigido
            ? `Informe o arquivo de ${nome} para esta mídia`
            : `Esta mídia não aceita arquivo de ${nome}`
        );
      }
    }
  }

  private validateId(id: number): void {
    if (typeof id !== 'number' || isNaN(id) || id <= 0) {
      throw new Error('Invalid slidesId');
    }
  }
}
