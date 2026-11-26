
// C:\repository\proj-full-stack-backend\src\use-cases\chave\chaves.repository.ts

import { HttpException } from '../../exceptions/HttpException';
import { hashSenha, jaEstaEmHash } from '../../helpers/senha';
import { assertSemDependentes } from '../../services/dependentes/dependentes.service';
import {
  DataSource,
  DeepPartial,
  FindOptionsWhere,
  FindOptionsOrder,
  Repository
} from 'typeorm';

import { ChavesEntity } from './chaves.entity';
import type { ChavesCreate } from './chaves.dto';

// Não diz o que conflitou (identificador, empresa ou senha): só o código, para o
// suporte localizar. AC-01 = acesso (empresa + identificador) já em uso.
const MSG_ACESSO_NAO_ACEITO =
  'Acesso não aceito. Digite outro acesso. Código de possível conflito: AC-01';

export class ChavesRepository {
  private repo: Repository<ChavesEntity>;

  constructor(private readonly dataSource: DataSource) {
    this.repo = this.dataSource.getRepository(ChavesEntity);
  }

  // ============================================================
  // * DUPLICIDADE *
  // ============================================================
  async hasDuplicatedChaves(
    identificador?: string,
    id_empresas?: number,
    excludes: number[] = []
  ): Promise<ChavesEntity | null> {
    const query = this.repo.createQueryBuilder('chaves');

    if (identificador) {
      query.andWhere(
        'chaves.identificador = :identificador COLLATE utf8mb4_general_ci',
        { identificador }
      );
    }

    if (typeof id_empresas === 'number') {
      query.andWhere('chaves.id_empresas = :id_empresas', { id_empresas });
    }

    if (excludes.length > 0) {
      query.andWhere('chaves.id NOT IN (:...excludes)', { excludes });
    }

    return query.getOne();
  }

  /** A empresa da chave tem de ser a do cadastro do usuário. */
  private async assertEmpresaDoUsuario(
    id_users: number,
    id_empresas: number
  ): Promise<void> {
    if (id_users <= 0) return;

    const [dono] = await this.repo.manager.query(
      `SELECT c.id_empresas FROM users u
         JOIN cadastros c ON c.id = u.id_cadastros
        WHERE u.id = ?`,
      [id_users]
    );
    if (!dono || Number(dono.id_empresas) !== id_empresas) {
      throw new HttpException(409, 'O usuário não pertence a esta empresa.');
    }
  }

  // ============================================================
  // * CRUD *
  // ============================================================
  async findChavesAll(
    where?: FindOptionsWhere<ChavesEntity> | FindOptionsWhere<ChavesEntity>[],
    orderBy: FindOptionsOrder<ChavesEntity> = { id: 'ASC' }
  ): Promise<ChavesEntity[]> {
    return this.repo.find({
      where,
      relations: {
        users: {
          cadastros: {
            empresas: true,
            visitantes: true,
            consumidores: true,
            clientes: true,
            fornecedores: true,
            funcionarios: true,
            cidades: {
              estados: true
            },
            imagens: true
          }
        }
      },
      order: orderBy
    });
  }

  async createChaves(chaves: ChavesCreate): Promise<ChavesEntity> {
    await this.assertEmpresaDoUsuario(
      chaves.id_users ?? 0,
      chaves.id_empresas ?? 0
    );

    const duplicated = await this.hasDuplicatedChaves(
      chaves.identificador,
      chaves.id_empresas
    );

    if (duplicated) {
      throw new HttpException(409, MSG_ACESSO_NAO_ACEITO);
    }

    // A senha chega em claro e vai guardada só como hash (scrypt).
    const psw_hash = jaEstaEmHash(chaves.psw_hash)
      ? chaves.psw_hash
      : await hashSenha(chaves.psw_hash);

    const pin_hash = chaves.pin_hash
      ? jaEstaEmHash(chaves.pin_hash)
        ? chaves.pin_hash
        : await hashSenha(chaves.pin_hash)
      : '';

    const data = this.repo.create({
      ...chaves,
      psw_hash,
      pin_hash,
      id_users: chaves.id_users ?? 0,
      ativo: chaves.ativo ?? 1,
      createdBy: chaves.createdBy ?? 0,
      updatedBy: chaves.updatedBy ?? 0
    });

    // O usuário nasce com is_actived = 0; ao criar o seu login (chave) ele
    // passa a 1. Só ativa quem nunca foi bloqueado nem arquivado: bloqueio
    // (tipo_bloqueio preenchido) só sai pelo prazo, resgate ou master.
    return this.repo.manager.transaction(async (manager) => {
      const salva = await manager.getRepository(ChavesEntity).save(data);

      if (salva.id_users > 0) {
        await manager.query(
          `UPDATE users SET is_actived = 1
            WHERE id = ? AND is_actived = 0 AND arquivado = 0 AND tipo_bloqueio = ''`,
          [salva.id_users]
        );
      }

      return salva;
    });
  }

