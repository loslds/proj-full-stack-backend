// C:\repository\proj-full-stack-backend\src\services\table\midias.service.ts
import { AppDataSource } from '../../config/db';
import { midiasSeed } from './seed/midias.seed';

let countLogged = false;

export const midiasService = {
  tableName: 'midias',

  async ensureConnection(): Promise<void> {
    if (!AppDataSource.isInitialized) {
      await AppDataSource.initialize();
    }
  },

  async create(): Promise<void> {
    await this.ensureConnection();

    await AppDataSource.query(`
      CREATE TABLE IF NOT EXISTS midias (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,

        nome VARCHAR(40)
          NOT NULL
          COLLATE utf8mb4_general_ci,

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

        UNIQUE KEY uk_midias_nome (nome)
      )
    `);
  },

  async count(): Promise<number> {
    await this.ensureConnection();

    const result = await AppDataSource.query(`
      SELECT COUNT(*) AS total
      FROM midias
    `);

    const total = Number(result?.[0]?.total ?? 0);

    if (!countLogged) {
      console.log(`>>> [${this.tableName}Service] total de registros:`, total);
      countLogged = true;
    }

    return total;
  },

  async seed(): Promise<void> {
    await this.ensureConnection();

    for (const m of midiasSeed) {
      await AppDataSource.query(
        `
        INSERT INTO midias (id, nome, createdBy, updatedBy)
        VALUES (?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
          updatedAt = CURRENT_TIMESTAMP
        `,
        [m.id, m.nome, m.createdBy ?? 0, m.updatedBy ?? 0]
      );
    }
  },

  async update(): Promise<void> {
    // reservado
  }
};
