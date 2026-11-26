// C:\repository\proj-full-stack-backend\src\services\cadastro\unicidade.ts
//
// UNICIDADE POR EMPRESA (docs/dominio/cadastros.md, decisões 1 e 2). A empresa
// vem do cadastro. Documento repetido na mesma empresa BLOQUEIA; telefone e
// e-mail repetidos só AVISAM. Entre empresas diferentes pode repetir.

import { EntityManager } from 'typeorm';
import { HttpException } from '../../exceptions/HttpException';
import { soDigitos } from '../../helpers/telefone';

/** Nome de quem é o cadastro (primeiro papel; sem papel, a própria empresa). */
const NOME_DO_CADASTRO = `COALESCE(
  (SELECT p.nome FROM clientes p WHERE p.id = c.id_clientes AND p.id > 0),
  (SELECT p.nome FROM fornecedores p WHERE p.id = c.id_fornecedores AND p.id > 0),
  (SELECT p.nome FROM funcionarios p WHERE p.id = c.id_funcionarios AND p.id > 0),
  (SELECT p.nome FROM consumidores p WHERE p.id = c.id_consumidores AND p.id > 0),
  (SELECT p.nome FROM visitantes p WHERE p.id = c.id_visitantes AND p.id > 0),
  (SELECT p.nome FROM empresas p WHERE p.id = c.id_empresas)
)`;

const SEM_MASCARA = (col: string) =>
  `REPLACE(REPLACE(REPLACE(${col}, '.', ''), '-', ''), '/', '')`;

export async function empresaDoCadastro(
  manager: EntityManager,
  id_cadastros: number
): Promise<number> {
  const [cad] = await manager.query(
    `SELECT id_empresas FROM cadastros WHERE id = ?`,
    [id_cadastros]
  );
  if (!cad || Number(cad.id_empresas) <= 0) {
    throw new HttpException(400, 'Cadastro inexistente ou sem empresa.');
  }
  return Number(cad.id_empresas);
}

const CAMPOS_DOC = [
  ['cpf', 'CPF'],
  ['cnpj', 'CNPJ'],
  ['inscr_estadual', 'Inscrição estadual'],
  ['inscr_municipal', 'Inscrição municipal']
] as const;

/** 409 se algum documento já está em uso na empresa, dizendo de quem é. */
export async function assertDocumentosLivres(
  manager: EntityManager,
  id_empresas: number,
  docs: Partial<Record<(typeof CAMPOS_DOC)[number][0], string | null>>,
  idAtual = 0
): Promise<void> {
  for (const [campo, rotulo] of CAMPOS_DOC) {
    const valor = docs[campo];
    if (!valor) continue;

    // cpf e cnpj comparam só os dígitos
    const porDigitos = campo === 'cpf' || campo === 'cnpj';
    const [dono] = await manager.query(
      `SELECT c.id, ${NOME_DO_CADASTRO} AS nome
         FROM docs d JOIN cadastros c ON c.id = d.id_cadastros
        WHERE c.id_empresas = ? AND d.id <> ?
          AND ${porDigitos ? SEM_MASCARA(`d.${campo}`) : `d.${campo}`} = ?
        LIMIT 1`,
      [id_empresas, idAtual, porDigitos ? soDigitos(valor) : valor]
    );
    if (dono) {
      throw new HttpException(
        409,
        `${rotulo} já cadastrado nesta empresa (cadastro ${dono.id}: ${dono.nome}).`
      );
    }
  }
}

/** Avisos (não bloqueiam) para e-mail ou telefone já usados na empresa. */
export async function avisosDeContato(
  manager: EntityManager,
  tabela: 'emails' | 'fones',
  id_cadastros: number,
  valores: Array<string | null | undefined>,
  idAtual: number
): Promise<string[]> {
  const colunas =
    tabela === 'emails' ? ['email'] : ['fone_fixo', 'fone_celular', 'fone_contacto'];
  const rotulo = tabela === 'emails' ? 'E-mail' : 'Telefone';
  const id_empresas = await empresaDoCadastro(manager, id_cadastros);
  const avisos: string[] = [];

  for (const valor of new Set(valores)) {
    if (!valor) continue;

    const donos: { id: number; nome: string }[] = await manager.query(
      `SELECT DISTINCT c.id, ${NOME_DO_CADASTRO} AS nome
         FROM ${tabela} t JOIN cadastros c ON c.id = t.id_cadastros
        WHERE c.id_empresas = ? AND t.id <> ?
          AND (${colunas.map((col) => `t.${col} = ?`).join(' OR ')})
        ORDER BY c.id LIMIT 5`,
      [id_empresas, idAtual, ...colunas.map(() => valor)]
    );
    for (const dono of donos) {
      avisos.push(`${rotulo} ${valor} já usado no cadastro ${dono.id}: ${dono.nome}.`);
    }
  }

  return avisos;
}
