// C:\repository\proj-full-stack-backend\src\services\slides\analisarPasta.ts
//
// Lê a pasta de fotos e vídeos escolhida (com as subpastas) e diz o que
// entraria na tabela `slides`. SÓ LÊ: nada é gravado, movido ou apagado.

import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

import { HttpException } from '../../exceptions/HttpException';
import {
  SLIDE_IMAGEM_MAX_BYTES,
  SLIDE_VIDEO_MAX_BYTES
} from '../../use-cases/slide/slides.dto';

const EXT_VIDEO = ['.mp4'];
const EXT_IMAGEM = ['.jpg', '.jpeg', '.png', '.webp'];

export type AnalisePasta = {
  videos: number;
  imagens: number;
  pares: number;
  slides: number;
  totalMB: number;
  ignorados: number;
  recusados: { arquivo: string; motivo: string }[];
  /** Mesmo conteúdo de outro arquivo ou de um slide já gravado: não entra. */
  repetidos: { arquivo: string; igualA: string }[];
  /** Mesmo nome com conteúdo diferente: entra com o nome levemente mudado. */
  renomeados: { arquivo: string; nome: string }[];
};

/** Vídeo ou foto que já está na tabela `slides`. */
export type MidiaExistente = {
  tipo: 'video' | 'imagem';
  nome: string;
  tamanho: number;
  md5: () => string;
};

/** Um arquivo aceito, com o nome que terá no slide. */
export type ArquivoPlanejado = {
  origem: string;
  tipo: 'video' | 'imagem';
  nome: string;
  md5: () => string;
};

/** Mesmo nome (sem maiúsculas e acentos) une foto e vídeo. */
export const chave = (nome: string): string =>
  nome
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();

export const md5 = (arquivo: string): string =>
  crypto.createHash('md5').update(fs.readFileSync(arquivo)).digest('hex');

export function analisarPasta(caminho: string, existentes: MidiaExistente[] = []): AnalisePasta {
  return planejarPasta(caminho, existentes).analise;
}

export function planejarPasta(
  caminho: string,
  existentes: MidiaExistente[] = []
): { analise: AnalisePasta; plano: ArquivoPlanejado[] } {
  const plano: ArquivoPlanejado[] = [];
  const raiz = path.normalize(caminho.trim());

  // caminho de rede (\\servidor) não é aceito: só pastas do próprio computador
  if (!path.isAbsolute(raiz) || raiz.startsWith('\\\\')) {
    throw new HttpException(400, 'Informe o caminho completo da pasta, como D:\\Minhas fotos');
  }
  if (!fs.existsSync(raiz) || !fs.statSync(raiz).isDirectory()) {
    throw new HttpException(404, 'Pasta não encontrada no computador do servidor');
  }

  const videos = new Set<string>();
  const imagens = new Set<string>();
  // Arquivos já aceitos ou gravados, agrupados por tipo e tamanho: o conteúdo
  // só é lido quando o tamanho coincide, para não ler gigabytes à toa.
  const porTamanho = new Map<string, { nome: string; md5: () => string }[]>();
  const guardar = (grupo: string, nome: string, hash: () => string) => {
    let valor = '';
    const item = { nome, md5: () => (valor ||= hash()) };
    porTamanho.set(grupo, [...(porTamanho.get(grupo) ?? []), item]);
    return item;
  };
  // Nomes já usados na tabela: um arquivo novo não os repete.
  const usados = { video: new Set<string>(), imagem: new Set<string>() };
  for (const e of existentes) {
    guardar(`${e.tipo}:${e.tamanho}`, e.nome, e.md5);
    usados[e.tipo].add(chave(e.nome));
  }
  const analise: AnalisePasta = {
    videos: 0,
    imagens: 0,
    pares: 0,
    slides: 0,
    totalMB: 0,
    ignorados: 0,
    recusados: [],
    repetidos: [],
    renomeados: []
  };
  let totalBytes = 0;

  const ler = (pasta: string): void => {
    const itens = fs
      .readdirSync(pasta, { withFileTypes: true })
      .sort((a, b) => a.name.localeCompare(b.name));

    for (const item of itens) {
      const completo = path.join(pasta, item.name);
      if (item.isDirectory()) {
        ler(completo);
        continue;
      }

      const ext = path.extname(item.name).toLowerCase();
      const video = EXT_VIDEO.includes(ext);
      if (!video && !EXT_IMAGEM.includes(ext)) {
        analise.ignorados++;
        continue;
      }

      const arquivo = path.relative(raiz, completo);
      const tamanho = fs.statSync(completo).size;
      const maximo = video ? SLIDE_VIDEO_MAX_BYTES : SLIDE_IMAGEM_MAX_BYTES;
      const tipo = video ? 'video' : 'imagem';

      if (tamanho === 0 || tamanho > maximo) {
        const motivo = tamanho === 0 ? 'arquivo vazio' : `maior que ${maximo / 1024 / 1024} MB`;
        analise.recusados.push({ arquivo, motivo });
        continue;
      }

      // 1) É o mesmo vídeo (ou foto)? Então não entra de novo.
      const grupo = `${tipo}:${tamanho}`;
      let hash = '';
      const meuHash = () => (hash ||= md5(completo));
      const igual = porTamanho.get(grupo)?.find(outro => outro.md5() === meuHash());
      if (igual) {
        analise.repetidos.push({ arquivo, igualA: igual.nome });
        continue;
      }

      // 2) Conteúdo diferente com nome já usado: muda um pouco o nome.
      const original = path.parse(item.name).name.trim();
      const nomes = video ? videos : imagens;
      let nome = original;
      for (let n = 2; nomes.has(chave(nome)) || usados[tipo].has(chave(nome)); n++) {
        nome = `${original} ${n}`;
      }
      if (nome !== original) analise.renomeados.push({ arquivo, nome });

      guardar(grupo, arquivo, meuHash);
      plano.push({ origem: completo, tipo, nome, md5: meuHash });
      nomes.add(chave(nome));
      totalBytes += tamanho;
    }
  };

  ler(raiz);

  analise.videos = videos.size;
  analise.imagens = imagens.size;
  analise.pares = [...videos].filter(nome => imagens.has(nome)).length;
  analise.slides = videos.size + imagens.size - analise.pares;
  analise.totalMB = Math.round(totalBytes / 1024 / 1024);

  return { analise, plano };
}
