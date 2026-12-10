// C:\repository\proj-full-stack-backend\src\services\instalacao\instalacao.service.ts
//
// PRIMEIRO CADASTRO (instalação), em três etapas:
//   1) empresa  -> `empresas` + o cadastro da própria empresa (sem papel);
//   2) cadastro -> a pessoa responsável: `funcionarios` + `cadastros`;
//   3) usuario  -> `users` + `chaves` (identificador, senha e PIN) + `acessos`
//                 (Administrador em todos os módulos).
// Cada etapa grava tudo ou nada (transação) e pode ser reenviada para alterar.

import { EntityManager } from 'typeorm';
import { z } from 'zod';

import { AppDataSource } from '../../config/db';
import { HttpException } from '../../exceptions/HttpException';
import { foneParaGravar, soDigitos } from '../../helpers/telefone';
import { hashSenha } from '../../helpers/senha';
import { travarEmpresa } from '../cadastro/regrasCadastro';
import { assertDocumentosLivres } from '../cadastro/unicidade';
import { darAcessoTotal } from './acessoTotal';
import { conferirImagem, copiarImagem, gravarImagem } from './imagemCadastro';

const texto = (max: number) => z.string().trim().max(max).default('');
const nome = z.string().trim().min(3, 'Nome: ao menos 3 letras').max(60);
const fantasia = z.string().trim().min(2, 'Nome fantasia ou apelido: ao menos 2 letras').max(60);

const contato = {
  celular: z.string().trim().min(1, 'Informe o celular').max(25),
  fone_fixo: texto(25),
  fone_contacto: texto(25),
  tem_whatsapp: z.boolean().default(false),
  cep: texto(9),
  endereco: texto(200),
  complemento: texto(200),
  bairro: texto(100),
  id_cidades: z.number().int().nonnegative().default(0)
};

export const empresaSchema = z.object({
  id_pessoas: z.number().int().positive('Escolha pessoa física ou jurídica'),
  nome,
  fantasy: fantasia,
  documento: z.string().trim().min(1, 'Informe o CPF ou CNPJ').max(18),
  // vazio = manter o logo já gravado
  logo: z.string().max(1_500_000, 'Logo muito grande').default(''),
  email: z.string().trim().toLowerCase().email('E-mail inválido').max(120),
  ...contato
});

export const responsavelSchema = z.object({
  nome,
  fantasy: fantasia,
  documento: texto(14),
  email: z.union([z.literal(''), z.string().trim().toLowerCase().email('E-mail inválido').max(120)]).default(''),
  ...contato
});

export const usuarioSchema = z.object({
  identificador: z.string().trim().min(3, 'Nome de acesso: ao menos 3 caracteres').max(60),
  // vazio = manter a senha já gravada (só na alteração)
  senha: z.union([z.literal(''), z.string().min(6, 'Senha: ao menos 6 caracteres').max(60)]),
  pin: z.union([z.literal(''), z.string().min(4, 'PIN: ao menos 4 caracteres').max(30)]),
  // vazio = manter a foto já gravada
  foto: z.string().max(1_500_000, 'Foto muito grande').default('')
});

type Contato = z.infer<typeof responsavelSchema>;

const PAPEIS =
  'id_visitantes = 0 AND id_consumidores = 0 AND id_clientes = 0 AND id_fornecedores = 0 AND id_funcionarios = 0';

async function umaLinha(manager: EntityManager, sql: string, params: unknown[] = []) {
  const [linha] = await manager.query(sql, params);
  return linha as Record<string, any> | undefined;
}

/** A empresa da instalação é a primeira cadastrada. */
const buscarEmpresa = (m: EntityManager) =>
  umaLinha(m, 'SELECT * FROM empresas WHERE id > 0 ORDER BY id LIMIT 1');

const cadastroDaEmpresa = (m: EntityManager, id_empresas: number) =>
  umaLinha(m, `SELECT * FROM cadastros WHERE id_empresas = ? AND ${PAPEIS} ORDER BY id LIMIT 1`, [id_empresas]);

const cadastroDoResponsavel = (m: EntityManager, id_empresas: number) =>
  umaLinha(m, 'SELECT * FROM cadastros WHERE id_empresas = ? AND id_funcionarios > 0 ORDER BY id LIMIT 1', [id_empresas]);

