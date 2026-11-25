// C:\repository\proj-full-stack-backend\src\services\table\seed\linhaZero.ts
//
// Linhas `id = 0` ("não definido") das tabelas-pai.
// Regra (docs/dominio/cadastros.md): `id = 0` significa "sem vínculo". Para o
// `cadastros` poder gravar `id_consumidores = 0` (e os demais papéis) sem
// quebrar a chave estrangeira, cada tabela-pai precisa dessa linha.
//
// O MySQL troca um `id` 0 explícito pelo próximo AUTO_INCREMENT, a menos que o
// modo NO_AUTO_VALUE_ON_ZERO esteja ligado NA MESMA conexão. Por isso tudo roda
// numa transação (uma conexão só). Idempotente: INSERT IGNORE.
// A ordem respeita as chaves estrangeiras (pai antes do filho).

import { AppDataSource } from '../../../config/db';

const AUDITORIA = 'createdBy, updatedBy';
const NAO_DEFINIDO = 'Não definido';

// consumidores, clientes e fornecedores nascem arquivados (arquivado = 1) para a
// linha 0 não aparecer nas listagens e nos grids.

/** [tabela, colunas, valores] na ordem das dependências. */
const LINHAS_ZERO: ReadonlyArray<readonly [string, string, string]> = [
  ['pessoas', 'id, nome, sigla', `0, '${NAO_DEFINIDO}', 'ND'`],
  ['midias', 'id, nome', `0, '${NAO_DEFINIDO}'`],
  ['estados', 'id, nome, prefixo', `0, '${NAO_DEFINIDO}', 'ND'`],
  ['cidades', 'id, nome, id_estados', `0, '${NAO_DEFINIDO}', 0`],
  ['imagens', 'id, nome, tipo, svg', `0, '${NAO_DEFINIDO}', 'nd', ''`],
  ['empresas', 'id, id_pessoas, nome, fantasy', `0, 0, '${NAO_DEFINIDO}', '${NAO_DEFINIDO}'`],
  ['visitantes', 'id, id_empresas, id_pessoas, nome, fantasy', `0, 0, 0, '${NAO_DEFINIDO}', '${NAO_DEFINIDO}'`],
  ['consumidores', 'id, id_empresas, id_pessoas, nome, fantasy, arquivado', `0, 0, 0, '${NAO_DEFINIDO}', '${NAO_DEFINIDO}', 1`],
  ['clientes', 'id, id_empresas, id_pessoas, nome, fantasy, arquivado', `0, 0, 0, '${NAO_DEFINIDO}', '${NAO_DEFINIDO}', 1`],
  ['fornecedores', 'id, id_empresas, id_pessoas, nome, fantasy, arquivado', `0, 0, 0, '${NAO_DEFINIDO}', '${NAO_DEFINIDO}', 1`],
  ['funcionarios', 'id, id_empresas, id_pessoas, nome, fantasy', `0, 0, 0, '${NAO_DEFINIDO}', '${NAO_DEFINIDO}'`]
];

export async function garantirLinhasZero(): Promise<string[]> {
  const criadas: string[] = [];

  await AppDataSource.transaction(async (manager) => {
    // Guarda o modo atual: a conexão volta ao pool e não pode ficar alterada.
    const [{ modo }] = await manager.query(`SELECT @@SESSION.sql_mode AS modo`);
    await manager.query(
      `SET SESSION sql_mode = CONCAT_WS(',', NULLIF(?, ''), 'NO_AUTO_VALUE_ON_ZERO')`,
      [modo]
    );
    try {
    for (const [tabela, colunas, valores] of LINHAS_ZERO) {
      const existe = await manager.query(
        `SELECT 1 FROM information_schema.tables
          WHERE table_schema = DATABASE() AND table_name = ?`,
        [tabela]
      );
      if (!existe.length) continue;

      const r = await manager.query(
        `INSERT IGNORE INTO ${tabela} (${colunas}, ${AUDITORIA}) VALUES (${valores}, 0, 0)`
      );
      if (r.affectedRows > 0) criadas.push(tabela);
    }
    } finally {
      await manager.query(`SET SESSION sql_mode = ?`, [modo]);
    }
  });

  return criadas;
}
