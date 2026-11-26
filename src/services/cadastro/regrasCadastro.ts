// C:\repository\proj-full-stack-backend\src\services\cadastro\regrasCadastro.ts
//
// REGRAS de papéis do `cadastros` (docs/dominio/cadastros.md):
//   - `id_empresas` é a empresa DONA do cadastro: obrigatório, não é papel e
//     não muda;
//   - nenhum papel = cadastro da própria empresa (um só por empresa);
//   - Cliente, Fornecedor e Funcionário combinam livremente;
//   - Consumidor e Visitante ficam sozinhos (papel arquivado não conta);
//   - um cadastro com papel não passa a ser Consumidor (nunca volta);
//   - o registro do papel é da mesma empresa e pertence a um só cadastro.

import { EntityManager } from 'typeorm';
import { HttpException } from '../../exceptions/HttpException';

/** [coluna em cadastros, tabela do papel, nome do papel, tem `arquivado`] */
export const PAPEIS = [
  ['id_visitantes', 'visitantes', 'visitante', false],
  ['id_consumidores', 'consumidores', 'consumidor', true],
  ['id_clientes', 'clientes', 'cliente', true],
  ['id_fornecedores', 'fornecedores', 'fornecedor', true],
  ['id_funcionarios', 'funcionarios', 'funcionario', false]
] as const;

export type ColunaPapel = (typeof PAPEIS)[number][0];

export type ValoresCadastro = { id_empresas: number } & Record<ColunaPapel, number>;

const PAPEIS_SOZINHOS: readonly ColunaPapel[] = ['id_visitantes', 'id_consumidores'];

/** Trava a empresa até o fim da transação (uma gravação por vez nela). */
export async function travarEmpresa(manager: EntityManager, id_empresas: number): Promise<void> {
  const [empresa] = await manager.query(
    `SELECT id FROM empresas WHERE id = ? FOR UPDATE`,
    [id_empresas]
  );
  if (!empresa || id_empresas <= 0) {
    throw new HttpException(400, 'Informe a empresa do cadastro (id_empresas).');
  }
}

/** Valida o estado FINAL do cadastro. Chamar depois de `travarEmpresa`. */
export async function validarCadastro(
  manager: EntityManager,
  novo: ValoresCadastro,
  atual?: ValoresCadastro & { id: number }
): Promise<void> {
  const idAtual = atual?.id ?? 0;

  if (atual && atual.id_empresas > 0 && atual.id_empresas !== novo.id_empresas) {
    throw new HttpException(409, 'O cadastro não muda de empresa.');
  }

  const ativos: ColunaPapel[] = [];

  for (const [coluna, tabela, papel, temArquivado] of PAPEIS) {
    const id = novo[coluna];
    if (id <= 0) continue;

    const [registro] = await manager.query(
      `SELECT id_empresas, ${temArquivado ? 'arquivado' : '0 AS arquivado'}
         FROM ${tabela} WHERE id = ?`,
      [id]
    );
    if (!registro) {
      throw new HttpException(400, `Registro ${id} não existe em ${tabela}.`);
    }
    if (Number(registro.id_empresas) !== novo.id_empresas) {
      throw new HttpException(409, `O ${papel} ${id} é de outra empresa.`);
    }

    const [outro] = await manager.query(
      `SELECT id FROM cadastros WHERE ${coluna} = ? AND id <> ? LIMIT 1`,
      [id, idAtual]
    );
    if (outro) {
      throw new HttpException(409, `O ${papel} ${id} já está no cadastro ${outro.id}.`);
    }

    if (Number(registro.arquivado) === 0) ativos.push(coluna);
  }

  if (ativos.length > 1 && ativos.some((c) => PAPEIS_SOZINHOS.includes(c))) {
    throw new HttpException(
      409,
      'Consumidor e Visitante não se combinam com outros papéis.'
    );
  }

  if (
    atual &&
    atual.id_consumidores === 0 &&
    novo.id_consumidores > 0 &&
    PAPEIS.some(([coluna]) => atual[coluna] > 0)
  ) {
    throw new HttpException(409, 'Um cadastro com papel não volta a ser Consumidor.');
  }

  // sem nenhum papel (nem arquivado) = o cadastro da própria empresa
  if (PAPEIS.every(([coluna]) => novo[coluna] === 0)) {
    const semPapel = PAPEIS.map(([coluna]) => `${coluna} = 0`).join(' AND ');
    const [outro] = await manager.query(
      `SELECT id FROM cadastros WHERE id_empresas = ? AND ${semPapel} AND id <> ? LIMIT 1`,
      [novo.id_empresas, idAtual]
    );
    if (outro) {
      throw new HttpException(
        409,
        `A empresa já tem o seu cadastro (${outro.id}). Informe um papel.`
      );
    }
  }
}
