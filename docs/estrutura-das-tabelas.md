# Estrutura das tabelas

Campos, tipos e papel de cada tabela do banco `sgv`, da empresa para baixo. Lido do MySQL local em 2026-11-26 (somente leitura). Leia antes de alterar uma tabela; mudou a estrutura, atualize aqui.

Regras de negócio: [dominio/cadastros.md](dominio/cadastros.md). Nas colunas de chave, "único composto" quer dizer que o campo faz parte de uma combinação que não se repete.

## Caminho até o login

```
empresas
 └─ cadastros (id_empresas; papel, ex.: id_funcionarios → funcionarios)
     └─ users (id_cadastros)
         └─ chaves (id_users + id_empresas)  → entra  → logins
             └─ pergsresps (resgate)
```

Para entrar é preciso, nesta ordem:

| Passo | Tabela | O que gravar | Situação hoje |
| --- | --- | --- | --- |
| 1 | `empresas` | a empresa (tipo PF/PJ em `pessoas`) | só a linha 0 |
| 2 | `funcionarios` (ou outro papel) | quem vai usar | só a linha 0 |
| 3 | `cadastros` | empresa + papel | vazia |
| 4 | `users` | `id_cadastros` | vazia |
| 5 | `chaves` | empresa, identificador, senha (cria a chave e ativa o usuário) | vazia |

`emails`, `fones`, `docs`, `acessos` e `pergsresps` não são exigidos pelo login. Empresa bloqueada não entra.

## Nível 0: empresa

### empresas

Empresa que usa o sistema. É a entidade superior: filtra tudo o que está abaixo. Registros hoje: 1.

| Campo | Tipo | Nulo | Padrão | Chave | Papel |
| --- | --- | --- | --- | --- | --- |
| `id` | int unsigned | não | automático | PK | Número próprio do registro; nunca se perde. |
| `id_pessoas` | int unsigned | não | 0 | FK pessoas, único composto | Empresa PF ou PJ. |
| `nome` | varchar(60) | não | - | único composto | Razão social ou nome. |
| `fantasy` | varchar(60) | não | - | único composto | Nome fantasia ou comercial. |
| `createdBy` | int unsigned | não | 0 |  | Auditoria: quem criou (0 = sistema). |
| `createdAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando criou. |
| `updatedBy` | int unsigned | sim | NULL |  | Auditoria: quem alterou por último. |
| `updatedAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando alterou. |
| `formhlpemp` | mediumtext | sim | NULL |  | Texto "Sobre / Quem sou" mostrado pela logo. |
| `bloqueado` | tinyint(1) | não | 0 |  | 1 = empresa bloqueada. |
| `motivo_bloqueio` | varchar(60) | não | '' |  | Motivo do bloqueio. |

Revisão:

- `bloqueado = 1` barra o login de todos os usuários da empresa.
- Só existe a linha `id = 0`: nenhuma empresa real cadastrada.
- Único por (`nome`, `fantasy`, `id_pessoas`).

## Nível 1: ligadas diretamente à empresa

### consumidores

Papel de quem pede orçamento ou serviço. Mínimo: nome e telefone. Registros hoje: 1.

| Campo | Tipo | Nulo | Padrão | Chave | Papel |
| --- | --- | --- | --- | --- | --- |
| `id` | int unsigned | não | automático | PK | Número próprio do registro; nunca se perde. |
| `id_pessoas` | int unsigned | não | 0 | FK pessoas, único composto | Nasce 0; definido na nota fiscal. |
| `id_empresas` | int unsigned | não | 0 | FK empresas, único composto | Empresa dona do registro (filtro do sistema). |
| `nome` | varchar(60) | não | - | único composto | Nome do consumidor. |
| `fantasy` | varchar(60) | não | - | único composto | Nome fantasia ou comercial. |
| `createdBy` | int unsigned | não | 0 |  | Auditoria: quem criou (0 = sistema). |
| `createdAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando criou. |
| `updatedBy` | int unsigned | sim | NULL |  | Auditoria: quem alterou por último. |
| `updatedAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando alterou. |
| `arquivado` | tinyint(1) | não | 0 |  | 1 = arquivado (exclusão ou transferência); some das listagens. |

Revisão:

- `fantasy` é obrigatório no banco, mas o mínimo decidido é nome e telefone.
- Único por (`nome`, `fantasy`, `id_pessoas`, `id_empresas`): dois consumidores de mesmo nome na empresa são recusados.

### clientes

Papel de quem volta a comprar; cadastro completo. Registros hoje: 1.

| Campo | Tipo | Nulo | Padrão | Chave | Papel |
| --- | --- | --- | --- | --- | --- |
| `id` | int unsigned | não | automático | PK | Número próprio do registro; nunca se perde. |
| `nome` | varchar(60) | não | - | único composto | Nome. |
| `fantasy` | varchar(60) | não | - | único composto | Nome fantasia ou comercial. |
| `createdBy` | int unsigned | não | 0 |  | Auditoria: quem criou (0 = sistema). |
| `createdAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando criou. |
| `updatedBy` | int unsigned | sim | NULL |  | Auditoria: quem alterou por último. |
| `updatedAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando alterou. |
| `id_empresas` | int unsigned | não | 0 | FK empresas, único composto | Empresa dona do registro (filtro do sistema). |
| `id_pessoas` | int unsigned | não | 0 | FK pessoas, único composto | Tipo de pessoa (PF/PJ); 0 = não definido. |
| `arquivado` | tinyint(1) | não | 0 |  | 1 = arquivado (exclusão ou transferência); some das listagens. |

