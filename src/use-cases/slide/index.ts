// C:\repository\proj-full-stack-backend\src\use-cases\slide\index.ts

import { SlidesRepository } from './slides.repository';

export { SlidesController } from './slides.controller';
export { SlidesEntity } from './slides.entity';
export { SlidesRepository } from './slides.repository';
export { slidesRoutes } from './slides.route';

export * from './slides.dto';
export * from './slides.validation';

export const slidesConfig = {
  tableName: 'slides',
  repoClass: SlidesRepository,
  findAll: 'findSlidesAll'
};
