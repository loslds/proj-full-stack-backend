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

    await AppDataSource.query(`
      CREATE TABLE IF NOT EXISTS ${this.tableName} (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,

        id_empresas INT UNSIGNED NOT NULL DEFAULT 0,

        id_midias INT UNSIGNED NOT NULL DEFAULT 0,

        nome VARCHAR(80)
          NOT NULL
          DEFAULT ''
          COLLATE utf8mb4_general_ci,

        arquivo_video VARCHAR(255)
          NOT NULL
          DEFAULT ''
          COLLATE utf8mb4_general_ci,

        url_video VARCHAR(255)
          NOT NULL
          DEFAULT ''
          COLLATE utf8mb4_general_ci,

        arquivo_imagem VARCHAR(255)
          NOT NULL
          DEFAULT ''
          COLLATE utf8mb4_general_ci,

        url_imagem VARCHAR(255)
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
        INDEX idx_slides_id_midias (id_midias),
        INDEX idx_slides_ativo (ativo),

        CONSTRAINT fk_slides_empresas
          FOREIGN KEY (id_empresas)
          REFERENCES empresas(id)
          ON DELETE RESTRICT
          ON UPDATE CASCADE,

        CONSTRAINT fk_slides_midias
          FOREIGN KEY (id_midias)
          REFERENCES midias(id)
          ON DELETE RESTRICT
          ON UPDATE CASCADE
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
