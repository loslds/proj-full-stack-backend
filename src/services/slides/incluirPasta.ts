// C:\repository\proj-full-stack-backend\src\services\slides\incluirPasta.ts
//
// Inclui na tabela `slides`, para a empresa cadastrada, as fotos e vídeos de uma
// pasta. Os arquivos são COPIADOS para C:/imagens-sgv/midias (pasta permanente);
// o banco guarda só o nome, a descrição e o endereço. Pode ser repetido: o que
// já está incluído (mesmo conteúdo) não entra de novo.

import fs from 'fs';
import path from 'path';

import { AppDataSource } from '../../config/db';
import { SYSTEM_PATHS } from '../../config/systemPaths';
import { HttpException } from '../../exceptions/HttpException';
import {
  chave,
  md5,
  planejarPasta,
  type ArquivoPlanejado,
  type MidiaExistente
} from './analisarPasta';

const PREFIXO = '/assets/midias/';

/** Vídeos e fotos que as empresas já têm, para não repetir. */
export async function midiasGravadas(): Promise<MidiaExistente[]> {
  const rows: { descricao: string; url_video: string; url_imagem: string }[] =
    await AppDataSource.query(
      `SELECT descricao, url_video, url_imagem FROM slides WHERE id_empresas > 0`
    );

  const midias: MidiaExistente[] = [];
  for (const row of rows) {
    for (const [tipo, url] of [['video', row.url_video], ['imagem', row.url_imagem]] as const) {
      if (!url.startsWith(PREFIXO)) continue;
      const arquivo = path.join(SYSTEM_PATHS.IMAGENS_MIDIAS, url.slice(PREFIXO.length));
      if (!fs.existsSync(arquivo)) continue;
      midias.push({ tipo, nome: row.descricao, tamanho: fs.statSync(arquivo).size, md5: () => md5(arquivo) });
    }
  }
  return midias;
}

let incluindo = false;

export async function incluirPasta(caminho: string): Promise<{ incluidos: number; erros: string[] }> {
  if (incluindo) throw new HttpException(409, 'Já há uma inclusão em andamento');
  incluindo = true;

  try {
    const [empresa] = await AppDataSource.query(
      `SELECT id FROM empresas WHERE id > 0 ORDER BY id LIMIT 1`
    );
    if (!empresa) throw new HttpException(400, 'Cadastre a empresa antes de incluir os slides');

    const { plano } = planejarPasta(caminho, await midiasGravadas());

    // foto e vídeo com o mesmo nome formam um só slide
    const slides = new Map<string, ArquivoPlanejado[]>();
    for (const item of plano) {
      const k = chave(item.nome);
      slides.set(k, [...(slides.get(k) ?? []), item]);
    }

    let incluidos = 0;
    const erros: string[] = [];

    for (const arquivos of slides.values()) {
      const copiados: string[] = [];
      const { nome } = arquivos[0];
      try {
        const campos = { videos: '', url_video: '', imagens: '', url_imagem: '' };

        for (const item of arquivos) {
          const sub = item.tipo === 'video' ? 'vdo' : 'img';
          const slug = chave(item.nome).replace(/[^a-z0-9]+/g, '_').slice(0, 60);
          const base = `sld_cli_${slug}_${item.md5().slice(0, 8)}`;
          const arquivo = base + path.extname(item.origem).toLowerCase();
          const relativo = `empresa_${empresa.id}/${sub}/${arquivo}`;
          const destino = path.join(SYSTEM_PATHS.IMAGENS_MIDIAS, relativo);

          await fs.promises.mkdir(path.dirname(destino), { recursive: true });
          await fs.promises.copyFile(item.origem, destino);
          copiados.push(destino);

          if (item.tipo === 'video') {
            campos.videos = base;
            campos.url_video = PREFIXO + relativo;
          } else {
            campos.imagens = base;
            campos.url_imagem = PREFIXO + relativo;
          }
        }

        await AppDataSource.query(
          `INSERT INTO slides
             (id_empresas, id_clientes, id_consumidores, nome, descricao,
              videos, url_video, imagens, url_imagem, duracao_s, ativo, createdBy, updatedBy)
           VALUES (?, 0, 0, ?, ?, ?, ?, ?, ?, 15, 1, 0, 0)`,
          [
            empresa.id,
            nome.slice(0, 80),
            nome.slice(0, 300),
            campos.videos,
            campos.url_video,
            campos.imagens,
            campos.url_imagem
          ]
        );
        incluidos++;
      } catch (error: any) {
        for (const arquivo of copiados) fs.rmSync(arquivo, { force: true });
        erros.push(`${nome}: ${error?.message ?? 'erro desconhecido'}`);
      }
    }

    return { incluidos, erros };
  } finally {
    incluindo = false;
  }
}
