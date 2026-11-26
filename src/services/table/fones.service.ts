
// C:\repository\proj-full-stack-backend\src\services\table\fones.service.ts

import { AppDataSource } from '../../config/db';

let createLogged = false;
let countLogged = false;

export const fonesService = {
  tableName: 'fones',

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

        fone_fixo VARCHAR(15)
          DEFAULT NULL
          COLLATE utf8mb4_general_ci,

        fone_celular VARCHAR(15)
          DEFAULT NULL
          COLLATE utf8mb4_general_ci,

        fone_contacto VARCHAR(15)
          DEFAULT NULL
          COLLATE utf8mb4_general_ci,

        tem_whatsapp TINYINT(1) NOT NULL DEFAULT 0,

        createdBy INT UNSIGNED NOT NULL DEFAULT 0,

        createdAt DATETIME NULL DEFAULT CURRENT_TIMESTAMP,

        updatedBy INT UNSIGNED NULL,

        updatedAt DATETIME NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

        UNIQUE KEY uk_fones_fone_fixo (fone_fixo),
        UNIQUE KEY uk_fones_fone_celular (fone_celular),

        INDEX idx_fones_id_cadastros (id_cadastros),
        INDEX idx_fones_fone_fixo (fone_fixo),
        INDEX idx_fones_fone_celular (fone_celular),
        INDEX idx_fones_fone_contacto (fone_contacto),

        CONSTRAINT fk_fones_cadastros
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

