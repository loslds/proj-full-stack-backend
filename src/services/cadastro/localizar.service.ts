// C:\repository\proj-full-stack-backend\src\services\cadastro\localizar.service.ts
//
// LOCALIZAR um cadastro existente ANTES de criar, importar ou trocar de papel.
// Regra (dona): ao abrir uma O.S., ou ao passar consumidor -> cliente, primeiro
// se pesquisa por telefone, nome ou documento (cpf/cnpj) para saber se a pessoa
// já existe e em que papel (consumidor, cliente, fornecedor, funcionário,
// visitante, usuário). O usuário vê quem é e decide se é a mesma pessoa.
// Os critérios são somados (OU): qualquer um que bata traz o cadastro, e a
// resposta diz por quais critérios ele foi encontrado.
// A pesquisa é filtrada pela EMPRESA e informa a SITUAÇÃO (ativo, bloqueado ou
// arquivado) com a mensagem: empresa bloqueada, acesso bloqueado, papel
// arquivado ou cadastro ativo.

import { AppDataSource } from '../../config/db';
import { HttpException } from '../../exceptions/HttpException';
import { foneParaPesquisa, soDigitos } from '../../helpers/telefone';

export interface LocalizarParams {
  id_empresas?: number;
  fone?: string;
  nome?: string;
  doc?: string;
}

const SEM_MASCARA = (col: string) =>
  `REPLACE(REPLACE(REPLACE(${col}, '.', ''), '-', ''), '/', '')`;

export type Situacao = 'ativo' | 'bloqueado' | 'arquivado';

const ROTULO: Record<string, string> = {
  consumidor: 'Consumidor',
  cliente: 'Cliente',
  fornecedor: 'Fornecedor'
};

