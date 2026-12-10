


// C:\repository\proj-full-stack-backend\src\use-cases\cidade\cidades.entity.ts
import {
  Column,
  Entity,
  PrimaryGeneratedColumn,
  Unique,
  ManyToOne,
  JoinColumn
} from 'typeorm';

import { EstadosEntity } from '../estado/estados.entity';

@Entity('cidades')
@Unique(['nome', 'id_estados'])
export class CidadesEntity {
  @PrimaryGeneratedColumn({
    type: 'int',
    unsigned: true
  })
  id: number;

  /**
   * FK para estados.id
   */
  @Column({
    type: 'int',
    unsigned: true,
    nullable: false
  })
  id_estados: number;

  @ManyToOne(() => EstadosEntity, { nullable: false })
  @JoinColumn({
    name: 'id_estados'
  })
  estados: EstadosEntity;

  /**
   * Nome da cidade
   */
  @Column({
    type: 'varchar',
    length: 120,
    nullable: false,
    collation: 'utf8mb4_general_ci'
  })
  nome: string;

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