const usuarioDoCadastro = (m: EntityManager, id_cadastros: number) =>
  umaLinha(m, 'SELECT * FROM users WHERE id_cadastros = ? ORDER BY id LIMIT 1', [id_cadastros]);

const chaveDoUsuario = (m: EntityManager, id_users: number, id_empresas: number) =>
  umaLinha(m, 'SELECT * FROM chaves WHERE id_users = ? AND id_empresas = ? ORDER BY id LIMIT 1', [id_users, id_empresas]);

function documentoValido(valor: string, tamanhos: number[], campo: string): string {
  const digitos = soDigitos(valor);
  if (!tamanhos.includes(digitos.length)) {
    throw new HttpException(400, `${campo}: confira a quantidade de números`);
  }
  return digitos;
}

/** Insere ou altera o cadastro e os seus telefone, documento e e-mail. */
async function gravarCadastro(
  m: EntityManager,
  id_empresas: number,
  id_funcionarios: number,
  id: number | undefined,
  dados: Contato,
  documento: { cpf: string | null; cnpj: string | null }
): Promise<number> {
  const celular = foneParaGravar(dados.celular, 'Celular');
  const fixo = foneParaGravar(dados.fone_fixo, 'Telefone fixo');
  const contacto = foneParaGravar(dados.fone_contacto, 'Telefone de contato');
  const colunas = [
    dados.endereco || null,
    dados.complemento || null,
    dados.bairro || null,
    soDigitos(dados.cep) || null,
    dados.id_cidades,
    dados.email ? 1 : 0,
    documento.cpf || documento.cnpj ? 1 : 0
  ];

  let id_cadastros = id ?? 0;
  if (id_cadastros) {
    await m.query(
      `UPDATE cadastros SET endereco = ?, complemento = ?, bairro = ?, cep = ?, id_cidades = ?,
              has_email = ?, has_doc = ?, has_fone = 1 WHERE id = ?`,
      [...colunas, id_cadastros]
    );
  } else {
    const r = await m.query(
      `INSERT INTO cadastros (endereco, complemento, bairro, cep, id_cidades, has_email, has_doc,
              has_fone, id_empresas, id_funcionarios, id_imagens)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?, 0)`,
      [...colunas, id_empresas, id_funcionarios]
    );
    id_cadastros = r.insertId;
  }

  const gravar = async (tabela: string, valores: Record<string, unknown> | null) => {
    const atual = await umaLinha(m, `SELECT id FROM ${tabela} WHERE id_cadastros = ? ORDER BY id LIMIT 1`, [id_cadastros]);
    if (!valores) return;
    const campos = Object.keys(valores);
    if (atual) {
      await m.query(
        `UPDATE ${tabela} SET ${campos.map((c) => `${c} = ?`).join(', ')} WHERE id = ?`,
        [...Object.values(valores), atual.id]
      );
    } else {
      await m.query(
        `INSERT INTO ${tabela} (id_cadastros, ${campos.join(', ')}) VALUES (?${', ?'.repeat(campos.length)})`,
        [id_cadastros, ...Object.values(valores)]
      );
    }
  };

  await gravar('fones', {
    fone_celular: celular,
    tem_whatsapp: dados.tem_whatsapp ? 1 : 0,
    fone_fixo: fixo,
    fone_contacto: contacto
  });
  await gravar('emails', dados.email ? { email: dados.email } : null);

  if (documento.cpf || documento.cnpj) {
    await assertDocumentosLivres(m, id_empresas, documento, await idDoDocumento(m, id_cadastros));
    await gravar('docs', documento);
  }

  return id_cadastros;
}

async function idDoDocumento(m: EntityManager, id_cadastros: number): Promise<number> {
  const doc = await umaLinha(m, 'SELECT id FROM docs WHERE id_cadastros = ? LIMIT 1', [id_cadastros]);
  return doc?.id ?? 0;
}

