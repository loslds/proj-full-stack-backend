// C:\repository\proj-full-stack-backend\src\use-cases\slide\slides.entity.ts
//
// SLIDES: itens do carrossel da Home (imagem ou vídeo). Tabela própria,
// separada de `imagens` (que guarda os ícones e SVGs do sistema).
// Ver docs/carrossel-home.md.
import {
  Column,
  Entity,
  PrimaryGeneratedColumn,
  Index
} from 'typeorm';

@Entity('slides')
@Index('idx_slides_id_empresas', ['id_empresas'])
@Index('idx_slides_ativo', ['ativo'])
export class SlidesEntity {
  @PrimaryGeneratedColumn({
    type: 'int',
    unsigned: true
  })
  id: number;

  // Sem FK de propósito (por enquanto): as tabelas-pai ainda não têm a linha
  // id = 0 ("não definido"); com FK e default 0 o insert falharia.
  // Revisar quando as linhas id = 0 existirem.
  @Column({
    type: 'int',
    unsigned: true,
    nullable: false,
    default: 0
  })
  id_empresas: number;

  // 'imagem' ou 'video'
  @Column({
    type: 'varchar',
    length: 10,
    nullable: false,
    default: 'imagem',
    collation: 'utf8mb4_general_ci'
  })
  tipo: string;

  // Nome para identificar o slide no Config.
  @Column({
    type: 'varchar',
    length: 80,
    nullable: false,
    default: '',
    collation: 'utf8mb4_general_ci'
  })
  nome: string;

  // Arquivo principal (a imagem, ou o vídeo vertical) e o endereço servido.
  @Column({
    type: 'varchar',
    length: 255,
    nullable: false,
    default: '',
    collation: 'utf8mb4_general_ci'
  })
  arquivo: string;

  @Column({
    type: 'varchar',
    length: 255,
    nullable: false,
    default: '',
    collation: 'utf8mb4_general_ci'
  })
  public_url: string;

  // Imagem que fica AO LADO do vídeo vertical (opcional).
  @Column({
    type: 'varchar',
    length: 255,
    nullable: false,
    default: '',
    collation: 'utf8mb4_general_ci'
  })
  arquivo_apoio: string;

  @Column({
    type: 'varchar',
    length: 255,
    nullable: false,
    default: '',
    collation: 'utf8mb4_general_ci'
  })
  public_url_apoio: string;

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
    default: () => 'CURRENT_TIMESTAMP'
  })
  createdAt: Date;

  @Column({
    type: 'int',
    unsigned: true,
    nullable: true,
    default: 0
  })
  updatedBy: number;

  @Column({
    type: 'datetime',
    nullable: true,
    default: () => 'CURRENT_TIMESTAMP',
    onUpdate: 'CURRENT_TIMESTAMP'
  })
  updatedAt: Date;
}
