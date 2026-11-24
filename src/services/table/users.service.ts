
//C:\repository\proj-full-stack-backend\src\services\table\users.services.ts

import { AppDataSource } from '../../config/db';

let createLogged = false;
let countLogged = false;

export const usersService = {
  tableName: 'users',

  // ============================================================
  // * CONNECTION *
  // ============================================================
  async ensureConnection(): Promise<void> {
    if (!AppDataSource.isInitialized) {
      await AppDataSource.initialize();
    }
  },

  // ============================================================
  // * CREATE TABLE *
  // ============================================================
  async create(): Promise<void> {
    await this.ensureConnection();
    
    if (!createLogged) {// console.log(`>>> [${this.tableName}Service] Iniciado`);
      createLogged = true;
    }
    await AppDataSource.query('SELECT DATABASE() AS db');

    await AppDataSource.query(`
      CREATE TABLE IF NOT EXISTS ${this.tableName} (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,

        id_cadastros INT UNSIGNED
          NOT NULL
          DEFAULT 0,

        is_actived TINYINT(1)
          NOT NULL
          DEFAULT 0,

        tentativas_falhas TINYINT UNSIGNED NOT NULL DEFAULT 0,
        nivel_bloqueio TINYINT UNSIGNED NOT NULL DEFAULT 0,
        tipo_bloqueio VARCHAR(20) NOT NULL DEFAULT '',
        bloqueado_de DATETIME NULL DEFAULT NULL,
        bloqueado_ate DATETIME NULL DEFAULT NULL,
        motivo_bloqueio VARCHAR(60) NOT NULL DEFAULT '',
        ultimo_login DATETIME NULL DEFAULT NULL,

        arquivado TINYINT(1)
          NOT NULL
          DEFAULT 0,

        createdBy INT UNSIGNED
          NOT NULL
          DEFAULT 0,

        createdAt DATETIME
          DEFAULT CURRENT_TIMESTAMP,

        updatedBy INT UNSIGNED
          NOT NULL
          DEFAULT 0,

        updatedAt DATETIME
          DEFAULT CURRENT_TIMESTAMP
          ON UPDATE CURRENT_TIMESTAMP,

        UNIQUE KEY uk_users_id_cadastros (
          id_cadastros
        ),

        
        INDEX idx_users_is_actived (
          is_actived
        ),

        CONSTRAINT fk_users_cadastros
          FOREIGN KEY (id_cadastros)
          REFERENCES cadastros(id)
          ON DELETE RESTRICT
          ON UPDATE CASCADE
      )
    `);

//console.log(`>>> [${this.tableName}Service] create() concluído`);
  },

  // ============================================================
  // * COUNT *
  // ============================================================
  async count(): Promise<number> {
    await this.ensureConnection();

    const result = await AppDataSource.query(`
      SELECT COUNT(*) AS total
      FROM ${this.tableName}
    `);

    const total = Number(result?.[0]?.total ?? 0);

    if (!countLogged) {
      console.log(`>>> [${this.tableName}Service] total de registros:`, total);
      countLogged = true;
    }

    return total;
  },

  // ============================================================
  // * UPDATE TABLE *
  // ============================================================
  async update(): Promise<void> {
    // reservado para futuras alterações de estrutura
  }
};