export async function salvarEmpresa(corpo: unknown): Promise<void> {
  const dados = empresaSchema.parse(corpo);
  if (dados.logo) conferirImagem(dados.logo);

  const gravada = await AppDataSource.transaction(async (m) => {
    const pessoa = await umaLinha(m, 'SELECT sigla FROM pessoas WHERE id = ?', [dados.id_pessoas]);
    if (!pessoa) throw new HttpException(400, 'Tipo de pessoa não encontrado');

    const fisica = String(pessoa.sigla).toUpperCase() === 'PF';
    const digitos = documentoValido(dados.documento, [fisica ? 11 : 14], fisica ? 'CPF' : 'CNPJ');

    const atual = await buscarEmpresa(m);
    let id_empresas = atual?.id as number | undefined;
    if (id_empresas) {
      await m.query('UPDATE empresas SET id_pessoas = ?, nome = ?, fantasy = ? WHERE id = ?', [
        dados.id_pessoas, dados.nome, dados.fantasy, id_empresas
      ]);
    } else {
      const r = await m.query('INSERT INTO empresas (id_pessoas, nome, fantasy) VALUES (?, ?, ?)', [
        dados.id_pessoas, dados.nome, dados.fantasy
      ]);
      id_empresas = r.insertId as number;
    }

    await travarEmpresa(m, id_empresas!);
    const cadastro = await cadastroDaEmpresa(m, id_empresas!);
    const id_cadastros = await gravarCadastro(m, id_empresas!, 0, cadastro?.id, dados, {
      cpf: fisica ? digitos : null,
      cnpj: fisica ? null : digitos
    });
    if (dados.logo) await gravarImagem(m, 'logo', id_empresas!, id_cadastros, dados.logo);
    return id_empresas!;
  });

  if (dados.logo) await copiarImagem('logo', gravada, dados.logo);
}

export async function salvarResponsavel(corpo: unknown): Promise<void> {
  const dados = responsavelSchema.parse(corpo);
  const cpf = dados.documento ? documentoValido(dados.documento, [11], 'CPF') : null;

  await AppDataSource.transaction(async (m) => {
    const empresa = await buscarEmpresa(m);
    if (!empresa) throw new HttpException(409, 'Cadastre primeiro a empresa');

    const pf = await umaLinha(m, "SELECT id FROM pessoas WHERE id > 0 AND sigla = 'PF' LIMIT 1");
    if (!pf) throw new HttpException(500, 'Tipo PF não encontrado em pessoas');

    await travarEmpresa(m, empresa.id);
    const cadastro = await cadastroDoResponsavel(m, empresa.id);

    let id_funcionarios = cadastro?.id_funcionarios as number | undefined;
    if (id_funcionarios) {
      await m.query('UPDATE funcionarios SET nome = ?, fantasy = ? WHERE id = ?', [
        dados.nome, dados.fantasy, id_funcionarios
      ]);
    } else {
      const r = await m.query(
        'INSERT INTO funcionarios (id_empresas, id_pessoas, nome, fantasy) VALUES (?, ?, ?, ?)',
        [empresa.id, pf.id, dados.nome, dados.fantasy]
      );
      id_funcionarios = r.insertId as number;
    }

    await gravarCadastro(m, empresa.id, id_funcionarios!, cadastro?.id, dados, { cpf, cnpj: null });
  });
}

export async function salvarUsuario(corpo: unknown): Promise<void> {
  const dados = usuarioSchema.parse(corpo);
  if (dados.foto) conferirImagem(dados.foto);
  const senha = dados.senha ? await hashSenha(dados.senha) : '';
  const pin = dados.pin ? await hashSenha(dados.pin) : '';

  const gravado = await AppDataSource.transaction(async (m) => {
    const empresa = await buscarEmpresa(m);
    const cadastro = empresa && (await cadastroDoResponsavel(m, empresa.id));
    if (!empresa || !cadastro) throw new HttpException(409, 'Faça primeiro as etapas anteriores');

    let usuario = await usuarioDoCadastro(m, cadastro.id);
    if (!usuario) {
      const r = await m.query('INSERT INTO users (id_cadastros, is_actived) VALUES (?, 1)', [cadastro.id]);
      usuario = { id: r.insertId };
    }

    const chave = await chaveDoUsuario(m, usuario.id, empresa.id);
    if (chave) {
      await m.query(
        `UPDATE chaves SET identificador = ?,
                psw_hash = IF(? = '', psw_hash, ?), pin_hash = IF(? = '', pin_hash, ?)
          WHERE id = ?`,
        [dados.identificador, senha, senha, pin, pin, chave.id]
      );
    } else {
      if (!senha) throw new HttpException(400, 'Informe a senha');
      await m.query(
        `INSERT INTO chaves (id_users, id_empresas, identificador, psw_hash, pin_hash, ativo)
         VALUES (?, ?, ?, ?, ?, 1)`,
        [usuario.id, empresa.id, dados.identificador, senha, pin]
      );
    }

    await darAcessoTotal(m, usuario.id);
    if (dados.foto) await gravarImagem(m, 'foto', usuario.id, cadastro.id, dados.foto);
    return usuario.id as number;
  });

  if (dados.foto) await copiarImagem('foto', gravado, dados.foto);
}