  async findOneChavesById(chavesId: number): Promise<ChavesEntity | null> {
    this.validateId(chavesId);

    return this.repo.findOne({
      where: { id: chavesId },
      relations: {
        users: {
          cadastros: {
            empresas: true,
            visitantes: true,
            consumidores: true,
            clientes: true,
            fornecedores: true,
            funcionarios: true,
            cidades: {
              estados: true
            },
            imagens: true
          }
        }
      }
    });
  }

  async updateChavesId(
    chavesId: number,
    chaves: DeepPartial<ChavesEntity>
  ): Promise<ChavesEntity> {
    this.validateId(chavesId);

    const current = await this.repo.findOne({
      where: { id: chavesId }
    });

    if (!current) {
      throw new Error(`Chave com ID ${chavesId} não encontrada.`);
    }

    // só confere quando o dono ou a empresa mudam
    if (chaves.id_users !== undefined || chaves.id_empresas !== undefined) {
      await this.assertEmpresaDoUsuario(
        chaves.id_users ?? current.id_users,
        chaves.id_empresas ?? current.id_empresas
      );
    }

    const duplicated = await this.hasDuplicatedChaves(
      chaves.identificador ?? current.identificador,
      chaves.id_empresas ?? current.id_empresas,
      [chavesId]
    );

    if (duplicated) {
      throw new HttpException(409, MSG_ACESSO_NAO_ACEITO);
    }

    // senha e PIN nunca entram em claro: se vierem no PATCH, viram hash
    const novo: DeepPartial<ChavesEntity> = { ...chaves };
    if (typeof novo.psw_hash === 'string' && novo.psw_hash) {
      novo.psw_hash = jaEstaEmHash(novo.psw_hash) ? novo.psw_hash : await hashSenha(novo.psw_hash);
    }
    if (typeof novo.pin_hash === 'string' && novo.pin_hash) {
      novo.pin_hash = jaEstaEmHash(novo.pin_hash) ? novo.pin_hash : await hashSenha(novo.pin_hash);
    }

    const data = this.repo.create({
      ...current,
      ...novo,
      id: chavesId
    });

    return this.repo.save(data);
  }

  async deleteChavesId(chavesId: number): Promise<boolean> {
    await assertSemDependentes('chaves', Number(chavesId));
    this.validateId(chavesId);

    const current = await this.repo.findOne({
      where: { id: chavesId }
    });

    if (!current) {
      throw new Error(`Chave com ID ${chavesId} não encontrada.`);
    }

    current.ativo = 0;

    await this.repo.save(current);

    return true;
  }

