
// C:\repository\proj-full-stack-backend\src\routes\indexRoute.ts

import { Router } from "express";

import { indexGridRoute } from "./indexGridRoute";

import { systemRoutes } from "./systemRoutes";
import { instalacaoRoutes } from "./instalacaoRoutes";
import { authRoute } from "../use-cases/auth";
import { paisesRoutes } from "./paisesRoutes";
import { pessoasRoutes } from "../use-cases/pessoa";
import { empresasRoutes } from "../use-cases/empresa";
import { arquivadosRoutes } from "../use-cases/arquivado";
import { slidesRoutes } from "../use-cases/slide";
import { slidesPastaRoutes } from "./slidesPastaRoutes";
import { visitantesRoutes } from '../use-cases/visitante';
import { visitasRoutes } from '../use-cases/visita';
import { consumidoresRoutes } from '../use-cases/consumidor';
import { clientesRoutes } from '../use-cases/cliente';
import { fornecedoresRoutes } from '../use-cases/fornecedor';
import { funcionariosRoutes } from '../use-cases/funcionario';
import { cadastrosRoutes } from '../use-cases/cadastro';
import { estadosRoutes } from "../use-cases/estado";
import { cidadesRoutes } from "../use-cases/cidade";
import { imagensRoutes } from "../use-cases/imagen";
import { emailsRoutes } from '../use-cases/email';
import { docsRoutes } from '../use-cases/doc';
import { fonesRoutes } from '../use-cases/fone';
import { modulosRoutes } from "../use-cases/modulo";
import { cargosRoutes } from "../use-cases/cargo";
import { acoesRoutes } from "../use-cases/acao";
import { perguntasRoutes } from '../use-cases/perguntas';
import { usersRoutes } from '../use-cases/user';
import { loginsRoutes } from '../use-cases/login';
import { acessosRoutes } from '../use-cases/acesso';
import { chavesRoutes } from '../use-cases/chave';
import { pergsrespsRoutes } from '../use-cases/pergresp';
import { servicosRoutes } from '../use-cases/servico';
import { grpservicosRoutes } from '../use-cases/grpservico';

const indexRoute = Router();

// rotas do sistema

indexRoute.use("/system", systemRoutes);
// primeiro cadastro (exige a senha-master)
indexRoute.use("/instalacao", instalacaoRoutes);
// autenticação
indexRoute.use("/auth", authRoute);
indexRoute.use("/paises", paisesRoutes);
// arquivos para os módulos do sistema
indexRoute.use("/pessoas", pessoasRoutes);
indexRoute.use("/estados", estadosRoutes);
indexRoute.use("/cidades", cidadesRoutes);
indexRoute.use("/empresas", empresasRoutes);
indexRoute.use("/arquivados", arquivadosRoutes);
indexRoute.use("/slides", slidesRoutes);
indexRoute.use("/slides-pasta", slidesPastaRoutes);
indexRoute.use("/visitantes", visitantesRoutes);
indexRoute.use("/visitas", visitasRoutes);
indexRoute.use("/consumidores", consumidoresRoutes);
indexRoute.use("/clientes", clientesRoutes);
indexRoute.use("/fornecedores", fornecedoresRoutes);
indexRoute.use("/funcionarios", funcionariosRoutes);
indexRoute.use("/cadastros", cadastrosRoutes);
indexRoute.use("/imagens", imagensRoutes);
indexRoute.use("/emails", emailsRoutes);
indexRoute.use("/docs", docsRoutes);
indexRoute.use("/fones", fonesRoutes);
indexRoute.use("/modulos", modulosRoutes);
indexRoute.use("/cargos", cargosRoutes);
indexRoute.use("/acoes", acoesRoutes);
indexRoute.use("/perguntas", perguntasRoutes);
indexRoute.use("/users", usersRoutes);
indexRoute.use("/logins", loginsRoutes);
indexRoute.use("/acessos", acessosRoutes);
indexRoute.use("/chaves", chavesRoutes);
indexRoute.use("/pergsresps", pergsrespsRoutes);
indexRoute.use("/servicos", servicosRoutes);
indexRoute.use("/grpservicos", grpservicosRoutes);

// grids
indexRoute.use("/grid", indexGridRoute);

export { indexRoute };