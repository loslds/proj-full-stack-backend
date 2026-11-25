
// C:\repository\proj-full-stack-backend\src\use-cases\chave\chaves.entity.ts

import {
  Column,
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
  Index
} from 'typeorm';

import { UsersEntity } from '../user/users.entity';
import { EmpresasEntity } from '../empresa/empresas.entity';

@Entity('chaves')
@Index('idx_chaves_identificador', ['identificador'])
@Index('idx_chaves_id_users', ['id_users'])
@Index('idx_chaves_id_empresas', ['id_empresas'])
@Index('uk_chaves_empresa_identificador', ['id_empresas', 'identificador'], { unique: true })
@Index('idx_chaves_identificador_id_users', [
  'identificador',
  'id_users'
])
export class ChavesEntity {
  @PrimaryGeneratedColumn({
    type: 'int',
    unsigned: true
  })
  id: number;

  // ==========================================================
  // RELAÇÃO COM USERS
  // ==========================================================
  @Column({
    type: 'int',
    unsigned: true,
    nullable: false,
    default: 0
  })
  id_users: number;

  @ManyToOne(() => UsersEntity, {
    nullable: false,
    onDelete: 'RESTRICT',
    onUpdate: 'CASCADE'
  })
  @JoinColumn({ name: 'id_users' })
  users: UsersEntity;

  // ==========================================================
  // EMPRESA DE TRABALHO (o login escolhe a empresa, depois digita o
  // identificador e a senha/PIN). Identificador único por empresa.
  // ==========================================================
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
  @JoinColumn({ name: 'id_empresas' })
  empresas: EmpresasEntity;

  // ==========================================================
  // DADOS DE AUTENTICAÇÃO
  // ==========================================================
  @Column({
    type: 'varchar',
    length: 60,
    nullable: false,
    collation: 'utf8mb4_general_ci'
  })
  identificador: string;

  @Column({
    type: 'varchar',
    length: 255,
    nullable: false
  })
  psw_hash: string;

  // vazio = a pessoa não cadastrou PIN (login só por senha)
  @Column({
    type: 'varchar',
    length: 255,
    nullable: false,
    default: ''
  })
  pin_hash: string;

  // ==========================================================
  // CONTROLE
  // ==========================================================
  @Column({
    type: 'tinyint',
    width: 1,
    nullable: false,
    default: 1
  })
  ativo: number;

  // ==========================================================
  // AUDITORIA
  // ==========================================================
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
