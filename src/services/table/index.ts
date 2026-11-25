
//C:\repository\proj-full-stack-backend\src\services\table\index.ts

import type { TableService } from './tableService.types';

import { pessoasService } from './pessoas.service';
import { estadosService } from './estados.service';
import { cidadesService } from './cidades.service';
import { empresasService } from './empresas.service';
import { arquivadosService } from './arquivados.service';
import { midiasService } from './midias.service';
import { slidesService } from './slides.service';
import { visitantesService } from './visitantes.service';
import { visitasService } from './visitas.service';
import { consumidoresService } from './consumidores.service';
import { clientesService } from './clientes.service';
import { fornecedoresService } from './fornecedores.service';
import { funcionariosService } from './funcionarios.service';
import { cadastrosService } from './cadastros.service';
import { emailsService } from './emails.service';
import { docsService } from './docs.service';
import { fonesService } from './fones.service';
import { imagensService } from "./imagens.service";
import { modulosService } from "./modulos.service";
import { cargosService } from './cargos.service';
import { acoesService } from './acoes.service';
import { perguntasService } from './perguntas.service';
import { usersService } from './users.service';
import { loginsService } from './logins.service';
import { acessosService } from './acessos.service';
import { chavesService } from './chaves.service';
import { pergsrespsService } from './pergsresps.service';
import { servicosService } from './servicos.service';
import { grpservicosService } from './grpservicos.service';

// ==================================================
// Lista de services de tabelas do sistema
// ==================================================

export const tableServices: TableService[] = [
  pessoasService,
  estadosService,
  cidadesService,
  empresasService, 
  arquivadosService,
  midiasService,
  slidesService,
  visitantesService,      
  visitasService,
  consumidoresService,    
  clientesService,        
  fornecedoresService,    
  funcionariosService,    
  cadastrosService,
  emailsService,
  docsService,
  fonesService,
  imagensService,
  modulosService,
  cargosService,
  acoesService,
  perguntasService,
  usersService,
  loginsService,
  acessosService,
  chavesService,
  pergsrespsService,
  servicosService,
  grpservicosService,
    
  // próximos:  
];

console.log('>>> TABLE SERVICES CARREGADOS:',tableServices.map((service) => service.tableName));
// ==================================================
// MAPA DE CONSULTA RÁPIDA
// tableName -> service
// ==================================================

export const tableServiceMap = new Map<string, TableService>(
  tableServices.map(service => [service.tableName, service])
);

