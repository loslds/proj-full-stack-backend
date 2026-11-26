
// C:\repository\proj-full-stack-backend\src\use-cases\cadastro\cadastros.dto.ts

import { DeepPartial } from 'typeorm';
import { z } from 'zod';
import { CadastrosEntity } from './cadastros.entity';

// ==========================================================
// BASE
// ==========================================================
const cadastrosBaseSchema = z.object({
  // empresa dona do cadastro (não é papel)
  id_empresas: z.number().int().positive('Informe a empresa (id_empresas)'),
  id_visitantes: z.number().int().nonnegative().optional(),
  id_consumidores: z.number().int().nonnegative().optional(),
  id_clientes: z.number().int().nonnegative().optional(),
  id_fornecedores: z.number().int().nonnegative().optional(),
  id_funcionarios: z.number().int().nonnegative().optional(),

  id_cidades: z.number().int().nonnegative().optional(),
  id_imagens: z.number().int().nonnegative().optional(),

  endereco: z
    .string()
    .trim()
    .max(200, 'Endereço deve ter no máximo 200 caracteres')
    .optional()
    .nullable(),

  complemento: z
    .string()
    .trim()
    .max(200, 'Complemento deve ter no máximo 200 caracteres')
    .optional()
    .nullable(),

  bairro: z
    .string()
    .trim()
    .max(100, 'Bairro deve ter no máximo 100 caracteres')
    .optional()
    .nullable(),

  cep: z
    .string()
    .trim()
    .max(8, 'CEP deve ter no máximo 8 caracteres')
    .optional()
    .nullable(),

  has_email: z.number().int().min(0).max(1).optional(),
  has_doc: z.number().int().min(0).max(1).optional(),
  has_fone: z.number().int().min(0).max(1).optional(),

  createdBy: z.number().int().nonnegative().optional(),
  updatedBy: z.number().int().nonnegative().optional()
});

// ==========================================================
// CREATE
// ==========================================================
// As regras de papéis ficam em services/cadastro/regrasCadastro.ts
export const cadastrosCreateSchema = cadastrosBaseSchema;

// ==========================================================
// UPDATE
// ==========================================================
export const cadastrosUpdateSchema = cadastrosBaseSchema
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
export type CadastrosCreate = z.infer<typeof cadastrosCreateSchema>;
export type CadastrosUpdate = z.infer<typeof cadastrosUpdateSchema>;
export type CadastrosDto = DeepPartial<CadastrosEntity>;
