// C:\repository\proj-full-stack-backend\src\use-cases\slide\slides.repository.ts
import { assertSemDependentes } from '../../services/dependentes/dependentes.service';
import {
  DataSource,
  FindOptionsWhere,
  FindOptionsOrder,
  Repository
} from 'typeorm';

import { SlidesEntity } from './slides.entity';
import { EmpresasEntity } from '../empresa/empresas.entity';
import { ClientesEntity } from '../cliente/clientes.entity';
import { ConsumidoresEntity } from '../consumidor/consumidores.entity';
import { HttpException } from '../../exceptions/HttpException';
import {
  SLIDE_ID_MAX_PADRAO,
  slidesCreateSchema,
  slidesUpdateSchema,
  type SlidesCreate,
  type SlidesUpdate
} from './slides.dto';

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

  /** Grava os dados do slide. Nasce desativado até receber vídeo ou imagem. */
  async createSlides(slides: SlidesCreate): Promise<SlidesEntity> {
    // o parse descarta campos que só o sistema define (id, arquivos, conteúdo)
    const dados = slidesCreateSchema.parse(slides);
    const id_clientes = dados.id_clientes ?? 0;

    await this.assertEmpresa(dados.id_empresas);
    await this.assertCliente(id_clientes, dados.id_empresas);
    const id_consumidores = dados.id_consumidores ?? 0;
    await this.assertConsumidor(id_consumidores, id_clientes, dados.id_empresas);

    const data = this.repo.create({
      ...dados,
      id_clientes,
      id_consumidores,
      ativo: 0,
      createdBy: dados.createdBy ?? 0,
      updatedBy: dados.updatedBy ?? 0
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
    slides: SlidesUpdate
  ): Promise<SlidesEntity> {
    this.validateId(slidesId);

    const current = await this.repo.findOne({
      where: { id: slidesId }
    });

    if (!current) {
      throw new HttpException(404, `Slide com ID ${slidesId} não encontrado.`);
    }

    const dados = slidesUpdateSchema.parse(slides);
    const data = this.repo.create({
      ...current,
      ...dados,
      id: slidesId
    });

    if (this.isPadrao(slidesId)) {
      const mudouDono =
        data.id_empresas !== current.id_empresas ||
        data.id_clientes !== current.id_clientes ||
        data.id_consumidores !== current.id_consumidores;

      if (mudouDono) {
        throw new HttpException(409, 'Slide padrão não muda de empresa nem de cliente ou consumidor');
      }
    } else {
      await this.assertEmpresa(data.id_empresas);
      await this.assertCliente(data.id_clientes, data.id_empresas);
      await this.assertConsumidor(data.id_consumidores, data.id_clientes, data.id_empresas);
    }

    if (data.ativo === 1 && !data.videos && !data.imagens) {
      throw new HttpException(400, 'Slide sem vídeo e sem imagem não pode ser ativado');
    }

    return this.repo.save(data);
  }

  async deleteSlidesId(slidesId: number): Promise<boolean> {
    this.validateId(slidesId);

    if (this.isPadrao(slidesId)) {
      throw new HttpException(409, 'Slide padrão não é apagado; desative-o (ativo = 0)');
    }

    await assertSemDependentes('slides', slidesId);

    const result = await this.repo.delete(slidesId);

    if (result.affected === 0) {
      throw new HttpException(404, `Slide com ID ${slidesId} não encontrado.`);
    }

    return true;
  }

  // ============================================================
  // * CONSULTAS PERSONALIZADAS *
  // ============================================================
  async searchSlides(params: {
    id?: number;
    id_empresas?: number;
    id_clientes?: number;
    id_consumidores?: number;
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

    if (typeof params.id_clientes === 'number') {
      query.andWhere('slides.id_clientes = :id_clientes', {
        id_clientes: params.id_clientes
      });
    }

    if (typeof params.id_consumidores === 'number') {
      query.andWhere('slides.id_consumidores = :id_consumidores', {
        id_consumidores: params.id_consumidores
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

  /** O cliente (se houver) precisa ser da mesma empresa e não estar arquivado. */
  private async assertCliente(id_clientes: number, id_empresas: number): Promise<void> {
    if (id_clientes === 0) return;

    const existe = await this.dataSource
      .getRepository(ClientesEntity)
      .exists({ where: { id: id_clientes, id_empresas, arquivado: 0 } });

    if (!existe) {
      throw new HttpException(
        400,
        `Cliente ${id_clientes} não encontrado na empresa ${id_empresas}`
      );
    }
  }

  /** O consumidor (se houver) é da mesma empresa, não arquivado e sem cliente junto. */
  private async assertConsumidor(
    id_consumidores: number,
    id_clientes: number,
    id_empresas: number
  ): Promise<void> {
    if (id_consumidores === 0) return;

    if (id_clientes > 0) {
      throw new HttpException(400, 'Informe cliente ou consumidor, não os dois');
    }

    const existe = await this.dataSource
      .getRepository(ConsumidoresEntity)
      .exists({ where: { id: id_consumidores, id_empresas, arquivado: 0 } });

    if (!existe) {
      throw new HttpException(
        400,
        `Consumidor ${id_consumidores} não encontrado na empresa ${id_empresas}`
      );
    }
  }

  private isPadrao(id: number): boolean {
    return id <= SLIDE_ID_MAX_PADRAO;
  }

  private validateId(id: number): void {
    if (!Number.isInteger(id) || id <= 0) {
      throw new HttpException(400, 'ID do slide inválido');
    }
  }
}
