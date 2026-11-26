

// C:\repository\proj-full-stack-backend\src\use-cases\fone\fones.entity.ts
import {
  Column,
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';

import { CadastrosEntity } from '../cadastro/cadastros.entity';

@Entity('fones')
// repetido na empresa só avisa: services/cadastro/unicidade.ts
@Index('idx_fones_id_cadastros', ['id_cadastros'])
@Index('idx_fones_fone_fixo', ['fone_fixo'])
@Index('idx_fones_fone_celular', ['fone_celular'])
@Index('idx_fones_fone_contacto', ['fone_contacto'])
export class FonesEntity {
  @PrimaryGeneratedColumn({
    type: 'int',
    unsigned: true
  })
  id: number;

  // ============================================================
  // RELAÇÃO COM CADASTROS
  // ============================================================
  @Column({
    type: 'int',
    unsigned: true,
    nullable: false,
    default: 0
  })
  id_cadastros: number;

  @ManyToOne(() => CadastrosEntity, {
    nullable: false,
    onDelete: 'RESTRICT',
    onUpdate: 'CASCADE'
  })
  @JoinColumn({ name: 'id_cadastros' })
  cadastros: CadastrosEntity;

  // ============================================================
  // CAMPOS
  // ============================================================
  @Column({
    type: 'varchar',
    length: 15,
    nullable: true,
    collation: 'utf8mb4_general_ci'
  })
  fone_fixo: string | null;

  @Column({
    type: 'varchar',
    length: 15,
    nullable: true,
    collation: 'utf8mb4_general_ci'
  })
  fone_celular: string | null;

  @Column({
    type: 'varchar',
    length: 15,
    nullable: true,
    collation: 'utf8mb4_general_ci'
  })
  fone_contacto: string | null;

  // 1 = o número de fone_celular tem WhatsApp
  @Column({
    type: 'tinyint',
    width: 1,
    nullable: false,
    default: 0
  })
  tem_whatsapp: number;

  // ============================================================
  // AUDITORIA
  // ============================================================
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
