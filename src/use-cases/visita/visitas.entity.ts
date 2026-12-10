
 
// C:\repository\proj-full-stack-backend\src\use-cases\visita\visitas.entity.ts
// C:\repository\proj-full-stack-backend\src\use-cases\visita\visitas.entity.ts
import {
  Column,
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
  Index
} from 'typeorm';

import { VisitantesEntity } from '../visitante/visitantes.entity';

@Entity('visitas')
@Index('idx_visitas_id_visitantes', ['id_visitantes'])
@Index('idx_visitas_saidaAt', ['saidaAt'])
export class VisitasEntity {
  @PrimaryGeneratedColumn({
    type: 'int',
    unsigned: true
  })
  id: number;

  @Column({
    type: 'int',
    unsigned: true,
    nullable: false,
    default: 0
  })
  id_visitantes: number;

  @ManyToOne(() => VisitantesEntity, {
    nullable: false,
    onDelete: 'RESTRICT',
    onUpdate: 'CASCADE'
  })
  @JoinColumn({ name: 'id_visitantes' })
  visitantes: VisitantesEntity;

  @Column({
    type: 'int',
    unsigned: true,
    nullable: false,
    default: 0
  })
  tempo_visita: number;

  @Column({
    type: 'datetime',
    nullable: true,
    default: null
  })
  saidaAt: Date | null;

  @Column({
    type: 'int',
    unsigned: true,
    nullable: false,
    default: 0
  })
  createdBy: number;

  @Column({
    type: 'datetime',
    nullable: true,
    precision: null,
    default: () => 'CURRENT_TIMESTAMP'
  })
  createdAt: Date;

  @Column({
    type: 'int',
    unsigned: true,
    nullable: true
  })
  updatedBy?: number;

  @Column({
    type: 'datetime',
    nullable: true,
    precision: null,
    default: () => 'CURRENT_TIMESTAMP',
    onUpdate: 'CURRENT_TIMESTAMP'
  })
  updatedAt?: Date;
}