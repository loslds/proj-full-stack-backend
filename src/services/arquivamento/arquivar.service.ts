// C:\repository\proj-full-stack-backend\src\services\arquivamento\arquivar.service.ts
//
// ARQUIVAR um registro (consumidores, clientes, fornecedores ou users).
// Regras (docs/dominio/cadastros.md, itens 3, 5 e 7):
//   - o registro NÃO é apagado: recebe `arquivado = 1` e mantém o id;
//   - o rastro vai para `arquivados` (origem e destino), na MESMA transação;
//   - destino: `tab_destino` + `id_destino` (transferência para outro papel);
//     sem destino (id_destino = 0 e tab_destino vazio) é uma exclusão;
//   - só se arquiva depois de checar que o destino existe;
//   - com `cadastros` ligado à origem: o ponteiro da origem vai a 0 e o do
//     destino recebe o novo id (mesma transação). `users` não tem ponteiro.
// Só o backend grava `arquivados`: quem executou (`id_users`, `nomeusers`)
// virá do token quando a autenticação existir; até lá ficam 0 e vazio.

import { AppDataSource } from '../../config/db';
import { HttpException } from '../../exceptions/HttpException';

/** Tabelas que podem ser arquivadas (lista fechada: o nome entra no SQL). */
export const TABELAS_ARQUIVAVEIS = [
  'consumidores',
  'clientes',
  'fornecedores',
  'users'
] as const;

export type TabelaArquivavel = (typeof TABELAS_ARQUIVAVEIS)[number];

/** Tabelas que podem ser DESTINO de uma transferência (outro papel). */
const TABELAS_DESTINO = ['clientes', 'fornecedores', 'funcionarios'] as const;

/**
 * Coluna de `cadastros` que aponta para cada papel. `users` não tem: é o
 * `users.id_cadastros` que aponta para o cadastro.
 */
const COLUNA_NO_CADASTRO: Record<string, string> = {
  consumidores: 'id_consumidores',
  clientes: 'id_clientes',
  fornecedores: 'id_fornecedores',
  funcionarios: 'id_funcionarios'
};

export interface ArquivarParams {
  tabela: TabelaArquivavel;
  id: number;
  /** Vazio = exclusão (arquivado sem destino). */
  tab_destino?: string;
  /** 0 = exclusão (arquivado sem destino). */
  id_destino?: number;
  /** Justificativa curta (até 30 caracteres, tamanho de `arquivados.motivo`). */
  motivo?: string;
}

export async function arquivarRegistro(params: ArquivarParams) {
  const { tabela, id } = params;
  const tab_destino = (params.tab_destino ?? '').trim();
  const id_destino = params.id_destino ?? 0;
  const motivo = (params.motivo ?? '').trim();

  // Defesa extra: o nome da tabela entra no SQL, então só passa o que é da lista.
  if (!TABELAS_ARQUIVAVEIS.includes(tabela)) {
    throw new HttpException(400, `Tabela '${tabela}' não pode ser arquivada`);
  }

  // Destino é tudo ou nada: tabela e id juntos, ou nenhum dos dois (exclusão).
  const temDestino = tab_destino !== '' || id_destino !== 0;
  if (temDestino) {
    if (!(TABELAS_DESTINO as readonly string[]).includes(tab_destino)) {
      throw new HttpException(
        400,
        `tab_destino inválida. Use: ${TABELAS_DESTINO.join(', ')}`
      );
    }
    if (!Number.isInteger(id_destino) || id_destino <= 0) {
      throw new HttpException(400, 'id_destino deve ser maior que zero');
    }
    if (tab_destino === tabela && id_destino === id) {
      throw new HttpException(400, 'Origem e destino não podem ser o mesmo');
    }
  }

  await AppDataSource.transaction(async (manager) => {
    // Trava a linha de origem para ninguém arquivar duas vezes ao mesmo tempo.
    const origem = await manager.query(
      `SELECT id, arquivado, createdAt FROM ${tabela} WHERE id = ? FOR UPDATE`,
      [id]
    );

    if (!origem.length) {
      throw new HttpException(404, `Registro ${id} não existe em ${tabela}`);
    }
    if (Number(origem[0].arquivado) === 1) {
      throw new HttpException(409, `Registro ${id} de ${tabela} já está arquivado`);
    }

    // Checa o destino ANTES de arquivar (regra: só arquiva depois de checado).
    if (temDestino) {
      const destino = await manager.query(
        `SELECT id FROM ${tab_destino} WHERE id = ?`,
        [id_destino]
      );
      if (!destino.length) {
        throw new HttpException(
          404,
          `Destino ${id_destino} não existe em ${tab_destino}`
        );
      }
    }

    // Troca de papel: o cadastro deixa de apontar para a origem (vai a 0) e
    // passa a apontar para o destino. O `cadastros` nunca é apagado.
    const colOrigem = COLUNA_NO_CADASTRO[tabela];
    if (colOrigem) {
      const cad = await manager.query(
        `SELECT id, ${temDestino ? COLUNA_NO_CADASTRO[tab_destino] : colOrigem} AS atual
           FROM cadastros WHERE ${colOrigem} = ? FOR UPDATE`,
        [id]
      );
      if (cad.length) {
        if (temDestino) {
          const colDestino = COLUNA_NO_CADASTRO[tab_destino];
          if (Number(cad[0].atual) > 0) {
            throw new HttpException(
              409,
              `O cadastro ${cad[0].id} já tem ${colDestino} definido`
            );
          }
          await manager.query(
            `UPDATE cadastros SET ${colOrigem} = 0, ${colDestino} = ? WHERE id = ?`,
            [id_destino, cad[0].id]
          );
        } else {
          // exclusão: o cadastro fica, sem este papel
          await manager.query(
            `UPDATE cadastros SET ${colOrigem} = 0 WHERE id = ?`,
            [cad[0].id]
          );
        }
      }
    }

    await manager.query(`UPDATE ${tabela} SET arquivado = 1 WHERE id = ?`, [id]);

    await manager.query(
      `INSERT INTO arquivados
         (tab_origem, id_origem, dataorigem, id_destino, tab_destino, motivo, id_users, nomeusers)
       VALUES (?, ?, ?, ?, ?, ?, 0, '')`,
      [tabela, id, origem[0].createdAt ?? null, id_destino, tab_destino, motivo]
    );
  });

  return {
    tab_origem: tabela,
    id_origem: id,
    tab_destino,
    id_destino,
    exclusao: !temDestino
  };
}
