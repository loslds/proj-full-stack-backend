// C:\repository\proj-full-stack-backend\src\services\dependentes\dependentes.service.ts
//
// NADA que foi gravado é apagado se alguém depende dele (regra da dona).
// Antes de qualquer DELETE de registro, procura quem usa aquele `id`:
//   1) chaves estrangeiras reais (lidas do information_schema, por isso valem
//      para toda tabela nova sem precisar registrar nada);
//   2) vínculos sem FK, listados em VINCULOS_SEM_FK;
//   3) o rastro em `arquivados` (origem ou destino);
//   4) em `cadastros`, os papéis ainda ligados (id_consumidores etc. > 0).
// Se houver dependente: 409 dizendo quem. A linha `id = 0` ("não definido")
// nunca é apagada. Quem não quer perder o registro deve ARQUIVAR.

import { AppDataSource } from '../../config/db';
import { HttpException } from '../../exceptions/HttpException';

/** [tabela referenciada] -> [[tabela que usa, coluna]] sem FK no banco. */
const VINCULOS_SEM_FK: Record<string, ReadonlyArray<readonly [string, string]>> = {
  empresas: [['slides', 'id_empresas']]
};

const PAPEIS_DO_CADASTRO = [
  'id_visitantes',
  'id_consumidores',
  'id_clientes',
  'id_fornecedores',
  'id_funcionarios'
] as const;

export interface Dependente {
  tabela: string;
  coluna: string;
  total: number;
}

/** Lista quem depende do registro. Vazia = pode apagar. */
export async function listarDependentes(
  tabela: string,
  id: number
): Promise<Dependente[]> {
  const dependentes: Dependente[] = [];

  const fks: { TABLE_NAME: string; COLUMN_NAME: string }[] =
    await AppDataSource.query(
      `SELECT TABLE_NAME, COLUMN_NAME
         FROM information_schema.KEY_COLUMN_USAGE
        WHERE REFERENCED_TABLE_SCHEMA = DATABASE()
          AND REFERENCED_TABLE_NAME = ?
          AND REFERENCED_COLUMN_NAME = 'id'`,
      [tabela]
    );

  const usos: Array<readonly [string, string]> = [
    ...fks.map((f) => [f.TABLE_NAME, f.COLUMN_NAME] as const),
    ...(VINCULOS_SEM_FK[tabela] ?? [])
  ];

  for (const [t, col] of usos) {
    const [{ total }] = await AppDataSource.query(
      `SELECT COUNT(*) AS total FROM \`${t}\` WHERE \`${col}\` = ?`,
      [id]
    );
    if (Number(total) > 0) dependentes.push({ tabela: t, coluna: col, total: Number(total) });
  }

  // rastro do arquivamento (a própria tabela arquivados não é rastreada)
  if (tabela !== 'arquivados') {
    for (const [col, colTab] of [
      ['id_origem', 'tab_origem'],
      ['id_destino', 'tab_destino']
    ] as const) {
      const [{ total }] = await AppDataSource.query(
        `SELECT COUNT(*) AS total FROM arquivados WHERE ${colTab} = ? AND ${col} = ?`,
        [tabela, id]
      );
      if (Number(total) > 0) dependentes.push({ tabela: 'arquivados', coluna: col, total: Number(total) });
    }
  }

  // cadastros: papéis ainda ligados (> 0) contam como dependência
  if (tabela === 'cadastros') {
    const [cad] = await AppDataSource.query(
      `SELECT ${PAPEIS_DO_CADASTRO.join(', ')} FROM cadastros WHERE id = ?`,
      [id]
    );
    for (const col of PAPEIS_DO_CADASTRO) {
      if (cad && Number(cad[col]) > 0) dependentes.push({ tabela: 'cadastros', coluna: col, total: 1 });
    }
  }

  return dependentes;
}

/** Barra o DELETE (409) se houver dependentes; 400 para a linha 0. */
export async function assertSemDependentes(tabela: string, id: number): Promise<void> {
  if (!Number.isInteger(id) || id <= 0) {
    throw new HttpException(400, 'A linha id = 0 ("não definido") não pode ser apagada');
  }

  const dependentes = await listarDependentes(tabela, id);
  if (dependentes.length > 0) {
    const quem = dependentes
      .map((d) => `${d.tabela}.${d.coluna} (${d.total})`)
      .join(', ');
    throw new HttpException(
      409,
      `Não é possível apagar ${tabela} ${id}: há registros que dependem dele: ${quem}. Arquive em vez de apagar.`
    );
  }
}
