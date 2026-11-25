// C:\repository\proj-full-stack-backend\src\use-cases\midia\midias.validation.ts
import { zodBodyValidation } from '../../helpers/zod-validation';
import { midiasCreateSchema, midiasUpdateSchema } from './midias.dto';

export const midiascreateValidation = zodBodyValidation(midiasCreateSchema);
export const midiasupdateValidation = zodBodyValidation(midiasUpdateSchema);