### fornecedores

Papel de quem fornece material ou serviço. Registros hoje: 1.

| Campo | Tipo | Nulo | Padrão | Chave | Papel |
| --- | --- | --- | --- | --- | --- |
| `id` | int unsigned | não | automático | PK | Número próprio do registro; nunca se perde. |
| `id_pessoas` | int unsigned | não | 0 | FK pessoas, único composto | Tipo de pessoa (PF/PJ); 0 = não definido. |
| `id_empresas` | int unsigned | não | 0 | FK empresas, único composto | Empresa dona do registro (filtro do sistema). |
| `fantasy` | varchar(60) | não | - | único composto | Nome fantasia ou comercial. |
| `createdBy` | int unsigned | não | 0 |  | Auditoria: quem criou (0 = sistema). |
| `createdAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando criou. |
| `updatedBy` | int unsigned | sim | NULL |  | Auditoria: quem alterou por último. |
| `updatedAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando alterou. |
| `nome` | varchar(60) | não | - | único composto | Nome. |
| `arquivado` | tinyint(1) | não | 0 |  | 1 = arquivado (exclusão ou transferência); some das listagens. |

### funcionarios

Papel de quem trabalha na empresa. Registros hoje: 1.

| Campo | Tipo | Nulo | Padrão | Chave | Papel |
| --- | --- | --- | --- | --- | --- |
| `id` | int unsigned | não | automático | PK | Número próprio do registro; nunca se perde. |
| `id_empresas` | int unsigned | não | 0 | FK empresas, único composto | Empresa dona do registro (filtro do sistema). |
| `id_pessoas` | int unsigned | não | 0 | FK pessoas, único composto | Tipo de pessoa (PF/PJ); 0 = não definido. |
| `nome` | varchar(60) | não | - | único composto | Nome. |
| `fantasy` | varchar(60) | não | - | único composto | Nome fantasia ou comercial. |
| `createdBy` | int unsigned | não | 0 |  | Auditoria: quem criou (0 = sistema). |
| `createdAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando criou. |
| `updatedBy` | int unsigned | sim | NULL |  | Auditoria: quem alterou por último. |
| `updatedAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando alterou. |

Revisão:

- **Sem `arquivado` e sem bloqueio.**
- Os índices se chamam `idx_fornecedores_*` (nome copiado de `fornecedores`).

### visitantes

Visitante ligado a uma empresa. Registros hoje: 1.

| Campo | Tipo | Nulo | Padrão | Chave | Papel |
| --- | --- | --- | --- | --- | --- |
| `id` | int unsigned | não | automático | PK | Número próprio do registro; nunca se perde. |
| `id_empresas` | int unsigned | não | 0 | FK empresas, único composto | Empresa dona do registro (filtro do sistema). |
| `id_pessoas` | int unsigned | não | 0 | FK pessoas, único composto | Tipo de pessoa (PF/PJ); 0 = não definido. |
| `nome` | varchar(60) | não | - | único composto | Nome. |
| `fantasy` | varchar(60) | não | - | único composto | Nome fantasia ou comercial. |
| `createdBy` | int unsigned | não | 0 |  | Auditoria: quem criou (0 = sistema). |
| `createdAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando criou. |
| `updatedBy` | int unsigned | sim | NULL |  | Auditoria: quem alterou por último. |
| `updatedAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando alterou. |

Revisão:

- Sem `arquivado`. No MVP o visitante não tem cadastro (vitrine anônima): confirmar o uso desta tabela.

### slides

Itens do carrossel da Home, por empresa. Registros hoje: 0.

| Campo | Tipo | Nulo | Padrão | Chave | Papel |
| --- | --- | --- | --- | --- | --- |
| `id` | int unsigned | não | automático | PK | Número próprio do registro; nunca se perde. |
| `id_empresas` | int unsigned | não | 0 | FK empresas | Empresa dona do registro (filtro do sistema). |
| `id_midias` | int unsigned | não | 0 | FK midias | Tipo de mídia. |
| `nome` | varchar(80) | não | '' |  | Título do item. |
| `arquivo_video` | varchar(255) | não | '' |  | Arquivo do vídeo. |
| `url_video` | varchar(255) | não | '' |  | Endereço público do vídeo. |
| `arquivo_imagem` | varchar(255) | não | '' |  | Arquivo da imagem. |
| `url_imagem` | varchar(255) | não | '' |  | Endereço público da imagem. |
| `descricao` | varchar(300) | não | '' |  | Texto exibido. |
| `duracao_s` | tinyint unsigned | não | 15 |  | Segundos na tela (1 a 15). |
| `ativo` | tinyint(1) | não | 1 |  | 1 = aparece no carrossel. |
| `createdBy` | int unsigned | não | 0 |  | Auditoria: quem criou (0 = sistema). |
| `createdAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando criou. |
| `updatedBy` | int unsigned | sim | NULL |  | Auditoria: quem alterou por último. |
| `updatedAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando alterou. |

