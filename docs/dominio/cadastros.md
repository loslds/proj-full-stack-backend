# Domínio: Cadastros e papéis

Status (2026-11-13): captura do dono concluída; **grill em andamento** (começa por aqui). `✔` = decisão do dono; `?` = lacuna para o grill; `[código]` = verificado no código.

Ordem de implementação decidida pelo dono: **primeiro o cadastramento, depois login e acesso** ([login-e-acesso.md](login-e-acesso.md)).

## Papéis de pessoa

- **Consumidor** ✔: pede orçamento e, depois, serviço; no futuro consulta o serviço prestado. Cadastro mínimo: **nome e telefone**. Não tem tipo de pessoa (PF/PJ) nem documento ao ser criado. Reconfirmado em 2026-11-26 (substitui "nome e CPF" de 2026-11-24): a empresa precisa do telefone para tirar dúvidas, pedir aprovação e avisar que o serviço está pronto para retirada.
- **Cliente** ✔: volta várias vezes. Vira Cliente quem aceita e preenche o cadastro de cliente (endereço, documento CPF ou CNPJ, e-mail…).
- **Fornecedor** ✔: fornece material e/ou presta serviço à empresa. Mesmos requisitos de cadastro do Cliente.
- **Funcionário** ✔: trabalha na empresa; pode ou não ter acesso ao sistema.
- **Usuário** ✔: papel de **qualquer cadastro que obtém acesso** ao sistema (Funcionário, Cliente, Fornecedor…), não só de Funcionário. Tem permissão por ação ([login-e-acesso.md](login-e-acesso.md)).
- **Visitante**: sem cadastro no MVP ([vitrine-visitante.md](vitrine-visitante.md)).

Um usuário, cliente, fornecedor ou consumidor pertence **a uma só empresa** (FK) ✔.

## Empresa como filtro ✔ (2026-11-26)

- Podem ser cadastradas quantas empresas se quiser, todas no **mesmo banco**.
- A execução do sistema é **filtrada pela empresa** (`id_empresas`), em cascata nas tabelas ligadas.
- `fones`, `docs`, `emails` e `users` ligam-se a `cadastros` (`id_cadastros`), e o cadastro pertence a uma empresa (ex.: `id_empresas` = 1 ou 21).
- A mesma pessoa pode ser usuária em uma empresa e/ou em outra.
- O cadastro **sem nenhum papel** é o da própria empresa (endereço e contatos), usado na impressão de OS, faturas e contas-correntes na Administração (fase futura).
- O `cadastros` **fica sempre ativo**, para servir de filtro; **quem manda é a entidade superior**.
- Bloqueio: grava-se **só na tabela da entidade bloqueada**, sem copiar para os dependentes; para saber se há bloqueio, pesquisa-se o id dela. [código] `empresas` ainda não tem campo de bloqueio. Decidido em 2026-11-26: bloqueio começa por `empresas` (a criar) e `users` (já existe); bloqueio nos papéis só quando houver necessidade. Bloquear a empresa impede que qualquer cadastro dela opere, sem afetar as outras.
- O `cadastros` **nunca é excluído** ✔ (2026-11-26): excluir um papel é arquivar na tabela dele. A pesquisa (ex.: por telefone) encontra o cadastro e mostra **mensagem dizendo se está ativo ou não**.
- [código] `GET /api/cadastros/localizar?id_empresas=&fone=&nome=&doc=` filtra a empresa e devolve `situacao` (ativo, bloqueado, arquivado) e `mensagem`.
- [código] (2026-11-26) Regras em `services/cadastro/regrasCadastro.ts`: empresa obrigatória e fixa; um cadastro sem papel por empresa; Cliente, Fornecedor e Funcionário combinam; Consumidor e Visitante ficam sozinhos (papel arquivado não conta; Visitante sozinho é escolha técnica `?`). Na exclusão o ponteiro do papel fica no cadastro; só a transferência o troca. `empresas.bloqueado` barra o login.

