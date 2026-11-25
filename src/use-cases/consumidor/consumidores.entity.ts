
// C:\repository\proj-full-stack-backend\src\use-cases\consumidor\consumidores.entity.ts
// C:\repository\proj-full-stack-backend\src\use-cases\consumidor\consumidores.entity.ts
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
import { EmpresasEntity } from '../empresa/empresas.entity';

@Entity('consumidores')
@Unique(['nome', 'fantasy', 'id_pessoas', 'id_empresas'])
@Index('idx_consumidores_nome', ['nome'])
@Index('idx_consumidores_fantasy', ['fantasy'])
@Index('idx_consumidores_id_pessoas', ['id_pessoas'])
@Index('idx_consumidores_id_empresas', ['id_empresas'])
export class ConsumidoresEntity {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id: number;

  @Column({ type: 'int', unsigned: true, nullable: false, default: 0 })
  id_empresas: number;

  @ManyToOne(() => EmpresasEntity, {
    nullable: false,
    onDelete: 'RESTRICT',
    onUpdate: 'CASCADE'
  })
  @JoinColumn({ name: 'id_empresas' })
  empresas: EmpresasEntity;

  @Column({ type: 'int', unsigned: true, nullable: false, default: 0 })
  id_pessoas: number;

  @ManyToOne(() => PessoasEntity, {
    nullable: false,
    onDelete: 'RESTRICT',
    onUpdate: 'CASCADE'
  })
  @JoinColumn({ name: 'id_pessoas' })
  pessoas: PessoasEntity;

  @Column({ type: 'varchar', length: 60, collation: 'utf8mb4_general_ci' })
  nome: string;

  @Column({ type: 'varchar', length: 60, collation: 'utf8mb4_general_ci' })
  fantasy: string;

  // 1 = arquivado (histórico em `arquivados`); listagens normais o escondem
  @Column({ type: 'tinyint', width: 1, nullable: false, default: 0 })
  arquivado: number;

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