Revisão:

- Não participa do login.

## Nível 2: o cadastro (identidade)

### cadastros

Identidade fixa da pessoa ou da própria empresa: endereço e ligação com os papéis. Nunca é excluído. Registros hoje: 0.

| Campo | Tipo | Nulo | Padrão | Chave | Papel |
| --- | --- | --- | --- | --- | --- |
| `id` | int unsigned | não | automático | PK | Número próprio do registro; nunca se perde. |
| `id_visitantes` | int unsigned | não | 0 | FK visitantes | Papel visitante (0 = não tem). |
| `id_consumidores` | int unsigned | não | 0 | FK consumidores | Papel consumidor (0 = não tem). |
| `id_clientes` | int unsigned | não | 0 | FK clientes | Papel cliente (0 = não tem). |
| `id_fornecedores` | int unsigned | não | 0 | FK fornecedores | Papel fornecedor (0 = não tem). |
| `id_funcionarios` | int unsigned | não | 0 | FK funcionarios | Papel funcionário (0 = não tem). |
| `id_cidades` | int unsigned | não | 0 | FK cidades | Cidade do endereço. |
| `id_imagens` | int unsigned | sim | NULL | FK imagens | Logo ou foto. |
| `endereco` | varchar(200) | sim | NULL |  | Logradouro. |
| `complemento` | varchar(200) | sim | NULL |  | Complemento. |
| `bairro` | varchar(100) | sim | NULL |  | Bairro. |
| `cep` | varchar(8) | sim | NULL |  | CEP, só números. |
| `has_email` | tinyint(1) | não | 0 |  | 1 = tem e-mail. |
| `has_fone` | tinyint(1) | não | 0 |  | 1 = tem telefone. |
| `has_doc` | tinyint(1) | não | 0 |  | 1 = tem documento. |
| `id_empresas` | int unsigned | não | 0 | FK empresas | Empresa dona do cadastro. Não é papel. |
| `createdBy` | int unsigned | não | 0 |  | Auditoria: quem criou (0 = sistema). |
| `createdAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando criou. |
| `updatedBy` | int unsigned | sim | NULL |  | Auditoria: quem alterou por último. |
| `updatedAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando alterou. |

Revisão:

- Papéis validados no backend (`services/cadastro/regrasCadastro.ts`); o banco não tem `CHECK`.
- Nunca é excluído.
- **Falta `numero`** e a marca de cadastro incompleto.
- `id_imagens` aceita nulo, diferente das outras FKs (padrão 0).

### visitas

Registro de cada visita de um visitante. Registros hoje: 0.

| Campo | Tipo | Nulo | Padrão | Chave | Papel |
| --- | --- | --- | --- | --- | --- |
| `id` | int unsigned | não | automático | PK | Número próprio do registro; nunca se perde. |
| `id_visitantes` | int unsigned | não | 0 | FK visitantes | Quem visitou. |
| `tempo_visita` | int unsigned | não | 0 |  | Duração da visita. |
| `saidaAt` | datetime | sim | NULL |  | Hora da saída. |
| `createdBy` | int unsigned | não | 0 |  | Auditoria: quem criou (0 = sistema). |
| `createdAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando criou. |
| `updatedBy` | int unsigned | sim | NULL |  | Auditoria: quem alterou por último. |
| `updatedAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando alterou. |

Revisão:

- Não participa do login.

## Nível 3: ligadas ao cadastro

### users

Acesso de um cadastro ao sistema, com as regras de bloqueio. Registros hoje: 0.

| Campo | Tipo | Nulo | Padrão | Chave | Papel |
| --- | --- | --- | --- | --- | --- |
| `id` | int unsigned | não | automático | PK | Número próprio do registro; nunca se perde. |
| `id_cadastros` | int unsigned | não | 0 | FK cadastros | Cadastro que recebe o acesso; define a empresa. |
| `is_actived` | tinyint(1) | não | 0 |  | 0 = sem acesso (novo ou bloqueado); 1 = ativo. |
| `createdBy` | int unsigned | não | 0 |  | Auditoria: quem criou (0 = sistema). |
| `createdAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando criou. |
| `updatedBy` | int unsigned | sim | NULL |  | Auditoria: quem alterou por último. |
| `updatedAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando alterou. |
| `arquivado` | tinyint(1) | não | 0 |  | 1 = arquivado (exclusão ou transferência); some das listagens. |
| `tentativas_falhas` | tinyint unsigned | não | 0 |  | Erros de senha seguidos. |
| `nivel_bloqueio` | tinyint unsigned | não | 0 |  | Bloqueios seguidos: 15 min, 1 h, resgate. |
| `tipo_bloqueio` | varchar(20) | não | '' |  | tentativas, ferias, administrador, inatividade; vazio = livre. |
| `bloqueado_de` | datetime | sim | NULL |  | Início do bloqueio. |
| `bloqueado_ate` | datetime | sim | NULL |  | Fim do bloqueio. |
| `motivo_bloqueio` | varchar(60) | não | '' |  | Motivo. |
| `ultimo_login` | datetime | sim | NULL |  | Último acesso com sucesso. |

