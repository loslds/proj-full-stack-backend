// C:\repository\proj-full-stack-backend\src\services\table\slides.service.ts
//
// Carga dos slides do carrossel, no mesmo modelo das imagens:
//   - com ZIP em src/assets/arq_zip: valida, descompacta e grava no banco;
//   - sem ZIP: nada muda no banco;
//   - sempre: repõe os arquivos a partir do banco em src/assets e C:/imagens-sgv.
// O banco guarda o conteúdo dos arquivos e é a fonte de verdade.

import fs from 'fs';
import path from 'path';

import { AppDataSource } from '../../config/db';
import { SYSTEM_PATHS } from '../../config/systemPaths';
import {
  SLIDE_ID_MAX_PADRAO,
  SLIDE_IMAGEM_MAX_BYTES,
  SLIDE_VIDEO_MAX_BYTES
} from '../../use-cases/slide/slides.dto';
import { imagensService } from './imagens.service';
import { slidesSeed } from './seed/slides.seed';

let countLogged = false;

type Tipo = 'vdo' | 'img';

/** ZIPs aceitos e o nome que os arquivos de cada um precisam ter. */
const ZIPS: Record<string, { tipo: Tipo; padrao: RegExp; maxBytes: number }> = {
  'sld_vdo_sys.zip': {
    tipo: 'vdo',
    padrao: /^sld_def_vdo(\d{2})\.mp4$/,
    maxBytes: SLIDE_VIDEO_MAX_BYTES
  },
  'sld_img_sys.zip': {
    tipo: 'img',
    padrao: /^sld_def_img(\d{2})\.(?:jpg|png|webp)$/,
    maxBytes: SLIDE_IMAGEM_MAX_BYTES
  }
};

/** Colunas da tabela usadas por cada tipo. */
const COLUNAS = {
  vdo: { nome: 'videos', url: 'url_video', conteudo: 'conteudo_video' },
  img: { nome: 'imagens', url: 'url_imagem', conteudo: 'conteudo_imagem' }
} as const;

/** Só estes endereços são gravados em disco (evita sair das pastas). */
const URL_VALIDA =
  /^\/assets\/((?:defaults|userclients)\/slides\/(?:vdo|img)\/[a-z0-9_]+\.(?:mp4|jpg|png|webp))$/;

export type SlidesSeedResultado = {
  zips: string[];
  inseridos: string[];
  atualizados: string[];
  quarentena: string[];
  restaurados: string[];
  erros: string[];
};

