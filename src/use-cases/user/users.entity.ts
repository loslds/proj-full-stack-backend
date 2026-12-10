

// C:\repository\proj-full-stack-backend\src\use-cases\user\users.entity.ts

import {
  Column,
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
  Index
} from 'typeorm';

import { CadastrosEntity } from '../cadastro/cadastros.entity';

@Entity('users')
@Index('idx_users_id_cadastros', ['id_cadastros'])
export class UsersEntity {
  @PrimaryGeneratedColumn({
    type: 'int',
    unsigned: true
  })
  id: number;

  // ==========================================================
  // RELAÇÃO COM CADASTROS
  // ==========================================================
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

  // ==========================================================
  // CONTROLE DE USUÁRIO
  // ==========================================================
  
  @Column({
    type: 'tinyint',
    width: 1,
    nullable: false,
    default: 0
  })
  is_actived: number;

  // ==========================================================
  // BLOQUEIO DE ACESSO (is_actived = bloqueio; arquivado = deleção)
  // Ver docs/dominio/cadastros.md. O relógio é do servidor, gravado aqui.
  // ==========================================================

  // erros de senha seguidos; 5 bloqueiam; volta a 0 no login com sucesso
  @Column({ type: 'tinyint', unsigned: true, nullable: false, default: 0 })
  tentativas_falhas: number;

  // bloqueios seguidos por tentativas: 1º = 15 min, 2º = 1 h, 3º = até o resgate
  @Column({ type: 'tinyint', unsigned: true, nullable: false, default: 0 })
  nivel_bloqueio: number;

  // tentativas | ferias | administrador | inatividade ('' = sem bloqueio)
  @Column({ type: 'varchar', length: 20, nullable: false, default: '' })
  tipo_bloqueio: string;

  // início do bloqueio (férias); vazio = já vale
  @Column({ type: 'datetime', nullable: true, default: null })
  bloqueado_de: Date | null;

  // fim do bloqueio; vazio com is_actived = 0 = até o resgate
  @Column({ type: 'datetime', nullable: true, default: null })
  bloqueado_ate: Date | null;

  // detalhe livre ("férias da Maria", "5 tentativas falhas")
  @Column({ type: 'varchar', length: 60, nullable: false, default: '' })
  motivo_bloqueio: string;

  // último login com sucesso (base do bloqueio por inatividade)
  @Column({ type: 'datetime', nullable: true, default: null })
  ultimo_login: Date | null;

  // 1 = arquivado (histórico em `arquivados`); listagens normais o escondem
  @Column({
    type: 'tinyint',
    width: 1,
    nullable: false,
    default: 0
  })
  arquivado: number;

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