Revisão:

- `id_cadastros` **não é único no banco** (só o repository confere).
- A empresa vem do cadastro; não há `id_empresas` próprio.

### emails

E-mails do cadastro. Registros hoje: 0.

| Campo | Tipo | Nulo | Padrão | Chave | Papel |
| --- | --- | --- | --- | --- | --- |
| `id` | int unsigned | não | automático | PK | Número próprio do registro; nunca se perde. |
| `id_cadastros` | int unsigned | não | 0 | FK cadastros | Cadastro ao qual pertence. |
| `createdBy` | int unsigned | não | 0 |  | Auditoria: quem criou (0 = sistema). |
| `createdAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando criou. |
| `updatedBy` | int unsigned | sim | NULL |  | Auditoria: quem alterou por último. |
| `updatedAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando alterou. |
| `email` | varchar(120) | não | - |  | E-mail principal. |
| `email_resgate` | varchar(120) | sim | NULL |  | Segundo e-mail, para recuperar o acesso. |

Revisão:

- Repetido na mesma empresa: grava e devolve `avisos`.

### fones

Telefones do cadastro, só números com o código do país. Registros hoje: 0.

| Campo | Tipo | Nulo | Padrão | Chave | Papel |
| --- | --- | --- | --- | --- | --- |
| `id` | int unsigned | não | automático | PK | Número próprio do registro; nunca se perde. |
| `id_cadastros` | int unsigned | não | 0 | FK cadastros | Cadastro ao qual pertence. |
| `createdBy` | int unsigned | não | 0 |  | Auditoria: quem criou (0 = sistema). |
| `createdAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando criou. |
| `updatedBy` | int unsigned | sim | NULL |  | Auditoria: quem alterou por último. |
| `updatedAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando alterou. |
| `tem_whatsapp` | tinyint(1) | não | 0 |  | 1 = o celular tem WhatsApp. |
| `fone_fixo` | varchar(15) | sim | NULL |  | Telefone fixo. |
| `fone_celular` | varchar(15) | sim | NULL |  | Celular. |
| `fone_contacto` | varchar(15) | sim | NULL |  | Telefone de contato. |

Revisão:

- Repetido na mesma empresa: grava e devolve `avisos`.

### docs

Documentos do cadastro. Registros hoje: 0.

| Campo | Tipo | Nulo | Padrão | Chave | Papel |
| --- | --- | --- | --- | --- | --- |
| `id` | int unsigned | não | automático | PK | Número próprio do registro; nunca se perde. |
| `id_cadastros` | int unsigned | não | 0 | FK cadastros | Cadastro ao qual pertence. |
| `inscr_estadual` | varchar(20) | sim | NULL |  | Inscrição estadual. |
| `inscr_municipal` | varchar(20) | sim | NULL |  | Inscrição municipal. |
| `createdBy` | int unsigned | não | 0 |  | Auditoria: quem criou (0 = sistema). |
| `createdAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando criou. |
| `updatedAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando alterou. |
| `updatedBy` | int unsigned | sim | NULL |  | Auditoria: quem alterou por último. |
| `cpf` | varchar(14) | sim | NULL |  | CPF. |
| `cnpj` | varchar(18) | sim | NULL |  | CNPJ. |

Revisão:

- Repetido na mesma empresa: recusa (409) dizendo de quem é.

## Nível 4: ligadas ao usuário

### chaves

Login: empresa, identificador, senha e PIN. Registros hoje: 0.

| Campo | Tipo | Nulo | Padrão | Chave | Papel |
| --- | --- | --- | --- | --- | --- |
| `id` | int unsigned | não | automático | PK | Número próprio do registro; nunca se perde. |
| `id_users` | int unsigned | não | 0 | FK users | Dono do login. |
| `identificador` | varchar(60) | não | - | único composto | Nome de acesso (mínimo 3). |
| `ativo` | tinyint(1) | não | 1 |  | 1 = login válido. |
| `createdBy` | int unsigned | não | 0 |  | Auditoria: quem criou (0 = sistema). |
| `createdAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando criou. |
| `updatedBy` | int unsigned | sim | NULL |  | Auditoria: quem alterou por último. |
| `updatedAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando alterou. |
| `pin_hash` | varchar(255) | não | '' |  | PIN cifrado; vazio = sem PIN. |
| `psw_hash` | varchar(255) | não | - |  | Senha cifrada. |
| `id_empresas` | int unsigned | não | 0 | FK empresas, único composto | Empresa escolhida na tela de login. |

Revisão:

- Único por (`id_empresas`, `identificador`).
- A empresa da chave tem de ser a do cadastro do usuário (conferido ao gravar e no login).

### logins

Histórico de entradas e saídas. Registros hoje: 0.

