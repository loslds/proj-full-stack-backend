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
import { ClientesEntity } from '../cliente/clientes.entity';
import { ConsumidoresEntity } from '../consumidor/consumidores.entity';

@Entity('slides')
@Index('idx_slides_id_empresas', ['id_empresas'])
@Index('idx_slides_id_clientes', ['id_clientes'])
@Index('idx_slides_id_consumidores', ['id_consumidores'])
@Index('idx_slides_ativo', ['ativo'])
export class SlidesEntity {
  @PrimaryGeneratedColumn({
    type: 'int',
    unsigned: true
  })
  id: number;

  // Empresa dona do slide. 0 = padrão do sistema (instalação).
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

  // Cliente (da mesma empresa) de quem é o slide. 0 = nenhum cliente.
  @Column({
    type: 'int',
    unsigned: true,
    nullable: false,
    default: 0
  })
  id_clientes: number;

  @ManyToOne(() => ClientesEntity, {
    nullable: false,
    onDelete: 'RESTRICT',
    onUpdate: 'CASCADE'
  })
  @JoinColumn({ name: 'id_clientes', foreignKeyConstraintName: 'fk_slides_clientes' })
  clientes: ClientesEntity;

  // Consumidor de quem é o slide. 0 = nenhum. Nunca junto com id_clientes:
  // quando o consumidor vira cliente, o slide passa para id_clientes.
  @Column({
    type: 'int',
    unsigned: true,
    nullable: false,
    default: 0
  })
  id_consumidores: number;

  @ManyToOne(() => ConsumidoresEntity, {
    nullable: false,
    onDelete: 'RESTRICT',
    onUpdate: 'CASCADE'
  })
  @JoinColumn({ name: 'id_consumidores', foreignKeyConstraintName: 'fk_slides_consumidores' })
  consumidores: ConsumidoresEntity;

  // Nome como foi digitado; é o que aparece na tela.
  @Column({
    type: 'varchar',
    length: 80,
    nullable: false,
    default: '',
    collation: 'utf8mb4_general_ci'
  })
  nome: string;

  // Nome do arquivo de vídeo, sem extensão ('' = não há vídeo).
  @Column({
    type: 'varchar',
    length: 100,
    nullable: false,
    default: '',
    collation: 'utf8mb4_general_ci'
  })
  videos: string;

  @Column({
    type: 'varchar',
    length: 255,
    nullable: false,
    default: '',
    collation: 'utf8mb4_general_ci'
  })
  url_video: string;

  // Conteúdo do vídeo: o banco é a fonte para repor os arquivos nas pastas.
  @Column({ type: 'longblob', nullable: true, select: false })
  conteudo_video?: Buffer;

  // Nome do arquivo de imagem, sem extensão ('' = não há imagem).
  @Column({
    type: 'varchar',
    length: 100,
    nullable: false,
    default: '',
    collation: 'utf8mb4_general_ci'
  })
  imagens: string;

  @Column({
    type: 'varchar',
    length: 255,
    nullable: false,
    default: '',
    collation: 'utf8mb4_general_ci'
  })
  url_imagem: string;

  @Column({ type: 'longblob', nullable: true, select: false })
  conteudo_imagem?: Buffer;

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
