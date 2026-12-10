// C:\repository\proj-full-stack-backend\src\services\instalacao\acessoTotal.ts
//
// O usuário da instalação é o Administrador: recebe em `acessos.permissoes`
// todos os módulos, com o maior cargo e a maior ação, sem escolher nada na
// tela. O Config fica de fora: está acima dos módulos, só a chave-master abre. Os nomes, a cor e o nível vêm das tabelas de apoio.

import { EntityManager } from 'typeorm';

import { HttpException } from '../../exceptions/HttpException';

export async function darAcessoTotal(m: EntityManager, id_users: number): Promise<void> {
  const [cargo] = await m.query("SELECT nome FROM cargos WHERE nome = 'Administrador' LIMIT 1");
  const [acao] = await m.query('SELECT abrev, cor, nivel FROM acoes WHERE nivel = 5 LIMIT 1');
  const modulos: { nome: string }[] = await m.query("SELECT nome FROM modulos WHERE id > 0 AND nome <> 'Config' ORDER BY id");
  if (!cargo || !acao || !modulos.length) {
    throw new HttpException(500, 'Faltam dados em cargos, ações ou módulos');
  }

  const permissoes = JSON.stringify(
    modulos.map((modulo) => ({
      modulo: modulo.nome.replace(/\.+$/, ''),
      cargo: cargo.nome,
      acao: acao.abrev,
      cor: acao.cor,
      nivel: Number(acao.nivel)
    }))
  );

  const [atual] = await m.query('SELECT id FROM acessos WHERE id_users = ? ORDER BY id LIMIT 1', [id_users]);
  if (atual) {
    await m.query('UPDATE acessos SET permissoes = ? WHERE id = ?', [permissoes, atual.id]);
  } else {
    await m.query('INSERT INTO acessos (id_users, permissoes) VALUES (?, ?)', [id_users, permissoes]);
  }
}