| Campo | Tipo | Nulo | Padrão | Chave | Papel |
| --- | --- | --- | --- | --- | --- |
| `id` | int unsigned | não | automático | PK | Número próprio do registro; nunca se perde. |
| `id_users` | int unsigned | não | 0 | FK users | Usuário ao qual pertence. |
| `dt_login` | datetime | sim | NULL |  | Entrada. |
| `dt_logout` | datetime | sim | NULL |  | Saída. |
| `tt_minutos` | int unsigned | não | 0 |  | Minutos de uso. |
| `createdBy` | int unsigned | não | 0 |  | Auditoria: quem criou (0 = sistema). |
| `createdAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando criou. |
| `updatedBy` | int unsigned | sim | NULL |  | Auditoria: quem alterou por último. |
| `updatedAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando alterou. |

### acessos

Permissões do usuário por módulo. Registros hoje: 0.

| Campo | Tipo | Nulo | Padrão | Chave | Papel |
| --- | --- | --- | --- | --- | --- |
| `id` | int unsigned | não | automático | PK | Número próprio do registro; nunca se perde. |
| `id_users` | int unsigned | não | 0 | FK users | Usuário ao qual pertence. |
| `permissoes` | json | sim | NULL |  | Lista: módulo, cargo, ação, cor e nível. |
| `createdBy` | int unsigned | não | 0 |  | Auditoria: quem criou (0 = sistema). |
| `createdAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando criou. |
| `updatedBy` | int unsigned | sim | NULL |  | Auditoria: quem alterou por último. |
| `updatedAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando alterou. |

Revisão:

- O login ainda não lê esta tabela.
- Não é preciso para entrar; será para liberar módulos.

## Nível 5: resgate

### pergsresps

Três perguntas e respostas para recuperar o acesso. Registros hoje: 0.

| Campo | Tipo | Nulo | Padrão | Chave | Papel |
| --- | --- | --- | --- | --- | --- |
| `id` | int unsigned | não | automático | PK | Número próprio do registro; nunca se perde. |
| `id_chaves` | int unsigned | não | 0 | FK chaves | Login ao qual pertencem. |
| `pergunta1` | varchar(120) | não | - |  | Pergunta 1. |
| `resposta1` | varchar(120) | não | - |  | Resposta 1. |
| `pergunta2` | varchar(120) | não | - |  | Pergunta 2. |
| `resposta2` | varchar(120) | não | - |  | Resposta 2. |
| `pergunta3` | varchar(120) | não | - |  | Pergunta 3. |
| `resposta3` | varchar(120) | não | - |  | Resposta 3. |
| `createdBy` | int unsigned | não | 0 |  | Auditoria: quem criou (0 = sistema). |
| `createdAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando criou. |
| `updatedBy` | int unsigned | sim | NULL |  | Auditoria: quem alterou por último. |
| `updatedAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando alterou. |

Revisão:

- Resgate ainda não implementado.
- Conferir se as respostas são gravadas cifradas antes de usar.

## Apoio: usadas pelas demais

### pessoas

Tipo de pessoa (PF/PJ). Registros hoje: 3.

| Campo | Tipo | Nulo | Padrão | Chave | Papel |
| --- | --- | --- | --- | --- | --- |
| `id` | int unsigned | não | automático | PK | Número próprio do registro; nunca se perde. |
| `sigla` | varchar(5) | não | - | único composto | PF ou PJ. |
| `createdBy` | int unsigned | não | 0 |  | Auditoria: quem criou (0 = sistema). |
| `createdAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando criou. |
| `updatedBy` | int unsigned | sim | NULL |  | Auditoria: quem alterou por último. |
| `updatedAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando alterou. |
| `nome` | varchar(60) | não | - | único composto | Pessoa física ou jurídica. |

### estados

Estados. Registros hoje: 28.

| Campo | Tipo | Nulo | Padrão | Chave | Papel |
| --- | --- | --- | --- | --- | --- |
| `id` | int unsigned | não | automático | PK | Número próprio do registro; nunca se perde. |
| `nome` | varchar(60) | não | - | único composto | Nome. |
| `prefixo` | varchar(5) | não | - | único composto | Sigla (UF). |
| `createdBy` | int unsigned | não | 0 |  | Auditoria: quem criou (0 = sistema). |
| `createdAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando criou. |
| `updatedBy` | int unsigned | sim | NULL |  | Auditoria: quem alterou por último. |
| `updatedAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando alterou. |

### cidades

Cidades por estado. Registros hoje: 5563.

| Campo | Tipo | Nulo | Padrão | Chave | Papel |
| --- | --- | --- | --- | --- | --- |
| `id` | int unsigned | não | automático | PK | Número próprio do registro; nunca se perde. |
| `id_estados` | int unsigned | não | - | FK estados, único composto | Estado da cidade. |
| `nome` | varchar(120) | não | - | único composto | Nome. |
| `createdBy` | int unsigned | não | 0 |  | Auditoria: quem criou (0 = sistema). |
| `createdAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando criou. |
| `updatedBy` | int unsigned | sim | NULL |  | Auditoria: quem alterou por último. |
| `updatedAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando alterou. |