  // ============================================================
  // * CONSULTAS PERSONALIZADAS *
  // ============================================================
  async searchChaves(params: {
    id?: number;
    id_users?: number;
    identificador?: string;
    ativo?: number;
    createdBy?: number;
    updatedBy?: number;
  }): Promise<ChavesEntity[]> {
    const query = this.repo
      .createQueryBuilder('chaves')
      .leftJoinAndSelect('chaves.users', 'users')
      .leftJoinAndSelect('users.cadastros', 'cadastros')
      .leftJoinAndSelect('cadastros.empresas', 'empresas')
      .leftJoinAndSelect('cadastros.visitantes', 'visitantes')
      .leftJoinAndSelect('cadastros.consumidores', 'consumidores')
      .leftJoinAndSelect('cadastros.clientes', 'clientes')
      .leftJoinAndSelect('cadastros.fornecedores', 'fornecedores')
      .leftJoinAndSelect('cadastros.funcionarios', 'funcionarios')
      .leftJoinAndSelect('cadastros.cidades', 'cidades')
      .leftJoinAndSelect('cidades.estados', 'estados')
      .leftJoinAndSelect('cadastros.imagens', 'imagens')
      .orderBy('chaves.id', 'ASC');

    if (typeof params.id === 'number') {
      query.andWhere('chaves.id = :id', { id: params.id });
    }

    if (typeof params.id_users === 'number') {
      query.andWhere('chaves.id_users = :id_users', {
        id_users: params.id_users
      });
    }

    if (params.identificador) {
      query.andWhere(
        'chaves.identificador LIKE :identificador COLLATE utf8mb4_general_ci',
        { identificador: `%${params.identificador}%` }
      );
    }

    if (typeof params.ativo === 'number') {
      query.andWhere('chaves.ativo = :ativo', {
        ativo: params.ativo
      });
    }

    if (typeof params.createdBy === 'number') {
      query.andWhere('chaves.createdBy = :createdBy', {
        createdBy: params.createdBy
      });
    }

    if (typeof params.updatedBy === 'number') {
      query.andWhere('chaves.updatedBy = :updatedBy', {
        updatedBy: params.updatedBy
      });
    }

    return query.getMany();
  }

  async searchIdentificadorParcialChaves(
    text?: string
  ): Promise<ChavesEntity[]> {
    const query = this.repo
      .createQueryBuilder('chaves')
      .leftJoinAndSelect('chaves.users', 'users')
      .orderBy('chaves.id', 'ASC');

    if (text && text.trim() !== '') {
      query.andWhere(
        'chaves.identificador LIKE :text COLLATE utf8mb4_general_ci',
        { text: `%${text}%` }
      );
    }

    return query.getMany();
  }

  async findAllChavesByUsersId(usersId: number): Promise<ChavesEntity[]> {
    return this.repo.find({
      where: { id_users: usersId },
      relations: {
        users: true
      },
      order: { id: 'ASC' }
    });
  }

  async findChavesAllActived(ativo?: number): Promise<ChavesEntity[]> {
    const query = this.repo
      .createQueryBuilder('chaves')
      .leftJoinAndSelect('chaves.users', 'users')
      .orderBy('chaves.id', 'ASC');

    if (typeof ativo === 'number') {
      query.andWhere('chaves.ativo = :ativo', { ativo });
    }

    return query.getMany();
  }

  async listAllChavesDetails(): Promise<ChavesEntity[]> {
    return this.repo
      .createQueryBuilder('chaves')
      .leftJoinAndSelect('chaves.users', 'users')
      .leftJoinAndSelect('users.cadastros', 'cadastros')
      .leftJoinAndSelect('cadastros.empresas', 'empresas')
      .leftJoinAndSelect('cadastros.visitantes', 'visitantes')
      .leftJoinAndSelect('cadastros.consumidores', 'consumidores')
      .leftJoinAndSelect('cadastros.clientes', 'clientes')
      .leftJoinAndSelect('cadastros.fornecedores', 'fornecedores')
      .leftJoinAndSelect('cadastros.funcionarios', 'funcionarios')
      .leftJoinAndSelect('cadastros.cidades', 'cidades')
      .leftJoinAndSelect('cidades.estados', 'estados')
      .leftJoinAndSelect('cadastros.imagens', 'imagens')
      .orderBy('chaves.id', 'ASC')
      .getMany();
  }

  // ============================================================
  // * UTIL *
  // ============================================================
  private validateId(id: number): void {
    if (typeof id !== 'number' || isNaN(id) || id <= 0) {
      throw new Error('Invalid chavesId');
    }
  }
}

