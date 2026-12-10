

// C:\repository\proj-full-stack-backend\src\use-cases\empresa\empresas.entity.ts
import {
  Column,
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
  Index,
  Unique
} from 'typeorm';

import { PessoasEntity } from '../pessoa/pessoas.entity';

@Entity('empresas')
@Unique(['nome', 'fantasy', 'id_pessoas'])
@Index('idx_empresas_nome', ['nome'])
@Index('idx_empresas_fantasy', ['fantasy'])
@Index('idx_empresas_id_pessoas', ['id_pessoas'])
export class EmpresasEntity {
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
  id_pessoas: number;

  @ManyToOne(() => PessoasEntity, {
    nullable: false,
    onDelete: 'RESTRICT'
  })
  @JoinColumn({ name: 'id_pessoas' })
  pessoas: PessoasEntity;

  @Column({
    type: 'varchar',
    length: 60,
    nullable: false,
    collation: 'utf8mb4_general_ci'
  })
  nome: string;

  @Column({
    type: 'varchar',
    length: 60,
    nullable: false,
    collation: 'utf8mb4_general_ci'
  })
  fantasy: string;

  @Column({
    type: 'mediumtext',
    nullable: true,
  })
  formhlpemp: string | null;

  // 1 = empresa bloqueada: ninguém dela opera (o bloqueio fica só aqui)
  @Column({
    type: 'tinyint',
    width: 1,
    nullable: false,
    default: 0
  })
  bloqueado: number;

  @Column({
    type: 'varchar',
    length: 60,
    nullable: false,
    default: '',
    collation: 'utf8mb4_general_ci'
  })
  motivo_bloqueio: string;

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