## Combinações de papéis ✔

- **Cliente, Fornecedor e Usuário combinam livremente**, em qualquer ordem e em qualquer combinação (os três ao mesmo tempo, ou dois quaisquer) ✔ (confirmado em 2026-11-18 e reconfirmado em 2026-11-26, o que substitui a nota de 2026-11-24 "um papel por vez"). Funcionário também pode ser Fornecedor e Cliente.
- **Consumidor** é **estágio**: não coexiste com outro papel. Só pode virar **Cliente ou Fornecedor** e, **depois disso**, acumular outros papéis. **Nunca volta a ser Consumidor** (o registro de consumidor fica arquivado).
- Mecanismo: **um único registro em `cadastros`** com várias colunas de papel preenchidas (`id_clientes` e `id_fornecedores` ao mesmo tempo). Mesmos dados; na Administração, uma **conta corrente por papel** ([administracao-e-config.md](administracao-e-config.md)).
- [código] `services/utility/cadastros/resolveCadastrosOrigem.ts` mostra só **um** papel por cadastro nos grids; falta listar todos.

## Nota fiscal para Consumidor ✔

- Dados fiscais só **no momento da emissão** da nota. Nesse momento o sistema pergunta o tipo de **Pessoa (PF ou PJ)**.
- Definido o tipo, os dados são gravados em `cadastros` e `docs` (CPF ou CNPJ) do mesmo cadastro, sem criar Cliente.
- [código] `consumidores.id_pessoas` hoje é **obrigatório** (`nullable: false`, FK `RESTRICT`, default 0). Isso conflita com esta regra: o Consumidor nasce sem tipo. Segue a convenção do dono: **`id = 0` é o valor padrão "não definido"** em todas as FKs (unsigned, sem bug de nulo e fácil de testar se existe vínculo). Consumidor nasce com `id_pessoas = 0`. [código] O seed de `pessoas` só tem PF e PJ, **sem linha `id = 0`**; com FK `RESTRICT` o MySQL recusaria o 0 (ver pergunta 17).

## Consumidor → Cliente ✔

> O mesmo fluxo vale para **Consumidor → Fornecedor** (troque Cliente por Fornecedor e `id_clientes` por `id_fornecedores`).
>
> Esse caminho é **raro**. Quem fornece serviço ou material à empresa é **Fornecedor**; o **Terceirizado** é o Fornecedor **parceiro** (empresa cadastrada para a empresa não deixar o cliente sem atendimento), com cadastro completo de Fornecedor e **conta corrente de prestação de serviço** na Administração ([administracao-e-config.md](administracao-e-config.md)). Um Consumidor que passe a fornecer, ou queira comprar da empresa com crédito de Fornecedor, segue o mesmo fluxo.

1. Só vira Cliente se aceitar; preenche o formulário de Cliente (local, CPF ou CNPJ escolhendo PF/PJ; o telefone já existe).
2. Cria-se o registro em `clientes`.
3. Em `cadastros`, o **mesmo registro** continua: `id_clientes` aponta o novo cliente e `id_consumidores` é **zerado**.
4. O registro em `consumidores` recebe uma **flag de arquivado** (não se apaga).
5. As telas e listagens de uso normal **escondem** arquivados; só o Config, quando o dono pede, **lista os arquivados**.

Como o cadastro é o mesmo, documentos, e-mails e telefones continuam ligados a ele: nenhuma transferência de OS se a OS apontar para o cadastro (ver `?` abaixo).

## Assistente de cadastro (modelo para todos os papéis) ✔

Primeira coisa ao instalar: cadastrar a **empresa**. O mesmo assistente (mesmos passos) vale para Cliente, Fornecedor, Funcionário e Consumidor.

