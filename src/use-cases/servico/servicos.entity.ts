

// C:\repository\proj-full-stack-backend\src\use-cases\servico\servicos.entity.ts
import {
  Column,
  Entity,
  PrimaryGeneratedColumn,
  Index,
  Unique
} from 'typeorm';

@Entity('servicos')
// Nomes iguais aos do banco (uk_/idx_) para o synchronize não recriar índices
@Unique('uk_servicos_nome', ['nome'])
@Index('idx_servicos_nome', ['nome'])
export class ServicosEntity {
  @PrimaryGeneratedColumn({
    type: 'int',
    unsigned: true
  })
  id: number;

  @Column({
    type: 'varchar',
    length: 100,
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

