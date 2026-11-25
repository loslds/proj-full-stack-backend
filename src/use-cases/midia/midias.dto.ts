// C:\repository\proj-full-stack-backend\src\use-cases\midia\midias.dto.ts
import { DeepPartial } from 'typeorm';
import { z } from 'zod';
import { MidiasEntity } from './midias.entity';

// =========================
// CREATE
// =========================
export const midiasCreateSchema = z.object({
  nome: z
    .string()
    .trim()
    .min(3, 'Nome deve ter ao menos 3 caracteres')
    .max(40, 'Nome deve ter no máximo 40 caracteres'),

  createdBy: z.number().int().nonnegative().optional(),

  updatedBy: z.number().int().nonnegative().optional()
});

// =========================
// UPDATE
// =========================
export const midiasUpdateSchema = midiasCreateSchema.partial();

// =========================
// TYPES
// =========================
export type MidiasCreate = z.infer<typeof midiasCreateSchema>;
export type MidiasUpdate = z.infer<typeof midiasUpdateSchema>;
export type MidiasDto = DeepPartial<MidiasEntity>;