1. **Empresa**: nome e **tipo de pessoa** (PF/PJ). Grava em `empresas`: `nome`, `fantasy` (nome fantasia/comercial), `id_pessoas`. Retorna sabendo o id da empresa.
2. **Sobre** (`formhlpemp`, `mediumtext`): texto "Sobre/Quem sou" (referências, objetivos, credenciais). Aparece ao clicar na **logo** no header.
3. **Endereço**: abre em `cadastros` um registro com `id_empresas` e campos limpos; o usuário informa endereço, complemento, bairro e CEP e continua (grava no registro aberto).
4. **Estado → Cidade**: dropdown de Estados (seed); ao escolher, filtra `cidades` por `id_estados`, só então libera o dropdown de Cidades; submete e atualiza `cadastros` (`id_cidades`).
5. **Logo (opcional)**: combobox "Deseja implementar uma logo?"; se sim, janela para pesquisar/selecionar a imagem. Ela substitui a logo nas páginas, listagens, formulários, relatórios e impressões quando logado.
6. **Documento**: PJ → CNPJ; PF → CPF; mais inscrição estadual e municipal. Grava em `docs`.
7. **Contatos**: telefone fixo, celular, contato e e-mail (e e-mail de resgate). Gravam em `fones` e `emails`.
8. **Flags** `has_doc`, `has_email`, `has_fone` em `cadastros` recebem 0/1 conforme o que foi informado.
9. **Antes de gravar**, o sistema pesquisa se já existe registro com o mesmo documento, telefone, celular e e-mail (nome, documento, telefone e e-mail iguais não podem coexistir na busca de um cadastro).

O que vem depois do contato (por exemplo, o primeiro usuário) o dono deixou **em aberto** para decidir no caminho.

## Importar ✔

**Importar** = preencher o formulário novo com dados de um cadastro existente e **editar o que for diferente**. Não é sincronização. Entre empresas do mesmo banco, o cadastro é **copiado** e o complemento ou número do local deve ser diferente (mesmo prédio, unidades diferentes). Cada cadastro tem `id_empresas`; **empresas não compartilham cadastros** ([multi-empresa-e-instalacao.md](multi-empresa-e-instalacao.md)).

## Verificado no código

- [código] `docs`, `emails` e `fones` ligam-se por `id_cadastros`. Unicidade por empresa em `services/cadastro/unicidade.ts` (2026-11-26): documento repetido recusa; e-mail e telefone repetidos devolvem `avisos`.
- [código] `cadastros`: uma FK por papel (empresas, visitantes, consumidores, clientes, fornecedores, funcionários), `id_cidades`, `id_imagens`, `endereco`, `complemento`, `bairro`, `cep`, `has_*`. **Sem coluna de número.** FKs com `default: 0`.
- [código] `consumidores` e `clientes` têm `id_empresas`, `id_pessoas`, `nome`, `fantasy`. **Sem campo de arquivamento** (só `users` e `chaves` têm flag de ativo).
- [código] `cidades` única por (`nome`, `id_estados`). `empresas` única por (`nome`, `fantasy`, `id_pessoas`). Tabela é `emails`, flag é `has_email`.
- [código] Filiais têm CNPJ próprio (raiz comum, sufixo e dígitos diferentes), e cada filial é uma empresa independente.

## Decisões do grill (2026-11-13) ✔