Revisão:

- `id_estados` sem padrão 0.

### imagens

Imagens do sistema. Registros hoje: 258.

| Campo | Tipo | Nulo | Padrão | Chave | Papel |
| --- | --- | --- | --- | --- | --- |
| `id` | int unsigned | não | automático | PK | Número próprio do registro; nunca se perde. |
| `nome` | varchar(180) | não | - | único | Nome. |
| `tipo` | varchar(30) | não | - |  | Categoria pelo prefixo. |
| `path_origem` | varchar(255) | sim | NULL |  | Pasta de origem. |
| `public_url` | varchar(255) | sim | NULL |  | Endereço público. |
| `svg` | longtext | não | - |  | Conteúdo da imagem. |
| `createdBy` | int unsigned | não | 0 |  | Auditoria: quem criou (0 = sistema). |
| `createdAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando criou. |
| `updatedBy` | int unsigned | sim | NULL |  | Auditoria: quem alterou por último. |
| `updatedAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando alterou. |
| `path_dest` | varchar(255) | sim | NULL |  | Pasta de destino. |

### midias

Tipos de mídia do carrossel. Registros hoje: 3.

| Campo | Tipo | Nulo | Padrão | Chave | Papel |
| --- | --- | --- | --- | --- | --- |
| `id` | int unsigned | não | automático | PK | Número próprio do registro; nunca se perde. |
| `nome` | varchar(40) | não | - | único | Nome. |
| `createdBy` | int unsigned | não | 0 |  | Auditoria: quem criou (0 = sistema). |
| `createdAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando criou. |
| `updatedBy` | int unsigned | sim | NULL |  | Auditoria: quem alterou por último. |
| `updatedAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando alterou. |

Revisão:

- Sem linha `id = 0`, por decisão.

### modulos

Módulos (setores) do sistema. Registros hoje: 8.

| Campo | Tipo | Nulo | Padrão | Chave | Papel |
| --- | --- | --- | --- | --- | --- |
| `id` | int unsigned | não | automático | PK | Número próprio do registro; nunca se perde. |
| `nome` | varchar(30) | não | - | único | Nome. |
| `createdBy` | int unsigned | não | 0 |  | Auditoria: quem criou (0 = sistema). |
| `createdAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando criou. |
| `updatedBy` | int unsigned | sim | NULL |  | Auditoria: quem alterou por último. |
| `updatedAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando alterou. |

### cargos

Cargos. Registros hoje: 5.

| Campo | Tipo | Nulo | Padrão | Chave | Papel |
| --- | --- | --- | --- | --- | --- |
| `id` | int unsigned | não | automático | PK | Número próprio do registro; nunca se perde. |
| `nome` | varchar(25) | não | - | único | Nome. |
| `createdBy` | int unsigned | não | 0 |  | Auditoria: quem criou (0 = sistema). |
| `createdAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando criou. |
| `updatedBy` | int unsigned | sim | NULL |  | Auditoria: quem alterou por último. |
| `updatedAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando alterou. |

### acoes

Níveis de acesso. Registros hoje: 5.

| Campo | Tipo | Nulo | Padrão | Chave | Papel |
| --- | --- | --- | --- | --- | --- |
| `id` | int unsigned | não | automático | PK | Número próprio do registro; nunca se perde. |
| `nome` | varchar(55) | não | - | único | Nome. |
| `abrev` | varchar(25) | não | - | único | Abreviação das ações. |
| `cor` | varchar(20) | não | - |  | Cor do nível. |
| `nivel` | tinyint unsigned | não | - | único | Grau (1 a 5). |
| `createdBy` | int unsigned | não | 0 |  | Auditoria: quem criou (0 = sistema). |
| `createdAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando criou. |
| `updatedBy` | int unsigned | sim | NULL |  | Auditoria: quem alterou por último. |
| `updatedAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando alterou. |

### perguntas

Perguntas disponíveis para o resgate. Registros hoje: 40.

| Campo | Tipo | Nulo | Padrão | Chave | Papel |
| --- | --- | --- | --- | --- | --- |
| `id` | int unsigned | não | automático | PK | Número próprio do registro; nunca se perde. |
| `nome` | varchar(255) | não | - | único | Texto da pergunta. |
| `createdBy` | int unsigned | não | 0 |  | Auditoria: quem criou (0 = sistema). |
| `createdAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando criou. |
| `updatedBy` | int unsigned | sim | NULL |  | Auditoria: quem alterou por último. |
| `updatedAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando alterou. |

### servicos

Serviços. Registros hoje: 8.

| Campo | Tipo | Nulo | Padrão | Chave | Papel |
| --- | --- | --- | --- | --- | --- |
| `id` | int unsigned | não | automático | PK | Número próprio do registro; nunca se perde. |
| `nome` | varchar(100) | não | - | único | Nome. |
| `createdBy` | int unsigned | não | 0 |  | Auditoria: quem criou (0 = sistema). |
| `createdAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando criou. |
| `updatedBy` | int unsigned | sim | NULL |  | Auditoria: quem alterou por último. |
| `updatedAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando alterou. |

