// C:\repository\proj-full-stack-backend\src\use-cases\arquivado\arquivados.validation.ts

import { zodBodyValidation } from '../../helpers/zod-validation';
import {
  arquivadosCreateSchema,
  arquivadosUpdateSchema,
  arquivarSchema
} from './arquivados.dto';

export const arquivarValidation = zodBodyValidation(arquivarSchema);

export const arquivadoscreateValidation = zodBodyValidation(arquivadosCreateSchema);
export const arquivadosupdateValidation = zodBodyValidation(arquivadosUpdateSchema);
