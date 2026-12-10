// C:\repository\proj-full-stack-backend\src\services\instalacao\imagemCadastro.ts
//
// Imagem enviada na instalação: LOGO da empresa (lg_cli_emp_<id>.svg) e FOTO do
// usuário (ft_cli_user_<id>.svg). É gravada em `imagens` e apontada pelo
// cadastro (`cadastros.id_imagens`). Na subida do sistema as pastas são
// refeitas a partir da tabela, então ela se mantém.

import { promises as fs } from 'fs';
import path from 'path';
import { EntityManager } from 'typeorm';

import { SYSTEM_PATHS } from '../../config/systemPaths';
import { HttpException } from '../../exceptions/HttpException';

const DESTINOS = {
  logo: {
    nome: (id: number) => `lg_cli_emp_${id}.svg`,
    url: '/assets/userclients/lg',
    pastas: () => [SYSTEM_PATHS.SERVER_USERCLIENTS_LG, SYSTEM_PATHS.IMAGENS_USERCLIENTS_LG]
  },
  foto: {
    nome: (id: number) => `ft_cli_user_${id}.svg`,
    url: '/assets/userclients/ft',
    pastas: () => [SYSTEM_PATHS.SERVER_USERCLIENTS_FT, SYSTEM_PATHS.IMAGENS_USERCLIENTS_FT]
  }
};

export type TipoImagem = keyof typeof DESTINOS;

/** Só desenho: nada que execute código ou busque arquivo fora. */
export function conferirImagem(svg: string): void {
  const proibido = /<script|<foreignObject|\son\w+\s*=|javascript:|(href|src)\s*=\s*["']\s*(https?:|\/\/)/i;
  if (!/<svg[\s>]/i.test(svg) || proibido.test(svg)) {
    throw new HttpException(400, 'Imagem: use PNG, JPG ou um SVG simples');
  }
}

/** `id_dono`: a empresa (logo) ou o usuário (foto). */
export async function gravarImagem(
  m: EntityManager,
  tipo: TipoImagem,
  id_dono: number,
  id_cadastros: number,
  svg: string
) {
  const destino = DESTINOS[tipo];
  const nome = destino.nome(id_dono);
  const [servidor, terminal] = destino.pastas().map((pasta) => path.join(pasta, nome));

  const [atual] = await m.query('SELECT id FROM imagens WHERE nome = ?', [nome]);
  let id = atual?.id as number | undefined;
  if (id) {
    await m.query('UPDATE imagens SET svg = ? WHERE id = ?', [svg, id]);
  } else {
    const r = await m.query(
      `INSERT INTO imagens (nome, tipo, path_origem, path_dest, public_url, svg)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [nome, tipo, servidor, terminal, `${destino.url}/${nome}`, svg]
    );
    id = r.insertId as number;
  }
  await m.query('UPDATE cadastros SET id_imagens = ? WHERE id = ?', [id, id_cadastros]);
}

/** Copia a imagem para as pastas (o servidor entrega os arquivos de lá). */
export async function copiarImagem(tipo: TipoImagem, id_dono: number, svg: string): Promise<void> {
  const destino = DESTINOS[tipo];
  for (const pasta of destino.pastas()) {
    await fs.mkdir(pasta, { recursive: true });
    await fs.writeFile(path.join(pasta, destino.nome(id_dono)), svg, 'utf8');
  }
}