export async function localizarCadastros(params: LocalizarParams) {
  const id_empresas = Number(params.id_empresas);
  const fone = foneParaPesquisa(params.fone ?? '');
  const doc = soDigitos(params.doc ?? '');
  const nome = (params.nome ?? '').trim();

  if (!Number.isInteger(id_empresas) || id_empresas <= 0) {
    throw new HttpException(400, 'Informe a empresa (id_empresas)');
  }
  const [empresa] = await AppDataSource.query(
    `SELECT nome, bloqueado FROM empresas WHERE id = ?`,
    [id_empresas]
  );
  if (!empresa) {
    throw new HttpException(404, 'Empresa não encontrada');
  }
  const empresaBloqueada = Number(empresa.bloqueado) === 1;

  if (!fone && !doc && nome.length < 3) {
    throw new HttpException(
      400,
      'Informe telefone, documento (cpf/cnpj) ou nome (mínimo 3 letras)'
    );
  }

  const criterios: string[] = [];
  const args: unknown[] = [];

  if (fone) {
    criterios.push(`EXISTS (SELECT 1 FROM fones f WHERE f.id_cadastros = c.id
      AND (f.fone_fixo = ? OR f.fone_celular = ? OR f.fone_contacto = ?))`);
    args.push(fone, fone, fone);
  }
  if (doc) {
    criterios.push(`EXISTS (SELECT 1 FROM docs d WHERE d.id_cadastros = c.id
      AND (${SEM_MASCARA('d.cpf')} = ? OR ${SEM_MASCARA('d.cnpj')} = ?))`);
    args.push(doc, doc);
  }
  if (nome.length >= 3) {
    const like = `%${nome}%`;
    const papeis = [
      ['consumidores', 'id_consumidores'],
      ['clientes', 'id_clientes'],
      ['fornecedores', 'id_fornecedores'],
      ['funcionarios', 'id_funcionarios'],
      ['visitantes', 'id_visitantes']
    ];
    for (const [tabela, col] of papeis) {
      criterios.push(`EXISTS (SELECT 1 FROM ${tabela} p WHERE p.id = c.${col} AND p.id > 0
        AND (p.nome LIKE ? COLLATE utf8mb4_general_ci
          OR p.fantasy LIKE ? COLLATE utf8mb4_general_ci))`);
      args.push(like, like);
    }
  }

  const achados = await AppDataSource.query(
    `SELECT c.id FROM cadastros c
      WHERE c.id_empresas = ? AND (${criterios.join(' OR ')})
      ORDER BY c.id LIMIT 20`,
    [id_empresas, ...args]
  );

  const resultado: Array<Record<string, unknown>> = [];
  for (const { id } of achados) {
    const [cad] = await AppDataSource.query(
      `SELECT id, id_consumidores, id_clientes, id_fornecedores, id_funcionarios, id_visitantes
         FROM cadastros WHERE id = ?`,
      [id]
    );

    const papeis: {
      papel: string;
      id: number;
      nome: string;
      fantasy: string;
      situacao: Situacao;
    }[] = [];
    const mensagens: string[] = [];
    for (const [papel, tabela, col] of [
      ['consumidor', 'consumidores', 'id_consumidores'],
      ['cliente', 'clientes', 'id_clientes'],
      ['fornecedor', 'fornecedores', 'id_fornecedores'],
      ['funcionario', 'funcionarios', 'id_funcionarios'],
      ['visitante', 'visitantes', 'id_visitantes']
    ]) {
      if (Number(cad[col]) > 0) {
        const [p] = await AppDataSource.query(
          // funcionarios e visitantes não têm `arquivado`
          `SELECT id, nome, fantasy,
                  ${ROTULO[papel] ? 'arquivado' : '0 AS arquivado'}
             FROM ${tabela} WHERE id = ?`,
          [cad[col]]
        );
        if (p) {
          const arquivado = Number(p.arquivado) === 1;
          if (arquivado) mensagens.push(`${ROTULO[papel]} arquivado.`);
          papeis.push({
            papel,
            id: p.id,
            nome: p.nome,
            fantasy: p.fantasy,
            situacao: arquivado ? 'arquivado' : 'ativo'
          });
        }
      }
    }

    const [user] = await AppDataSource.query(
      `SELECT id, is_actived, arquivado, tipo_bloqueio,
              (bloqueado_ate IS NOT NULL AND bloqueado_ate > NOW()
                AND (bloqueado_de IS NULL OR bloqueado_de <= NOW())) AS prazo_vigente
         FROM users WHERE id_cadastros = ? ORDER BY arquivado, id LIMIT 1`,
      [id]
    );
    if (user) {
      let situacao: Situacao = 'ativo';
      if (Number(user.arquivado) === 1) {
        situacao = 'arquivado';
        mensagens.push('Usuário arquivado.');
      } else if (
        Number(user.prazo_vigente) === 1 ||
        (Number(user.is_actived) === 0 && user.tipo_bloqueio !== 'ferias')
      ) {
        situacao = 'bloqueado';
        mensagens.push(
          user.tipo_bloqueio ? 'Acesso bloqueado.' : 'Acesso ainda não ativado.'
        );
      }
      papeis.push({ papel: 'usuario', id: user.id, nome: '', fantasy: '', situacao });
    }

    // sem papel: é o cadastro da própria empresa
    if (papeis.length === 0) {
      papeis.push({
        papel: 'empresa',
        id: id_empresas,
        nome: empresa.nome,
        fantasy: '',
        situacao: empresaBloqueada ? 'bloqueado' : 'ativo'
      });
    }

    // quem manda é a entidade superior: a empresa vem antes dos papéis
    const todosArquivados = papeis.every((p) => p.situacao === 'arquivado');
    const situacao: Situacao = empresaBloqueada
      ? 'bloqueado'
      : todosArquivados
        ? 'arquivado'
        : 'ativo';
    if (empresaBloqueada) mensagens.unshift('Empresa bloqueada.');
    if (mensagens.length === 0) mensagens.push('Cadastro ativo.');

    const fones = await AppDataSource.query(
      `SELECT fone_fixo, fone_celular, fone_contacto FROM fones WHERE id_cadastros = ?`,
      [id]
    );
    const docs = await AppDataSource.query(
      `SELECT cpf, cnpj FROM docs WHERE id_cadastros = ?`,
      [id]
    );

    const encontrado_por: string[] = [];
    if (fone && fones.some((f: any) =>
      [f.fone_fixo, f.fone_celular, f.fone_contacto].includes(fone))) encontrado_por.push('fone');
    if (doc && docs.some((d: any) =>
      [d.cpf, d.cnpj].some((x: string | null) => x && soDigitos(x) === doc))) encontrado_por.push('doc');
    if (nome.length >= 3 && papeis.some((p) =>
      `${p.nome} ${p.fantasy}`.toLowerCase().includes(nome.toLowerCase()))) encontrado_por.push('nome');

    resultado.push({
      id_cadastros: id,
      situacao,
      mensagem: mensagens.join(' '),
      papeis,
      fones,
      docs,
      encontrado_por
    });
  }

  return resultado;
}