### grpservicos

Grupos de cada serviço. Registros hoje: 110.

| Campo | Tipo | Nulo | Padrão | Chave | Papel |
| --- | --- | --- | --- | --- | --- |
| `id` | int unsigned | não | automático | PK | Número próprio do registro; nunca se perde. |
| `id_servicos` | int unsigned | não | - | FK servicos, único composto | Serviço do grupo. |
| `nome` | varchar(150) | não | - | único composto | Nome. |
| `createdBy` | int unsigned | não | 0 |  | Auditoria: quem criou (0 = sistema). |
| `createdAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando criou. |
| `updatedBy` | int unsigned | sim | NULL |  | Auditoria: quem alterou por último. |
| `updatedAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando alterou. |

Revisão:

- `id_servicos` sem padrão 0.

### arquivados

Rastro de exclusões e transferências; não se apaga. Registros hoje: 0.

| Campo | Tipo | Nulo | Padrão | Chave | Papel |
| --- | --- | --- | --- | --- | --- |
| `id` | int unsigned | não | automático | PK | Número próprio do registro; nunca se perde. |
| `tab_origem` | varchar(30) | não | - |  | Tabela de origem. |
| `id_origem` | int unsigned | não | 0 |  | Registro de origem. |
| `dataorigem` | datetime | sim | NULL |  | Criação do original. |
| `id_destino` | int unsigned | não | 0 |  | Registro de destino (0 = exclusão). |
| `tab_destino` | varchar(30) | não | '' |  | Tabela de destino. |
| `motivo` | varchar(30) | não | '' |  | Justificativa. |
| `id_users` | int unsigned | não | 0 |  | Quem executou (sem FK). |
| `nomeusers` | varchar(60) | não | '' |  | Nome de quem executou. |
| `createdBy` | int unsigned | não | 0 |  | Auditoria: quem criou (0 = sistema). |
| `createdAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando criou. |
| `updatedBy` | int unsigned | sim | NULL |  | Auditoria: quem alterou por último. |
| `updatedAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando alterou. |

Revisão:

- Não guarda `id_empresas`; a empresa vem do registro de origem.

### systables

Controle da verificação das tabelas do sistema. Registros hoje: 30.

