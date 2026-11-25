
//C:\repository\proj-full-stack-backend\src\config\db.ts
import 'dotenv/config';
import { DataSource } from 'typeorm';

import { SystablesEntity } from '../use-cases/systable/systables.entity';
import { PessoasEntity } from './../use-cases/pessoa/pessoas.entity';
import { EmpresasEntity } from './../use-cases/empresa/empresas.entity';
import { ArquivadosEntity } from './../use-cases/arquivado/arquivados.entity';
import { MidiasEntity } from './../use-cases/midia/midias.entity';
import { SlidesEntity } from './../use-cases/slide/slides.entity';
import { VisitantesEntity } from './../use-cases/visitante/visitantes.entity';
import { VisitasEntity } from './../use-cases/visita/visitas.entity';
import { ConsumidoresEntity } from './../use-cases/consumidor/consumidores.entity';
import { ClientesEntity } from './../use-cases/cliente/clientes.entity';
import { FornecedoresEntity } from './../use-cases/fornecedor/fornecedores.entity';
import { FuncionariosEntity } from './../use-cases/funcionario/funcionarios.entity';
import { CadastrosEntity } from './../use-cases/cadastro/cadastros.entity';
import { EstadosEntity } from './../use-cases/estado/estados.entity';
import { CidadesEntity } from './../use-cases/cidade/cidades.entity';
import { ImagensEntity } from './../use-cases/imagen/imagens.entity';
import { EmailsEntity } from './../use-cases/email/emails.entity';
import { DocsEntity } from './../use-cases/doc/docs.entity';
import { FonesEntity } from './../use-cases/fone/fones.entity';
import { ModulosEntity } from './../use-cases/modulo/modulos.entity';
import { CargosEntity } from './../use-cases/cargo/cargos.entity';
import { AcoesEntity } from './../use-cases/acao/acoes.entity';
import { PerguntasEntity } from './../use-cases/perguntas/perguntas.entity';

import { UsersEntity } from './../use-cases/user/users.entity';
import { LoginsEntity } from './../use-cases/login/logins.entity';
import { AcessosEntity } from './../use-cases/acesso/acessos.entity';  
import { ChavesEntity } from './../use-cases/chave/chaves.entity';
import { PergsrespsEntity } from './../use-cases/pergresp/pergsresps.entity';
import { ServicosEntity } from './../use-cases/servico/servicos.entity';
import { GrpServicosEntity } from './../use-cases/grpservico/grpservicos.entity';

export const dbConfig = {
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 3306),
  username: process.env.DB_USER ?? 'root',
  password: process.env.DB_PASSWORD ?? '123456',
  database: process.env.DB_NAME ?? 'sgv',
  charset: 'utf8mb4',
};

export const AppDataSource = new DataSource({
  type: 'mysql',
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 3306),
  username: process.env.DB_USER ?? 'root',
  password: process.env.DB_PASSWORD ?? '123456',
  database: process.env.DB_NAME ?? 'sgv',
  charset: 'utf8mb4',

  // ⚠️ SOMENTE a entity mínima do sistema
  entities: [
    SystablesEntity,
    PessoasEntity,
    EmpresasEntity,
    ArquivadosEntity,
    MidiasEntity,
    SlidesEntity,
    VisitantesEntity,
    VisitasEntity,      
    ConsumidoresEntity,
    ClientesEntity,
    FornecedoresEntity,
    FuncionariosEntity,
    CadastrosEntity,
    EstadosEntity,
    CidadesEntity,
    EmailsEntity,
    DocsEntity,
    FonesEntity,
    ImagensEntity,
    ModulosEntity,
    CargosEntity,
    AcoesEntity,
    PerguntasEntity,
    UsersEntity,
    LoginsEntity,
    AcessosEntity,  
    ChavesEntity,
    PergsrespsEntity,
    ServicosEntity,
    GrpServicosEntity,
  ],
  synchronize: true,
  logging: ["error"],
});


