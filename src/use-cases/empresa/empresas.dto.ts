// C:\repository\proj-full-stack-backend\src\use-cases\empresa\empresas.dto.ts
import { DeepPartial } from 'typeorm';
import { z } from 'zod';
import { EmpresasEntity } from './empresas.entity';

// ==========================================================
// CREATE
// ==========================================================
export const empresasCreateSchema = z.object({
  nome: z
    .string()
    .trim()
    .min(3, 'Nome deve ter ao menos 3 caracteres')
    .max(60, 'Nome deve ter no máximo 60 caracteres'),

  fantasy: z
    .string()
    .trim()
    .min(2, 'Fantasy deve ter ao menos 2 caracteres')
    .max(60, 'Fantasy deve ter no máximo 60 caracteres'),
  
  formhlpemp: z.preprocess(
    (valor) => {
      if (typeof valor !== 'string') {
        return valor;
      }

      const texto = valor.trim();

      return texto === '' ? null : texto;
    },
    z.string().nullable().optional()
  ),

  id_pessoas: z
    .number()
    .int()
    .positive('id_pessoas deve ser maior que zero'),

  bloqueado: z.number().int().min(0).max(1).optional(),

  motivo_bloqueio: z
    .string()
    .trim()
    .max(60, 'Motivo deve ter no máximo 60 caracteres')
    .optional(),

  createdBy: z
    .number()
    .int()
    .nonnegative()
    .optional(),

  updatedBy: z
    .number()
    .int()
    .nonnegative()
    .optional()
});

// ==========================================================
// UPDATE
// ==========================================================
export const empresasUpdateSchema = empresasCreateSchema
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
export type EmpresasCreate = z.infer<typeof empresasCreateSchema>;
export type EmpresasUpdate = z.infer<typeof empresasUpdateSchema>;
export type EmpresasDto = DeepPartial<EmpresasEntity>;