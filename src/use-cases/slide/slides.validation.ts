// C:\repository\proj-full-stack-backend\src\use-cases\slide\slides.validation.ts

import { zodBodyValidation } from '../../helpers/zod-validation';
import { slidesCreateSchema, slidesUpdateSchema } from './slides.dto';

export const slidescreateValidation = zodBodyValidation(slidesCreateSchema);
export const slidesupdateValidation = zodBodyValidation(slidesUpdateSchema);
