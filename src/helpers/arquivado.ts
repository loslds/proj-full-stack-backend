// C:\repository\proj-full-stack-backend\src\helpers\arquivado.ts
//
// ARQUIVADOS: as tabelas consumidores, clientes, fornecedores e users têm o
// campo `arquivado` (0 = normal, 1 = arquivado). As listagens normais
// escondem os arquivados; só o Config os lista (ver docs/dominio/cadastros.md,
// itens 3 e 7).

import { MoreThan, type FindOptionsWhere } from 'typeorm';

/**
 * Acrescenta `arquivado = 0` ao filtro de um `find` do TypeORM.
 * Aceita filtro único, lista de filtros (OR) ou nenhum.
 */
export function somenteAtivos<T>(
  where?: FindOptionsWhere<T> | FindOptionsWhere<T>[]
): FindOptionsWhere<T> | FindOptionsWhere<T>[] {
  if (Array.isArray(where)) {
    return where.map(
      (w) => ({ ...w, arquivado: 0 }) as unknown as FindOptionsWhere<T>
    );
  }
  return { ...(where ?? {}), arquivado: 0 } as unknown as FindOptionsWhere<T>;
}

/**
 * Lê `?arquivado=1` da query: 1 lista os arquivados (uso do Config);
 * qualquer outro valor lista os normais (padrão).
 */
export function lerArquivadoDaQuery(valor: unknown): 0 | 1 {
  return String(valor) === '1' ? 1 : 0;
}

/**
 * LINHA ZERO: toda tabela-pai tem a linha `id = 0` ("Não definido", ver
 * services/table/seed/linhaZero.ts). Ela só existe para as chaves
 * estrangeiras e nunca deve aparecer em listagens ou selects.
 * Acrescenta `id > 0` ao filtro de um `find` do TypeORM.
 */
export function semLinhaZero<T>(
  where?: FindOptionsWhere<T> | FindOptionsWhere<T>[]
): FindOptionsWhere<T> | FindOptionsWhere<T>[] {
  const maiorQueZero = MoreThan(0);
  if (Array.isArray(where)) {
    return where.map(
      (w) => ({ ...w, id: maiorQueZero }) as unknown as FindOptionsWhere<T>
    );
  }
  return { ...(where ?? {}), id: maiorQueZero } as unknown as FindOptionsWhere<T>;
}