| Campo | Tipo | Nulo | Padrão | Chave | Papel |
| --- | --- | --- | --- | --- | --- |
| `id` | int unsigned | não | automático | PK | Número próprio do registro; nunca se perde. |
| `nome` | varchar(60) | não | - | único | Nome da tabela. |
| `chkdb` | tinyint unsigned | não | 0 |  | Resultado da checagem. |
| `numberregs` | int unsigned | não | 0 |  | Quantidade de registros. |
| `createdBy` | int unsigned | não | 0 |  | Auditoria: quem criou (0 = sistema). |
| `createdAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando criou. |
| `updatedBy` | int unsigned | sim | NULL |  | Auditoria: quem alterou por último. |
| `updatedAt` | datetime | sim | CURRENT_TIMESTAMP |  | Auditoria: quando alterou. |

## Fora do sistema atual

Tabelas que existem no banco e não estão em `config/db.ts` (o código não as carrega). Todas com zero registros. Não apagar sem aprovação.

| Tabela | Registros | Campos |
| --- | --- | --- |
| `agendas` | 0 | id (int unsigned), id_fones (int unsigned), id_consumidores (int unsigned), id_clientes (int unsigned), id_fornecedores (int unsigned), id_funcionarios (int unsigned), id_cadastros (int unsigned), createBy (int unsigned), createdAt (datetime), updatedBy (int unsigned), updatedAt (datetime) |
| `codsegs` | 0 | id (int unsigned), id_user (int unsigned), codseg (varchar(255)), createdBy (int unsigned), createdAt (datetime), updatedBy (int unsigned), updatedAt (datetime) |
| `cores` | 0 | id (int), marca (varchar(45)), usa (tinyint), col_alfa (char(3)), col_nr (char(3)), cod_fabr (varchar(10)), rgb (varchar(13)), rgbhex (varchar(7)), arq_img (blob), saldo_stq (int), qddmin_stq (int), createBy (int unsigned), createAt (datetime), updateBy (int unsigned), updateAt (datetime) |
| `mat_utilizado` | 0 | id (int unsigned), nome (varchar(70)), createBy (int unsigned), createAt (datetime), updateBy (int unsigned), updateAt (datetime) |
| `materiais` | 0 | id (int unsigned), nome (varchar(70)), createBy (int unsigned), createAt (datetime), updateBy (int unsigned), updateAt (datetime) |
| `oservicos` | 0 | id (int unsigned), id_users (int unsigned), id_clientes (int unsigned), id_consumidores (int unsigned), dtpedido (datetime), dtdesign (datetime), dtaprovado (datetime), dtproducao (datetime), dtacabamento (datetime), dtexpedicao (datetime), dtentregue (datetime), dtpagamento (datetime), obs (mediumtext), vlrttos (double), vlracordado (double), concluido (tinyint), createBy (int unsigned), createAt (datetime), updateBy (int unsigned), updateAt (timestamp) |
| `prc_material` | 0 | id (int unsigned), nome (varchar(150)), fabr_fornec (varchar(45)), unidade (varchar(45)), valorunidade (double), caixa (varchar(45)), valorcaixa (double), createBy (int unsigned), createAt (datetime), updateBy (int unsigned), updateAt (datetime), id_materiais (varchar(45)) |
| `prevsoes` | 0 | id (int unsigned), id_oservicos (int unsigned), dia_hora (datetime), ativo (tinyint), createBy (int unsigned), createAt (datetime), updateBy (int unsigned), updateAt (datetime) |
| `resgates` | 0 | id (int unsigned), id_acessos (int), orig_cad (varchar(45)), orig_nome (varchar(45)), cad_codsegs (varchar(45)), cad_docs_cpf (varchar(20)), cad_mails_mail (varchar(200)), cad_mails_mailresg (varchar(200)), cad_fones_fonec (varchar(20)), cad_fones_fonez (varchar(20)), cad_perguntas_perg1 (varchar(100)), cad_perguntas_resp1 (varchar(100)), cad_perguntas_perg2 (varchar(100)), cad_perguntas_resp2 (varchar(100)), cad_perguntas_perg3 (varchar(100)), cad_perguntas_resp3 (varchar(100)), aces_pseud (varchar(45)), aces_id_modulos (int), aces_id_niveis_users (int), descrnivel_user (varchar(100)), pseud_acess (varchar(45)), mail_acess (varchar(200)), fonec_acess (varchar(20)), psw_acess (varchar(20)), pin_num_acess (int), pin_char_acess (varchar(20)), createBy (int), createAt (datetime), updateBy (int), updateAt (datetime) |
| `respostas` | 0 | id (int unsigned), id_users (int unsigned), id_funcionarios (int unsigned), id_consumidor (int unsigned), id_clientes (int unsigned), id_fornecedores (int unsigned), perg1 (varchar(100)), perg2 (varchar(100)), perg3 (varchar(100)), resp1 (varchar(100)), resp2 (varchar(100)), resp3 (varchar(100)), createdBy (int unsigned), createdAt (datetime), updatedBy (int unsigned), updatedAt (datetime) |
| `tabelas` | 0 | id (int unsigned), name (varchar(45)), createBy (int unsigned), createAt (datetime), updateBy (int unsigned), updateAt (datetime) |
| `tabprecos` | 0 | id (int unsigned), nome (varchar(150)), createBy (int unsigned), createAt (datetime), updateBy (int unsigned), updateAt (datetime) |
| `tb_bastidor` | 0 | id (int), data_inc (datetime), data_alt (timestamp), descricao (varchar(200)), img_bastidor (blob), maq_cab (int), larg_util (decimal(10,0)), larg_prod (decimal(10,0)), aut_util (decimal(10,0)), aut_prod (decimal(10,0)), area_corte (decimal(10,0)), area_prod (decimal(10,0)) |
| `tb_cronometro` | 0 | id (int), data_inc (varchar(45)), data_alt (varchar(45)), previsto (varchar(20)) |
| `tb_itensos` | 0 | id (int unsigned), id_oservicos (int), id_servicos (int unsigned), nritem (int unsigned), detalhes (mediumtext), quantidade (int), atura (decimal(10,0)), largura (decimal(10,0)), id_local (int unsigned), arq_img_serviço (blob), id_panorama (int unsigned), id_bastidor (int unsigned), id_status (int unsigned), createBy (int unsigned), createAt (datetime), updateBy (int unsigned), updateAt (datetime) |
| `tb_lista_linha` | 0 | id (int), data_inc (varchar(45)), data_alt (timestamp), id_itensos (int), id_cores (int) |
| `tb_local` | 0 | id (int), descricao (varchar(100)), data_inc (datetime), data_alt (timestamp), id_tipo_objeto (int) |
| `tb_losa_recep` | 0 | id (int), data_inc (datetime), data_alt (timestamp), id_o_servico (int), situacao (varchar(45)), ativo (tinyint) |
| `tb_panorama` | 0 | id (int), data_inc (datetime), data_alt (timestamp), descricao (varchar(100)), arq_img_panorama (blob) |
| `tb_preco_servico` | 0 | id (int), data_inc (datetime), data_alt (timestamp), qdd_ponto (int), altura (decimal(10,0)), largura (decimal(10,0)), precoservico (double) |
| `tb_situacao` | 0 | id (int), data_inc (varchar(45)), data_alt (timestamp), id_itensos (int) |
| `tb_status` | 0 | id (int), data_inc (datetime), data_alt (timestamp), id_tipo_status (int) |
| `tb_tipo_objeto` | 0 | id (int), data_inc (datetime), data_alt (timestamp), objeto (varchar(45)) |
| `tb_tipo_servico` | 0 | id (int), data_inc (datetime), data_alt (timestamp), descricao (varchar(60)) |
| `tb_tipo_status` | 0 | id (int), data_inc (datetime), data_alt (timestamp), tipo (varchar(50)) |
