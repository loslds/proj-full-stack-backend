// C:\repository\proj-full-stack-backend\src\use-cases\midia\midias.controller.ts
import { NextFunction, Request, Response } from 'express';
import { MidiasRepository } from './midias.repository';
import { MidiasCreate, MidiasUpdate } from './midias.dto';
import { HttpException } from '../../exceptions/HttpException';

export class MidiasController {
  constructor(private readonly midiasRepository: MidiasRepository) {}

  // ============================================================
  // * CRUD *
  // ============================================================

  /** POST → Criar nova mídia */
  async createNewMidias(
    req: Request<{}, {}, MidiasCreate>,
    res: Response,
    next: NextFunction
  ) {
    try {
      const midias = await this.midiasRepository.createMidias(req.body);

      return res.status(201).send({ success: true, midias });
    } catch (error) {
      next(error);
    }
  }

  /** PATCH → Atualizar pelo ID */
  async updateIdMidias(
    req: Request<{ midiasId: string }, {}, MidiasUpdate>,
    res: Response,
    next: NextFunction
  ) {
    try {
      const midias = await this.midiasRepository.updateMidiasId(
        this.lerId(req.params.midiasId),
        req.body
      );

      return res.status(200).send({ success: true, midias });
    } catch (error) {
      next(error);
    }
  }

  /** DELETE → Remover pelo ID (recusa se houver dependentes) */
  async removeIdMidias(
    req: Request<{ midiasId: string }>,
    res: Response,
    next: NextFunction
  ) {
    try {
      await this.midiasRepository.deleteMidiasId(
        this.lerId(req.params.midiasId)
      );

      return res.status(200).send({ success: true });
    } catch (error) {
      next(error);
    }
  }

  /** GET → Buscar pelo ID */
  async getOneMidiasId(
    req: Request<{ midiasId: string }>,
    res: Response,
    next: NextFunction
  ) {
    try {
      const midias = await this.midiasRepository.findOneMidiasById(
        this.lerId(req.params.midiasId)
      );

      return res.status(200).send({ success: true, midias });
    } catch (error) {
      next(error);
    }
  }

  /** GET → Lista todas */
  async findAllMidias(req: Request, res: Response, next: NextFunction) {
    try {
      const midias = await this.midiasRepository.findMidiasAll();

      return res.status(200).send({ success: true, midias });
    } catch (error) {
      next(error);
    }
  }

  // ============================================================
  // * CONSULTAS PERSONALIZADAS *
  // ============================================================

  /** GET → Busca por nome aproximado (?text=) */
  async searchMidiasNome(req: Request, res: Response, next: NextFunction) {
    try {
      const text =
        req.query.text !== undefined ? String(req.query.text) : undefined;
      const midias = await this.midiasRepository.searchMidiasNome(text);

      return res.status(200).send({ success: true, midias });
    } catch (error) {
      next(error);
    }
  }

  // ============================================================
  // * UTIL *
  // ============================================================
  private lerId(valor: string): number {
    const id = Number(valor);

    if (!Number.isInteger(id) || id <= 0) {
      throw new HttpException(400, 'ID inválido');
    }

    return id;
  }
}
