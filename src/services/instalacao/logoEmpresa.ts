// C:\repository\proj-full-stack-backend\src\services\instalacao\logoEmpresa.ts
//
// LOGO da empresa: gravado na tabela `imagens` como lg_cli_emp_<id>.svg e
// apontado pelo cadastro da empresa (`cadastros.id_imagens`). Na subida do
// sistema as pastas são refeitas a partir da tabela, então ele se mantém.

import { promises as fs } from 'fs';
import path from 'path';
import { EntityManager } from 'typeorm';

import { SYSTEM_PATHS } from '../../config/systemPaths';
import { HttpException } from '../../exceptions/HttpException';

const nomeDoLogo = (id_empresas: number) => `lg_cli_emp_${id_empresas}.svg`;

/** Só desenho: nada que execute código ou busque arquivo fora. */
export function conferirLogo(svg: string): void {
  const proibido = /<script|<foreignObject|\son\w+\s*=|javascript:|(href|src)\s*=\s*["']\s*(https?:|\/\/)/i;
  if (!/<svg[\s>]/i.test(svg) || proibido.test(svg)) {
    throw new HttpException(400, 'Logo: use uma imagem PNG, JPG ou um SVG simples');
  }
}

export async function gravarLogo(m: EntityManager, id_empresas: number, id_cadastros: number, svg: string) {
  const nome = nomeDoLogo(id_empresas);
  const servidor = path.join(SYSTEM_PATHS.SERVER_USERCLIENTS_LG, nome);
  const terminal = path.join(SYSTEM_PATHS.IMAGENS_USERCLIENTS_LG, nome);

  const [atual] = await m.query('SELECT id FROM imagens WHERE nome = ?', [nome]);
  let id = atual?.id as number | undefined;
  if (id) {
    await m.query('UPDATE imagens SET svg = ? WHERE id = ?', [svg, id]);
  } else {
    const r = await m.query(
      `INSERT INTO imagens (nome, tipo, path_origem, path_dest, public_url, svg)
       VALUES (?, 'logo', ?, ?, ?, ?)`,
      [nome, servidor, terminal, `/assets/userclients/lg/${nome}`, svg]
    );
    id = r.insertId as number;
  }
  await m.query('UPDATE cadastros SET id_imagens = ? WHERE id = ?', [id, id_cadastros]);
}

/** Copia o logo para as pastas (o servidor entrega os arquivos de lá). */
export async function copiarLogo(id_empresas: number, svg: string): Promise<void> {
  for (const pasta of [SYSTEM_PATHS.SERVER_USERCLIENTS_LG, SYSTEM_PATHS.IMAGENS_USERCLIENTS_LG]) {
    await fs.mkdir(pasta, { recursive: true });
    await fs.writeFile(path.join(pasta, nomeDoLogo(id_empresas)), svg, 'utf8');
  }
}
