// C:\repository\proj-full-stack-backend\src\use-cases\slide\slides.dto.ts
import { DeepPartial } from 'typeorm';
import { z } from 'zod';
import { SlidesEntity } from './slides.entity';

/** Duração máxima de cada slide, em segundos (regra do dono, 2026-11-24). */
export const SLIDE_DURACAO_MAX_S = 15;

// ==========================================================
// CREATE
// ==========================================================
export const slidesCreateSchema = z.object({
  id_empresas: z.number().int().positive('informe a empresa'),

  // 1 = Vídeo, 2 = Imagem, 3 = Vídeo e Imagem
  id_midias: z.number().int().min(1).max(3),

  nome: z
    .string()
    .trim()
    .max(80, 'nome deve ter no máximo 80 caracteres')
    .optional(),

  arquivo_video: z
    .string()
    .trim()
    .max(255, 'arquivo_video deve ter no máximo 255 caracteres')
    .optional(),

  url_video: z
    .string()
    .trim()
    .max(255, 'url_video deve ter no máximo 255 caracteres')
    .optional(),

  arquivo_imagem: z
    .string()
    .trim()
    .max(255, 'arquivo_imagem deve ter no máximo 255 caracteres')
    .optional(),

  url_imagem: z
    .string()
    .trim()
    .max(255, 'url_imagem deve ter no máximo 255 caracteres')
    .optional(),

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
