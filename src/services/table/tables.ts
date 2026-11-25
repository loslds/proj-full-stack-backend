

// C:\repository\proj-full-stack-backend\src\services\table\tables.ts
// /**
//  * Tabelas mínimas para o sistema iniciar
//  * (infraestrutura / base)
//  */
export const systemTables = [
  'systables',
  'pessoas',
  'empresas',
  'arquivados',
  'midias',
  'slides',
  'visitantes',
  'visitas',
  'consumidores',
  'clientes',
  'fornecedores',
  'funcionarios',
  'estados',
  'cidades',
  'cadastros',
  'emails',
  'docs',
  'fones',
  'imagens',
  'modulos',
  'cargos',
  'acoes',
  'perguntas',
  'users',
  'logins',
  'acessos',  
  'chaves',
  'pergsresps',
  'servicos',
  'grpservicos'
      
] as const;
//////////////////////////////////////
/**
 * Tabelas que exigem inserção de dados padrão
 * após a criação
 */
//////////////////////////////////////
export const tablesWithDefaults = [
  'systables',
  'pessoas',
  'midias',
  'estados',
  'cidades',
  //**'imagens', ( seed especifico, não generico) */
  'modulos',
  'cargos',
  'acoes',
  'perguntas',
  'servicos',
  'grpservicos'

] as const;
//////////////////////////////////////
/**
 * Tabelas que futuramente exigirão
 * sincronização / atualização de registros
 */
//////////////////////////////////////
export const tablesWithUpdates = [] as const;

export const SYSTEM_TABLES_TOTAL = systemTables.length;

export type SystemTableName = (typeof systemTables)[number];

