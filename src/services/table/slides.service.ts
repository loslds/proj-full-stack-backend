// C:\repository\proj-full-stack-backend\src\services\table\slides.service.ts

import { AppDataSource } from '../../config/db';

let createLogged = false;
let countLogged = false;

export const slidesService = {
  tableName: 'slides',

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

    if (!createLogged) {
      createLogged = true;
    }

    await AppDataSource.query('SELECT DATABASE() AS db');

    // id_empresas sem FK de propósito (por enquanto): as tabelas-pai ainda
    // não têm a linha id = 0, e o default é 0.
    await AppDataSource.query(`
      CREATE TABLE IF NOT EXISTS ${this.tableName} (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,

        id_empresas INT UNSIGNED NOT NULL DEFAULT 0,

        tipo VARCHAR(10)
          NOT NULL
          DEFAULT 'imagem'
          COLLATE utf8mb4_general_ci,

        nome VARCHAR(80)
          NOT NULL
          DEFAULT ''
          COLLATE utf8mb4_general_ci,

        arquivo VARCHAR(255)
          NOT NULL
          DEFAULT ''
          COLLATE utf8mb4_general_ci,

        public_url VARCHAR(255)
          NOT NULL
          DEFAULT ''
          COLLATE utf8mb4_general_ci,

        arquivo_apoio VARCHAR(255)
          NOT NULL
          DEFAULT ''
          COLLATE utf8mb4_general_ci,

        public_url_apoio VARCHAR(255)
          NOT NULL
          DEFAULT ''
          COLLATE utf8mb4_general_ci,

        descricao VARCHAR(300)
          NOT NULL
          DEFAULT ''
          COLLATE utf8mb4_general_ci,

        duracao_s TINYINT UNSIGNED NOT NULL DEFAULT 15,

        ativo TINYINT(1) NOT NULL DEFAULT 1,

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

        INDEX idx_slides_id_empresas (id_empresas),
        INDEX idx_slides_ativo (ativo)
      )
    `);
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
