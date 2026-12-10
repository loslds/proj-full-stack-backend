// C:\repository\proj-full-stack-backend\src\use-cases\slide\slides.dto.ts
import { DeepPartial } from 'typeorm';
import { z } from 'zod';
import { SlidesEntity } from './slides.entity';

/** Duração máxima de cada slide, em segundos (regra do dono, 2026-11-24). */
export const SLIDE_DURACAO_MAX_S = 15;

/** Ids 1 a 99 são dos slides padrão (instalação). */
export const SLIDE_ID_MAX_PADRAO = 99;

/** Tamanho máximo dos arquivos. */
export const SLIDE_VIDEO_MAX_BYTES = 20 * 1024 * 1024;
export const SLIDE_IMAGEM_MAX_BYTES = 5 * 1024 * 1024;

// ==========================================================
// CREATE
// `videos`, `imagens`, as URLs e o conteúdo não entram aqui:
// são definidos pelo sistema na carga dos arquivos.
// ==========================================================
export const slidesCreateSchema = z.object({
  id_empresas: z.number().int().positive('informe a empresa'),

  // 0 ou ausente = slide sem cliente
  id_clientes: z.number().int().nonnegative().optional(),

  // 0 ou ausente = slide sem consumidor
  id_consumidores: z.number().int().nonnegative().optional(),

  nome: z
    .string()
    .trim()
    .min(1, 'informe o nome')
    .max(80, 'nome deve ter no máximo 80 caracteres'),

  descricao: z
    .string()
    .trim()
    .max(300, 'descricao deve ter no máximo 300 caracteres')
    .optional(),

  duracao_s: z
    .number()
    .int()
    .min(1, 'duracao_s deve ser de 1 a 15 segundos')
    .max(SLIDE_DURACAO_MAX_S, 'duracao_s deve ser de 1 a 15 segundos')
    .optional(),

  // 1 = ativo, 0 = desativado
  ativo: z.number().int().min(0).max(1).optional(),

  createdBy: z.number().int().nonnegative().optional(),

  updatedBy: z.number().int().nonnegative().optional()
});

// ==========================================================
// UPDATE
// ==========================================================
export const slidesUpdateSchema = slidesCreateSchema
  .partial()
  .extend({
    id_empresas: z.number().int().nonnegative().optional(),

    id: z
      .number()
      .int()
      .positive('ID inválido para update')
      .optional()
  });

// ==========================================================
// TYPES
// ==========================================================
export type SlidesCreate = z.infer<typeof slidesCreateSchema>;
export type SlidesUpdate = z.infer<typeof slidesUpdateSchema>;
export type SlidesDto = DeepPartial<SlidesEntity>;
