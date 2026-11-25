// C:\repository\proj-full-stack-backend\src\use-cases\midia\midias.repository.ts
import { DataSource, Repository } from 'typeorm';

import { MidiasEntity } from './midias.entity';
import type { MidiasCreate, MidiasUpdate } from './midias.dto';
import { HttpException } from '../../exceptions/HttpException';
import { assertSemDependentes } from '../../services/dependentes/dependentes.service';
import { semLinhaZero } from '../../helpers/arquivado';

export class MidiasRepository {
  private repo: Repository<MidiasEntity>;

  constructor(private readonly dataSource: DataSource) {
    this.repo = this.dataSource.getRepository(MidiasEntity);
  }

  // ============================================================
  // * CRUD *
  // ============================================================
  async findMidiasAll(): Promise<MidiasEntity[]> {
    return this.repo.find({
      where: semLinhaZero<MidiasEntity>(),
      order: { id: 'ASC' }
    });
  }

  async createMidias(midias: MidiasCreate): Promise<MidiasEntity> {
    const nome = midias.nome.trim();
    await this.assertNomeLivre(nome);

    const data = this.repo.create({
      nome,
      createdBy: midias.createdBy ?? 0,
      updatedBy: midias.updatedBy ?? 0
    });

    return this.repo.save(data);
  }

  async findOneMidiasById(midiasId: number): Promise<MidiasEntity> {
    const midias = await this.repo.findOne({ where: { id: midiasId } });

    if (!midias) {
      throw new HttpException(404, `Mídia com ID ${midiasId} não encontrada`);
    }

    return midias;
  }

  async updateMidiasId(
    midiasId: number,
    midias: MidiasUpdate
  ): Promise<MidiasEntity> {
    const current = await this.findOneMidiasById(midiasId);
    const nome = midias.nome?.trim() ?? current.nome;

    await this.assertNomeLivre(nome, midiasId);

    return this.repo.save({
      ...current,
      nome,
      updatedBy: midias.updatedBy ?? current.updatedBy
    });
  }

  async deleteMidiasId(midiasId: number): Promise<void> {
    await assertSemDependentes('midias', midiasId);
    await this.findOneMidiasById(midiasId);
    await this.repo.delete(midiasId);
  }

  // ============================================================
  // * CONSULTAS PERSONALIZADAS *
  // ============================================================
  async searchMidiasNome(text?: string): Promise<MidiasEntity[]> {
    const query = this.repo
      .createQueryBuilder('midias')
      .where('midias.id > 0')
      .orderBy('midias.id', 'ASC');

    if (text) {
      query.andWhere('midias.nome LIKE :text COLLATE utf8mb4_general_ci', {
        text: `%${text}%`
      });
    }

    return query.getMany();
  }

  // ============================================================
  // * UTIL *
  // ============================================================
  private async assertNomeLivre(
    nome: string,
    excludeId?: number
  ): Promise<void> {
    const found = await this.repo.findOne({ where: { nome } });

    if (found && found.id !== excludeId) {
      throw new HttpException(409, `Já existe a mídia "${found.nome}"`);
    }
  }
}