1. **Unicidade por empresa**: documento, e-mail e telefone podem repetir entre empresas do mesmo banco, **não** dentro da mesma empresa. Troca o `UNIQUE` global por regra por empresa (`id_empresas` nas tabelas ou chave composta via `cadastros`; escolher na implementação).
2. **Duplicidade na mesma empresa**: **documento bloqueia** (mostrando de quem é); **telefone e e-mail avisam** e deixam seguir; nome só sugere.
3. **Arquivado** ✔ (decidido em 2026-11-18), em **`consumidores`, `clientes`, `fornecedores` e `users`** (decidido em 2026-11-19), para os casos de **transferência** (vira outro papel) e de **exclusão** (o registro é arquivado em vez de deletado; nesse caso `id_destino` = 0 e `tab_destino` vazio em `arquivados`), com **um só campo**: `arquivado` `TINYINT(1)` default 0 (como `is_actived` e `has_*`; serve para filtrar rápido). **Não há `id_arquivados`**: a ligação com o histórico é `arquivados.tab_origem` + `arquivados.id_origem` (decidido em 2026-11-19), o que dispensa FK e a linha `id = 0`. Quem, quando e para onde foi o registro fica na tabela `arquivados` (item 7); **registro arquivado nunca é apagado** (é ele o histórico). O **backend** filtra arquivados por padrão (implementado em 2026-11-24: listagens e pesquisas dos repositórios e `/api/grid/*`; `GET /api/grid/<tabela>?arquivado=1` lista só os arquivados, para o Config). `findOne...ById`, busca por nome único e checagem de duplicidade **continuam vendo** os arquivados, de propósito. Para arquivar: `POST /api/arquivados/arquivar` (`{ tabela, id, tab_destino?, id_destino?, motivo? }`), que marca `arquivado = 1` e grava `arquivados` na mesma transação, depois de checar que o destino existe; sem destino é exclusão. `id_users` e `nomeusers` ficam 0 e vazio até haver token.
4. **OS aponta para o cadastro** (`id_cadastros`, que não muda) e guarda o papel usado à parte.

5. **Arquivar o Consumidor** serve só para **não deletar** o registro. Só se arquiva **depois de checado** que ele **virou Cliente**. Vale para qualquer registro **transferido (importado)** para outro papel (Cliente, Fornecedor etc.): o arquivado **mantém o id** (sem buraco de registro deletado na sequência) e **preserva o histórico**, para saber o que ocorreu.
6. **Desarquivar** só no **Config** e só para **reparar um erro** na mudança; exige **justificativa** (registrada: quem, quando, motivo).
7. **Rastro** ✔ (decidido em 2026-11-19): ao converter, o backend grava uma linha em **`arquivados`**, na **mesma transação** que arquiva a origem (na transferência, o `id_consumidores` do cadastro zera). Sem snapshot: a linha arquivada na origem é a cópia. Campos: `id`, `tab_origem`, `id_origem`, `dataorigem` (criação do registro original), `id_destino`, `tab_destino`, `motivo` (`varchar(30)`, justificativa da conversão ou do desarquivamento), `id_users` (número de quem executou, sem FK: o histórico não deve depender de o `users` continuar existindo), `nomeusers` (nome gravado como texto), `createdBy`, `createdAt`, `updatedBy`, `updatedAt` (os quatro de auditoria ficam, para listar e auditar). Só o backend grava; o frontend não envia.
8. **Flags `has_doc`, `has_email`, `has_fone`**: o **backend** as atualiza na **mesma transação** que grava documento ou contatos; o frontend nunca as envia.
9. **Assistente da empresa**: grava **passo a passo**, e o cadastro fica marcado **"incompleto"** até o fim, para o sistema **retomar** o assistente em vez de deixar registros órfãos.

10. **Duplicidade com ajuda**: se o documento já existe, o sistema mostra **o nome de quem tem** e oferece **reaproveitar esse cadastro** (acrescentando o papel, ex.: Fornecedor que vira também Cliente) em vez de só recusar.
11. **Validação no backend**: confere os **dígitos verificadores** de CPF e CNPJ e guarda **só os dígitos**; a formatação é só na tela (a busca por duplicata não erra por pontuação).
12. **Obrigatório por papel**: Consumidor = nome e telefone. Cliente e Fornecedor = documento, e-mail e endereço. Funcionário = igual a Cliente.
13. **Número do endereço**: nova coluna `numero` em `cadastros`, para a regra "complemento ou número diferente" funcionar.

