// C:\repository\proj-full-stack-backend\src\use-cases\slide\slides.entity.ts
//
// SLIDES: itens do carrossel da Home (imagem ou vídeo). Tabela própria,
// separada de `imagens` (que guarda os ícones e SVGs do sistema).
// Ver docs/carrossel-home.md.
import {
  Column,
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
  Index
} from 'typeorm';

import { EmpresasEntity } from '../empresa/empresas.entity';
import { MidiasEntity } from '../midia/midias.entity';

@Entity('slides')
@Index('idx_slides_id_empresas', ['id_empresas'])
@Index('idx_slides_id_midias', ['id_midias'])
@Index('idx_slides_ativo', ['ativo'])
export class SlidesEntity {
  @PrimaryGeneratedColumn({
    type: 'int',
    unsigned: true
  })
  id: number;

  // Empresa dona do slide (obrigatória).
  @Column({
    type: 'int',
    unsigned: true,
    nullable: false,
    default: 0
  })
  id_empresas: number;

  @ManyToOne(() => EmpresasEntity, {
    nullable: false,
    onDelete: 'RESTRICT',
    onUpdate: 'CASCADE'
  })
  @JoinColumn({ name: 'id_empresas', foreignKeyConstraintName: 'fk_slides_empresas' })
  empresas: EmpresasEntity;

  // Formato: 1 = Vídeo, 2 = Imagem, 3 = Vídeo e Imagem (tabela midias).
  @Column({
    type: 'int',
    unsigned: true,
    nullable: false,
    default: 0
  })
  id_midias: number;

  @ManyToOne(() => MidiasEntity, {
    nullable: false,
    onDelete: 'RESTRICT',
    onUpdate: 'CASCADE'
  })
  @JoinColumn({ name: 'id_midias', foreignKeyConstraintName: 'fk_slides_midias' })
  midias: MidiasEntity;

  // Nome para identificar o slide no Config.
  @Column({
    type: 'varchar',
    length: 80,
    nullable: false,
    default: '',
    collation: 'utf8mb4_general_ci'
  })
  nome: string;

  // Vídeo vertical e o endereço servido.
  @Column({
    type: 'varchar',
    length: 255,
    nullable: false,
    default: '',
    collation: 'utf8mb4_general_ci'
  })
  arquivo_video: string;

  @Column({
    type: 'varchar',
    length: 255,
    nullable: false,
    default: '',
    collation: 'utf8mb4_general_ci'
  })
  url_video: string;

  // Imagem e o endereço servido.
  @Column({
    type: 'varchar',
    length: 255,
    nullable: false,
    default: '',
    collation: 'utf8mb4_general_ci'
  })
  arquivo_imagem: string;

  @Column({
    type: 'varchar',
    length: 255,
    nullable: false,
    default: '',
    collation: 'utf8mb4_general_ci'
  })
  url_imagem: string;

  // Descrição do objeto, mostrada ao lado.
  @Column({
    type: 'varchar',
    length: 300,
    nullable: false,
    default: '',
    collation: 'utf8mb4_general_ci'
  })
  descricao: string;

  // Tempo de exibição em segundos: no máximo 15 (regra do dono, 2026-11-24).
  @Column({
    type: 'tinyint',
    unsigned: true,
    nullable: false,
    default: 15
  })
  duracao_s: number;

  // 1 = aparece no carrossel; 0 = desativado (sem apagar).
  @Column({
    type: 'tinyint',
    width: 1,
    nullable: false,
    default: 1
  })
  ativo: number;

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
