
// C:\repository\proj-full-stack-backend\src\use-cases\modulo\modulos.entity.ts
import {
  Column,
  Entity,
  PrimaryGeneratedColumn,
  Unique
} from 'typeorm';

@Entity('modulos')
@Unique(['nome'])
export class ModulosEntity {

  @PrimaryGeneratedColumn({
    type: 'int',
    unsigned: true
  })
  id: number;

  /**
   * Nome do módulo do sistema:
   * visitante 
   * recepcao 
   * design 
   * producao 
   * acabamento 
   * expedicao 
   * adminisracao 
   * config
   */
  @Column({
    type: 'varchar',
    length: 30,
    nullable: false,
    collation: 'utf8mb4_general_ci'
  })
  nome: string;

  /**
   * Usuário que criou o registro
   */
  @Column({
    type: 'int',
    unsigned: true,
    nullable: false,
    default: 0
  })
  createdBy: number;

  /**
   * Data de criação
   */
  @Column({
    type: 'datetime',
    nullable: true,
    precision: null,
    default: () => 'CURRENT_TIMESTAMP'
  })
  createdAt: Date;

  /**
   * Usuário que atualizou
   */
  @Column({
    type: 'int',
    unsigned: true,
    nullable: true
  })
  updatedBy?: number;

  /**
   * Data da última atualização
   */
  @Column({
    type: 'datetime',
    nullable: true,
    precision: null,
    default: () => 'CURRENT_TIMESTAMP',
    onUpdate: 'CURRENT_TIMESTAMP'
  })
  updatedAt?: Date;
}