/** Brasil sem o 55; outro país volta com "+", como a tela envia. */
const foneDaTela = (gravado: unknown) =>
  String(gravado ?? '').replace(/^(?!55)(\d)/, '+$1').replace(/^55/, '');

/** O que já foi gravado, para a tela mostrar e permitir alterar. Sem senhas. */
export async function consultarCadastroInicial() {
  const m = AppDataSource.manager;
  const empresa = await buscarEmpresa(m);
  if (!empresa) return { empresa: null, cadastro: null, usuario: null };

  const contatoDe = async (c: Record<string, any>) => {
    const fone = await umaLinha(
      m,
      'SELECT fone_celular, tem_whatsapp, fone_fixo, fone_contacto FROM fones WHERE id_cadastros = ? LIMIT 1',
      [c.id]
    );
    const email = await umaLinha(m, 'SELECT email FROM emails WHERE id_cadastros = ? LIMIT 1', [c.id]);
    const doc = await umaLinha(m, 'SELECT cpf, cnpj FROM docs WHERE id_cadastros = ? LIMIT 1', [c.id]);
    const cidade = await umaLinha(m, 'SELECT id_estados FROM cidades WHERE id = ?', [c.id_cidades]);
    return {
      celular: foneDaTela(fone?.fone_celular),
      fone_fixo: foneDaTela(fone?.fone_fixo),
      fone_contacto: foneDaTela(fone?.fone_contacto),
      tem_whatsapp: Number(fone?.tem_whatsapp) === 1,
      email: email?.email ?? '',
      documento: doc?.cpf ?? doc?.cnpj ?? '',
      cep: c.cep ?? '',
      endereco: c.endereco ?? '',
      complemento: c.complemento ?? '',
      bairro: c.bairro ?? '',
      id_cidades: c.id_cidades ?? 0,
      id_estados: cidade?.id_estados ?? 0
    };
  };

  const daEmpresa = await cadastroDaEmpresa(m, empresa.id);
  const logo = daEmpresa?.id_imagens
    ? await umaLinha(m, 'SELECT svg FROM imagens WHERE id = ?', [daEmpresa.id_imagens])
    : undefined;
  const responsavel = await cadastroDoResponsavel(m, empresa.id);
  const funcionario = responsavel &&
    (await umaLinha(m, 'SELECT nome, fantasy FROM funcionarios WHERE id = ?', [responsavel.id_funcionarios]));
  const usuario = responsavel && (await usuarioDoCadastro(m, responsavel.id));
  const chave = usuario && (await chaveDoUsuario(m, usuario.id, empresa.id));
  const foto = responsavel?.id_imagens
    ? await umaLinha(m, 'SELECT svg FROM imagens WHERE id = ?', [responsavel.id_imagens])
    : undefined;

  return {
    empresa: {
      id_pessoas: empresa.id_pessoas,
      nome: empresa.nome,
      fantasy: empresa.fantasy,
      logo_atual: logo?.svg ?? '',
      ...(daEmpresa ? await contatoDe(daEmpresa) : {})
    },
    cadastro: responsavel
      ? { nome: funcionario?.nome ?? '', fantasy: funcionario?.fantasy ?? '', ...(await contatoDe(responsavel)) }
      : null,
    usuario: chave
      ? { identificador: chave.identificador, temPin: !!chave.pin_hash, foto_atual: foto?.svg ?? '' }
      : null
  };
}