export const slidesService = {
  tableName: 'slides',

  // ============================================================
  // * CONNECTION *
  // ============================================================
  async ensureConnection(): Promise<void> {
    if (!AppDataSource.isInitialized) {
      await AppDataSource.initialize();
    }
  },

  // ============================================================
  // * CREATE TABLE *
  // ============================================================
  async create(): Promise<void> {
    await this.ensureConnection();

    await AppDataSource.query(`
      CREATE TABLE IF NOT EXISTS ${this.tableName} (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,

        id_empresas INT UNSIGNED NOT NULL DEFAULT 0,

        id_clientes INT UNSIGNED NOT NULL DEFAULT 0,

        id_consumidores INT UNSIGNED NOT NULL DEFAULT 0,

        nome VARCHAR(80)
          NOT NULL
          DEFAULT ''
          COLLATE utf8mb4_general_ci,

        videos VARCHAR(100)
          NOT NULL
          DEFAULT ''
          COLLATE utf8mb4_general_ci,

        url_video VARCHAR(255)
          NOT NULL
          DEFAULT ''
          COLLATE utf8mb4_general_ci,

        conteudo_video LONGBLOB NULL,

        imagens VARCHAR(100)
          NOT NULL
          DEFAULT ''
          COLLATE utf8mb4_general_ci,

        url_imagem VARCHAR(255)
          NOT NULL
          DEFAULT ''
          COLLATE utf8mb4_general_ci,

        conteudo_imagem LONGBLOB NULL,

        descricao VARCHAR(300)
          NOT NULL
          DEFAULT ''
          COLLATE utf8mb4_general_ci,

        duracao_s TINYINT UNSIGNED NOT NULL DEFAULT 15,

        ativo TINYINT(1) NOT NULL DEFAULT 1,

        createdBy INT UNSIGNED NOT NULL DEFAULT 0,

        createdAt DATETIME NULL DEFAULT CURRENT_TIMESTAMP,

        updatedBy INT UNSIGNED NULL,

        updatedAt DATETIME NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

        INDEX idx_slides_id_empresas (id_empresas),
        INDEX idx_slides_id_clientes (id_clientes),
        INDEX idx_slides_id_consumidores (id_consumidores),
        INDEX idx_slides_ativo (ativo),

        CONSTRAINT fk_slides_empresas
          FOREIGN KEY (id_empresas)
          REFERENCES empresas(id)
          ON DELETE RESTRICT
          ON UPDATE CASCADE,

        CONSTRAINT fk_slides_clientes
          FOREIGN KEY (id_clientes)
          REFERENCES clientes(id)
          ON DELETE RESTRICT
          ON UPDATE CASCADE,

        CONSTRAINT fk_slides_consumidores
          FOREIGN KEY (id_consumidores)
          REFERENCES consumidores(id)
          ON DELETE RESTRICT
          ON UPDATE CASCADE
      )
    `);
  },

  // ============================================================
  // * COUNT *
  // ============================================================
  async count(): Promise<number> {
    await this.ensureConnection();

    const result = await AppDataSource.query(`
      SELECT COUNT(*) AS total
      FROM ${this.tableName}
    `);

    const total = Number(result?.[0]?.total ?? 0);

    if (!countLogged) {
      console.log(`>>> [${this.tableName}Service] total de registros:`, total);
      countLogged = true;
    }

    return total;
  },

  // ============================================================
  // * SEED *
  // Roda a cada subida, depois das linhas id = 0 (ver src/index.ts).
  // ============================================================
  async seed(): Promise<SlidesSeedResultado> {
    const resultado: SlidesSeedResultado = {
      zips: [],
      inseridos: [],
      atualizados: [],
      quarentena: [],
      restaurados: [],
      erros: []
    };

    await this.create();
    await this.reservarIdsPadrao();
    this.garantirPastas();

    for (const zipName of this.localizarZips()) {
      try {
        await this.carregarZip(zipName, resultado);
      } catch (error: any) {
        this.registrarErro(resultado, zipName, error);
      }
    }

    await this.restaurarDoBanco(resultado);

    // listas detalhadas, como nas imagens: servem para acompanhar o desenvolvimento
    for (const [nome, lista] of Object.entries(resultado)) {
      imagensService.logLista(`SLIDES_${nome.toUpperCase()}`, lista);
    }

    console.info(
      `[RESUMO][SLIDES] zips=${resultado.zips.length} | insert=${resultado.inseridos.length} | update=${resultado.atualizados.length} | quarentena=${resultado.quarentena.length} | restaurados=${resultado.restaurados.length} | erros=${resultado.erros.length}`
    );

    return resultado;
  },

  /** Os ids 1 a 99 são dos padrão: os demais registros começam em 100. */
  async reservarIdsPadrao(): Promise<void> {
    // o MySQL ignora o valor se a numeração já estiver acima dele
    await AppDataSource.query(
      `ALTER TABLE ${this.tableName} AUTO_INCREMENT = ${SLIDE_ID_MAX_PADRAO + 1}`
    );
  },

  pastas(): { servidor: string; terminal: string }[] {
    return [
      { servidor: SYSTEM_PATHS.SERVER_SLIDES_DEF_VDO, terminal: SYSTEM_PATHS.IMAGENS_SLIDES_DEF_VDO },
      { servidor: SYSTEM_PATHS.SERVER_SLIDES_DEF_IMG, terminal: SYSTEM_PATHS.IMAGENS_SLIDES_DEF_IMG },
      { servidor: SYSTEM_PATHS.SERVER_SLIDES_CLI_VDO, terminal: SYSTEM_PATHS.IMAGENS_SLIDES_CLI_VDO },
      { servidor: SYSTEM_PATHS.SERVER_SLIDES_CLI_IMG, terminal: SYSTEM_PATHS.IMAGENS_SLIDES_CLI_IMG }
    ];
  },

  garantirPastas(): void {
    const dirs = [
      SYSTEM_PATHS.SERVER_ZIP_SOURCE,
      SYSTEM_PATHS.SERVER_QUARENTENA,
      ...this.pastas().flatMap(par => [par.servidor, par.terminal])
    ];

    for (const dir of dirs) {
      fs.mkdirSync(dir, { recursive: true });
    }
  },

  // ============================================================
  // * ZIP -> BANCO *
  // ============================================================
  localizarZips(): string[] {
    return fs
      .readdirSync(SYSTEM_PATHS.SERVER_ZIP_SOURCE)
      .filter(file => /^sld_.*\.zip$/i.test(file));
  },

  async carregarZip(zipName: string, resultado: SlidesSeedResultado): Promise<void> {
    const zipPath = path.join(SYSTEM_PATHS.SERVER_ZIP_SOURCE, zipName);
    const regra = ZIPS[zipName.toLowerCase()];

    if (!regra) {
      this.quarentena(zipPath, 'ZIP não autorizado', resultado);
      return;
    }

    const extractDir = path.join(SYSTEM_PATHS.SERVER_TEMP_IMG, path.parse(zipName).name);
    imagensService.clearFolder(extractDir);
    imagensService.extractZip(zipPath, extractDir);
    resultado.zips.push(zipName);

    const numerosLidos = new Set<number>();

    for (const filePath of imagensService.walkFiles(extractDir).sort()) {
      const arquivo = path.basename(filePath);
      const numero = Number(regra.padrao.exec(arquivo)?.[1] ?? 0);
      const tamanho = fs.statSync(filePath).size;

      let motivo = '';
      if (numero < 1) motivo = `nome inválido para ${zipName}`;
      else if (numerosLidos.has(numero)) motivo = 'número repetido';
      else if (tamanho === 0) motivo = 'arquivo vazio';
      else if (tamanho > regra.maxBytes) {
        motivo = `maior que ${regra.maxBytes / 1024 / 1024} MB`;
      }

      if (motivo) {
        this.quarentena(filePath, motivo, resultado);
        continue;
      }

      numerosLidos.add(numero);

      try {
        await this.gravarArquivo(numero, regra.tipo, filePath, resultado);
      } catch (error: any) {
        this.registrarErro(resultado, arquivo, error);
      }
    }
  },

  /** Insere o slide padrão ou atualiza só o vídeo ou só a imagem dele. */
  async gravarArquivo(
    id: number,
    tipo: Tipo,
    filePath: string,
    resultado: SlidesSeedResultado
  ): Promise<void> {
    const arquivo = path.basename(filePath);
    const colunas = COLUNAS[tipo];
    const valores = [
      path.parse(arquivo).name,
      `/assets/defaults/slides/${tipo}/${arquivo}`,
      fs.readFileSync(filePath)
    ];

    const [existente] = await AppDataSource.query(
      `SELECT id FROM ${this.tableName} WHERE id = ?`,
      [id]
    );

    if (existente) {
      await AppDataSource.query(
        `UPDATE ${this.tableName}
            SET ${colunas.nome} = ?, ${colunas.url} = ?, ${colunas.conteudo} = ?, updatedBy = 0
          WHERE id = ?`,
        [...valores, id]
      );
      resultado.atualizados.push(arquivo);
      return;
    }

    const texto = slidesSeed.find(item => item.id === id);

    await AppDataSource.query(
      `INSERT INTO ${this.tableName}
         (id, id_empresas, id_clientes, nome, descricao,
          ${colunas.nome}, ${colunas.url}, ${colunas.conteudo}, createdBy, updatedBy)
       VALUES (?, 0, 0, ?, ?, ?, ?, ?, 0, 0)`,
      [
        id,
        texto?.nome ?? `Slide padrão ${String(id).padStart(2, '0')}`,
        texto?.descricao ?? '',
        ...valores
      ]
    );
    resultado.inseridos.push(arquivo);
  },

  // ============================================================
  // * BANCO -> PASTAS *
  // ============================================================
  async restaurarDoBanco(resultado: SlidesSeedResultado): Promise<void> {
    for (const par of this.pastas()) {
      imagensService.clearFolder(par.servidor);
      imagensService.clearFolder(par.terminal);
    }

    const rows: { id: number; url_video: string; url_imagem: string }[] =
      await AppDataSource.query(
        `SELECT id, url_video, url_imagem FROM ${this.tableName} ORDER BY id`
      );

    for (const row of rows) {
      for (const tipo of ['vdo', 'img'] as const) {
        const { url, conteudo } = COLUNAS[tipo];
        const endereco = row[url];
        if (!endereco) continue;
        // fotos e vídeos das empresas ficam só na pasta permanente
        if (endereco.startsWith('/assets/midias/')) continue;

        try {
          const relativo = URL_VALIDA.exec(endereco)?.[1];
          if (!relativo) throw new Error(`endereço inválido: ${endereco}`);

          // um conteúdo por vez, para não carregar todos os vídeos na memória
          const [dado] = await AppDataSource.query(
            `SELECT ${conteudo} AS conteudo FROM ${this.tableName} WHERE id = ?`,
            [row.id]
          );
          if (!dado?.conteudo) throw new Error(`slide ${row.id} sem conteúdo no banco`);

          const servidor = path.join(SYSTEM_PATHS.SERVER_ASSETS_BASE, relativo);
          fs.writeFileSync(servidor, dado.conteudo);
          imagensService.copyFileToDisk(
            servidor,
            path.join(SYSTEM_PATHS.IMAGENS_BASE, relativo)
          );
          resultado.restaurados.push(path.basename(relativo));
        } catch (error: any) {
          this.registrarErro(resultado, endereco, error);
        }
      }
    }
  },

  // ============================================================
  // * AUXILIARES *
  // ============================================================
  quarentena(filePath: string, motivo: string, resultado: SlidesSeedResultado): void {
    const arquivo = path.basename(filePath);
    const destino = imagensService.resolveDestinationPath(
      SYSTEM_PATHS.SERVER_QUARENTENA,
      arquivo,
      true
    );

    imagensService.copyFileToDisk(filePath, destino);
    resultado.quarentena.push(arquivo);
    console.warn(`[QUARENTENA][SLIDES] ${arquivo} | ${motivo}`);
  },

  registrarErro(resultado: SlidesSeedResultado, arquivo: string, error: any): void {
    const motivo = `${arquivo} | ${error?.message ?? 'erro desconhecido'}`;
    resultado.erros.push(motivo);
    console.error(`[ERRO][SLIDES] ${motivo}`);
  },

  // ============================================================
  // * UPDATE TABLE *
  // ============================================================
  async update(): Promise<void> {
    // reservado para futuras alterações de estrutura
  }
};