14. **Endereço igual só avisa**; a regra "complemento ou número diferente" vale para **qualquer cadastro**.
15. **Telefone** guardado pelo backend **somente com números**, com o código do país e **sem o `+`** (ex.: `5562999991234`), em `varchar(15)`, para o mesmo número não entrar de dois jeitos (revisto em 2026-11-26; antes era E.164 com `libphonenumber-js`). [código] `helpers/telefone.ts`: 10 ou 11 dígitos recebem o `55`; número de outro país precisa do `+` ao digitar; texto inválido responde 400. `fones.tem_whatsapp` (0/1) vale para o `fone_celular` e volta a 0 quando não há celular.
16. **Assistente** = **componente único** parametrizado por papel (empresa, cliente, fornecedor, funcionário, consumidor); as telas `Cad*` atuais servem de base para listar e pesquisar.
17. **`formhlpemp`** em **texto simples**, limpo pelo backend antes de gravar. **Logo** por **upload**, com tipo e tamanho validados no servidor.

## Princípio de arquitetura (dono, 2026-11-13) ✔

**Todo processo é efetuado no servidor, para não sobrecarregar o cliente (frontend).** O frontend só apresenta e coleta; validação, busca de duplicidade, filtros (estado → cidade, arquivados), importação, cálculo das flags `has_*` e regras de papel rodam no **backend**. Registrado em [../regras-de-ouro.md](../regras-de-ouro.md).

## Lacunas abertas (grill, na ordem de prioridade)

1. ~~Arquivado, rastro, flags `has_*`, retomada do assistente~~ (decididos acima). Resta definir a **justificativa** do desarquivar (campo e tabela de auditoria) e como marcar **"incompleto"** (campo `status` do cadastro?).
5. ~~Mensagem da duplicata~~ (decisão 10).
6. Regra "complemento/número diferente": coluna `numero` decidida (13). Resta: vale só para o endereço da **empresa** ou qualquer cadastro? Endereço igual: recusa ou só avisa?
7. ~~Validação de documento~~ (decisão 11). Resta: telefone em formato internacional (`libphonenumber-js`, E.164) no backend?
8. ~~Obrigatoriedade~~ (decisão 12). Resta: obrigatório para a **empresa dona** (documento, endereço, logo opcional)?
10. ~~Padrão de `id_pessoas` do Consumidor~~ Pessoa é só o tipo PF/PJ (a `sigla` serve para listar nome + sigla). Decidido: o Consumidor **não tem tipo** até a emissão de nota fiscal ou virar Cliente (ver "Nota fiscal para Consumidor"). A entity já aceita 0 como padrão.
11. Assistente: **componente único** parametrizado por papel ou telas separadas (hoje há `Cad*` por domínio)? (Gravação passo a passo e retomada: decididos acima.)
12. `formhlpemp`: texto simples ou formatado? Sanitizar? Tamanho?
13. Logo: lista imagens do servidor ou faz upload? Tipos, tamanho, logo padrão, vale para outros papéis? Aparece antes do login?
14. Endereço: um só por cadastro ou vários (entrega)? CEP preenche automático (`cepRoutes`)? `cidades`: seed nacional ou parcial? Permitir cidade nova?
15. Importação: que campos copia (tudo, contato, endereço)? Guarda o cadastro de origem (rastro)?
16. ~~Usuário~~ ✔ é papel de qualquer cadastro com acesso. ✔ Consumidor vira só **Cliente ou Fornecedor**; **não vai direto a Funcionário** (o Funcionário já nasce com cadastro completo e pode também ser Fornecedor).
17. ✔ Convenção: `id = 0` é o padrão "não definido". [código] Falta garantir que a linha `id = 0` exista nas tabelas-pai (seed; `AUTO_INCREMENT` troca o 0 pelo próximo id, exige `NO_AUTO_VALUE_ON_ZERO`) ou que a FK não seja imposta. Verificar no banco real antes de mexer em `cadastros`.
18. Busca por telefone (Recepção): só na empresa A? Mostra nome completo de Usuário/Fornecedor? LGPD.
19. MEI: CPF **ou** CNPJ próprio, ou os dois? (O dono diz CPF; na prática o MEI costuma ter CNPJ.)
20. Matriz e filiais **não se ligam** ✔ (cada filial é uma empresa independente).
