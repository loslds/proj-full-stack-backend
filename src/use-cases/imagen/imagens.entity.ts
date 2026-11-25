
// C:\repository\proj-full-stack-backend\src\use-cases\imagen\imagens.entity.ts
import {
  Column,
  Entity,
  PrimaryGeneratedColumn,
  Unique
} from 'typeorm';
@Entity('imagens')
@Unique(['nome'])
export class ImagensEntity {
  @PrimaryGeneratedColumn({
    type: 'int',
    unsigned: true
  })
  id: number;

  @Column({
    type: 'varchar',
    length: 180,
    nullable: false,
    collation: 'utf8mb4_general_ci'
  })
  nome: string;

  @Column({
    type: 'varchar',
    length: 30,
    nullable: false,
    collation: 'utf8mb4_general_ci'
  })
  tipo: string;

  @Column({
    type: 'varchar',
    length: 255,
    nullable: true,
    collation: 'utf8mb4_general_ci'
  })
  path_origem: string | null;

  @Column({
    type: 'varchar',
    length: 255,
    nullable: true,
    collation: 'utf8mb4_general_ci'
  })
  path_dest: string | null;

  @Column({
    type: 'varchar',
    length: 255,
    nullable: true,
    default: null,
    collation: 'utf8mb4_general_ci'
  })
  public_url: string | null;

  @Column({
    type: 'longtext',
    nullable: false,
    collation: 'utf8mb4_general_ci'
  })
  svg: string;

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