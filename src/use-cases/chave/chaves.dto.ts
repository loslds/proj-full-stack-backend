
/// C:\repository\proj-full-stack-backend\src\use-cases\chave\chaves.dto.ts

import { DeepPartial } from 'typeorm';
import { z } from 'zod';
import { ChavesEntity } from './chaves.entity';

// ==========================================================
// CREATE
// ==========================================================
export const chavesCreateSchema = z.object({
  id_users: z.number().int().nonnegative().optional(),
  id_empresas: z.number().int().positive('Escolha a empresa'),

  identificador: z.string().trim().min(3, 'O identificador precisa de ao menos 3 caracteres').max(60),
  psw_hash: z.string().trim().min(2).max(255),
  // PIN opcional: letras, números e símbolos (mínimo 4)
  pin_hash: z.string().trim().min(4).max(255).optional(),

  ativo: z.number().int().min(0).max(1).optional(),

  createdBy: z.number().int().nonnegative().optional(),
  updatedBy: z.number().int().nonnegative().optional()
});

// ==========================================================
// UPDATE
// ==========================================================
export const chavesUpdateSchema = chavesCreateSchema.partial().extend({
  id: z.number().int().positive().optional()
});

// ==========================================================
// TYPES
// ==========================================================
export type ChavesCreate = z.infer<typeof chavesCreateSchema>;
export type ChavesUpdate = z.infer<typeof chavesUpdateSchema>;
export type ChavesDto = DeepPartial<ChavesEntity>;