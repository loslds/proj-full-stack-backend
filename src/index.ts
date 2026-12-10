

// C:\repository\proj-full-stack-backend\src\index.ts
import "dotenv/config";
console.log("ENV MASTER_STATIC loaded?", Boolean(process.env.MASTER_STATIC));
import net from "net";
import express from "express";
import cors from "cors";
import { SYSTEM_PATHS } from "./config/systemPaths";
import { AppDataSource } from "./config/db";
import { indexRoute } from "./routes/indexRoute";
import { errorHandler } from "./middlewares/errorHandler";
import { appPort, frontendPort } from "./config/app";
import logsRoute from "./system/logs.route";
import { systemHealthCheck } from "./services/systemHealthCheck";
import { ensureSystemReady } from "./services/ensuresSystemReady";
import { garantirLinhasZero } from "./services/table/seed/linhaZero";
import { removerUnicosAntigos } from "./services/table/removerUnicosAntigos";
import { slidesService } from "./services/table/slides.service";

// ==================================================
// 1️⃣ Verifica se a porta está livre 15-05-2026
// ==================================================

const serverCheck = net.createServer();

serverCheck.once("error", (err: any) => {
  if (err.code === "EADDRINUSE") {
    console.error(`❌ Porta ${appPort} já está em uso.`);
    process.exit(1);
  }
});

serverCheck.once("listening", () => {
  serverCheck.close();
});
serverCheck.listen(appPort);
// ==================================================
// 2️⃣ Cria app Express
// ==================================================
const app = express();
// ==================================================
// 3️⃣ Configuração de CORS
// ==================================================
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      if (/^http:\/\/localhost:\d+$/.test(origin)) return callback(null, true);
      callback(new Error("Origem não permitida pelo CORS"));
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// a instalação envia o logo da empresa: aceita um corpo maior
app.use("/api/instalacao", express.json({ limit: "2mb" }));
app.use(express.json());

// ==================================================
// 4️⃣ Rotas publicas
// ==================================================
app.use("/assets", express.static(SYSTEM_PATHS.IMAGENS_BASE)
);

// ==================================================
// 4️⃣ Rotas
// ==================================================
app.use("/api", indexRoute);
app.use("/api/logs", logsRoute);

// ==================================================
// 5️⃣ Middleware global de erro
// ==================================================
app.use(errorHandler);

// ==================================================
// 6️⃣ Inicialização do banco + preparação do sistema + health + servidor
// ==================================================
(async () => {
  try {
    // 🔹 Tira os índices únicos antigos antes do synchronize (idempotente)
    const unicosRemovidos = await removerUnicosAntigos();
    if (unicosRemovidos.length > 0) {
      console.log("✅ Índices únicos antigos removidos:", unicosRemovidos);
    }

    // 🔹 Inicializa DataSource
    await AppDataSource.initialize();
    console.log("✅ Conectado ao banco de dados");

    // 🔹 Garante criação + seed + update das tabelas
    const ensureResult = await ensureSystemReady();

    const ensureErrors = ensureResult.steps.filter(step => !step.success);
    if (ensureErrors.length > 0) {
      console.warn("⚠️ Algumas etapas falharam na preparação do sistema:");
      console.table(ensureErrors);
    }

    // 🔹 Linhas id = 0 ("não definido") das tabelas-pai (idempotente)
    try {
      const linhasZero = await garantirLinhasZero();
      if (linhasZero.length > 0) {
        console.log("✅ Linhas id = 0 criadas em:", linhasZero);
      }
    } catch (error) {
      console.error("⚠️ Falha ao garantir as linhas id = 0:", error);
    }

    // 🔹 Slides: carrega os ZIPs (se houver) e repõe os arquivos a partir do banco.
    //    Depois das linhas id = 0, pois os padrão usam empresa 0 e cliente 0.
    try {
      await slidesService.seed();
    } catch (error) {
      console.error("⚠️ Falha ao carregar os slides:", error);
    }

    // 🔹 Health check apenas informativo
    const healthResult = await systemHealthCheck();

    if (healthResult.missingTables.length > 0) {
      console.warn("⚠️ Tabelas ausentes:", healthResult.missingTables);
    }
    
    // 🔹 Inicia servidor
    app.listen(appPort, () => {
      console.log(`🚀 Backend rodando na porta ${appPort}`);
      console.log(`🖥️ Frontend esperado na porta ${frontendPort}`);

      if (!healthResult.success) {
        console.log("⚠️ Modo DEV: algumas tabelas ausentes, sistema em verificação.");
      }
    });
  } catch (err) {
    console.error("❌ Erro crítico ao iniciar o sistema:", err);
    process.exit(1);
  }
})();

