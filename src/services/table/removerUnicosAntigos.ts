// C:\repository\proj-full-stack-backend\src\services\table\removerUnicosAntigos.ts
//
// Documento, e-mail e telefone passaram a ser únicos POR EMPRESA
// (services/cadastro/unicidade.ts). Bancos antigos ainda têm os índices únicos
// do banco todo. Eles saem aqui, ANTES do AppDataSource.initialize(): o
// `synchronize` do TypeORM quebra se tiver de removê-los sozinho.
// Idempotente: sem índice antigo (ou sem a tabela), não faz nada.

import mysql from 'mysql2/promise';
import { dbConfig } from '../../config/db';

const ANTIGOS: Record<string, string[]> = {
  docs: ['cpf', 'cnpj', 'inscr_estadual', 'inscr_municipal'],
  emails: ['email'],
  fones: ['fone_fixo', 'fone_celular']
};

export async function removerUnicosAntigos(): Promise<string[]> {
  const conexao = await mysql.createConnection({
    host: dbConfig.host,
    port: dbConfig.port,
    user: dbConfig.username,
    password: dbConfig.password,
    database: dbConfig.database
  });
  const removidos: string[] = [];

  try {
    for (const [tabela, colunas] of Object.entries(ANTIGOS)) {
      // índices únicos de UMA só coluna, entre as colunas listadas
      const [indices] = await conexao.query(
        `SELECT INDEX_NAME AS indice
           FROM information_schema.STATISTICS
          WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?
            AND NON_UNIQUE = 0 AND INDEX_NAME <> 'PRIMARY'
          GROUP BY INDEX_NAME
         HAVING COUNT(*) = 1 AND MAX(COLUMN_NAME) IN (?)`,
        [tabela, colunas]
      );

      for (const { indice } of indices as { indice: string }[]) {
        await conexao.query(`ALTER TABLE \`${tabela}\` DROP INDEX \`${indice}\``);
        removidos.push(`${tabela}.${indice}`);
      }
    }
  } finally {
    await conexao.end();
  }

  return removidos;
}
