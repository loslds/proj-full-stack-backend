# Verificação do sistema na inicialização

Regra da dona do produto (2026-11-25).

## Regra

1. Ao iniciar, o sistema percorre a **lista de tabelas necessárias** (`services/table/tables.ts`) e verifica cada uma e seus registros.
2. Tabela **com seed e sem registro**: o sistema insere o seed. As demais **ficam vazias**.
3. Grava em **`systables`** todas as tabelas e a **quantidade de registros** de cada uma.
4. **`chkdb`** de cada tabela: `false` se houve erro, `true` se está tudo correto.
5. Ao terminar o checkup, mostra o resultado no **console do backend**.
6. Ao abrir o **frontend**, mostra o que ocorreu, com os detalhes.
7. **O sistema só é liberado se passar no checkup.** Com qualquer erro, ele não funciona até ser consertado: a tabela, a entrada de registros ou a programação de criação e inserção.

**Complemento (2026-11-25):** o projeto está em desenvolvimento, e é pelo **Config** que se vê no sistema o que deu errado. Com erro no checkup, o Config continua acessível, com o relatório; o restante do sistema é que fica bloqueado (leitura desta regra a confirmar com a dona).

## Estado no código (lido em 2026-11-25)

| Item | Situação |
| --- | --- |
| 1 | ✅ `ensureSystemReady` e `checkTables` |
| 2 | ⚠️ seed só quando a tabela está vazia (`imagens` roda sempre); `linhaZero.ts` insere a linha `id = 0` em tabelas que ficariam vazias |
| 3 | ✅ `systablesService.sync` grava nome e quantidade |
| 4 | ❌ `chkdb` indica só se a tabela existe; erros de criação ou seed não o afetam |
| 5 | ⚠️ o console lista as contagens e as etapas com erro; não há resumo final de aprovado ou reprovado |
| 6 | ⚠️ (2026-12-10) a Home nova (`useVerificacao.ts`) consulta `/api/system/health` e bloqueia o uso se o servidor não responder ou faltar tabela; mostra os problemas e "Verificar de novo". Com erro, só o Config abre, com a chave-master. Falta o relatório detalhado e considerar o `chkdb` por tabela |
| 7 | ❌ o servidor sobe mesmo com erros ("Health check apenas informativo"); nenhuma rota é bloqueada |

Atenção: com `synchronize: true`, as tabelas são criadas pelas entidades antes dos services; erros no `create()` de um service ficam escondidos.

## Frontend (revisado em 2026-11-25, branch nova-ui, só leitura)

- Já existe: `Home.tsx` consulta `/api/system/health` e mostra o modal de checagem (`CardCheckingSystema`), além dos avisos de sistema não iniciado e inoperante.
- `chkdb` na Home vem de `initialized`, que só vira verdadeiro por `/api/system/init`; a Home não chama essa rota.
- Chamadas a rotas inexistentes: `/api/db/init`, `/api/db/sync-systables`, `/install/*`.
- Com `chkdb` falso a Home nega os módulos, inclusive o Config.
- Utilitários do Config (Checkout, Seeds etc.) só mostram o nome escolhido; não executam.

## Pronto quando

- Um erro provocado em uma tabela deixa o `chkdb` dela `false`, aparece no console e na tela, e o sistema recusa o uso.
- Corrigido o erro, a nova checagem libera o sistema.

## Liberação da entrada (dona, 2026-11-25)

- O sistema **não libera a entrada enquanto faltarem os dados obrigatórios**, mesmo com o checkup do banco aprovado: primeiro a **empresa**, depois o **funcionário**, depois o **usuário**. Nesse estado, a negação é esperada.
- Para fazer essa instalação existe a **chave master**: com ela se acessa o **Config** e se cria a empresa.
- O **comprador ou locatário recebe uma chave**, que o sistema pede para fazer a instalação.
- A confirmar: se a chave do comprador é a própria master ou outra; se ela vale uma vez, tem prazo, e quem a gera.
- Código lido: com `chkdb` falso, a `Home` nega os módulos mesmo com a master ativa (não testado).

## Entrega do sistema (dona, 2026-11-25)

Vale depois de o sistema estar terminado, sem novas tabelas a instalar, e em funcionamento.

1. O checkup do banco **só libera com a chave** entregue na aquisição.
2. A chave libera apenas o **pacote das primeiras entradas**, com um **login master**.
3. Esse pacote apresenta as páginas disponíveis para um **usuário administrativo** começar a trabalhar.
4. O administrativo **dá senhas e níveis** aos seus usuários e os coloca para trabalhar.

A confirmar: quais páginas formam o pacote; se o login master é a pessoa administrativa ou serve para criá-la; se a chave deixa de valer depois do primeiro administrativo; se é a mesma master do desenvolvimento.

## Quem usa a chave e os acessos (dona, 2026-11-25)

- A chave é **somente do administrador**, responsável por ver se há algo errado, para mudar ou gerir.
- Os demais usam o acesso aos **módulos de trabalho**, cada um no seu departamento (setor), com **5 acessos de uso**.
- Confirmado: **não há limite de usuários**; os 5 acessos são **5 níveis distintos** (tabela `acoes`: 1 visualização; 2 + listagem; 3 + inclusão; 4 + alteração; 5 + exclusão).
- Confirmado: um usuário pode ter acesso a **diversos** módulos (de 1 a vários), conforme a sua capacidade no setor. O código já comporta: `acessos` tem uma linha por usuário e a lista `permissoes` (`modulo`, `cargo`, `acao`, `cor`, `nivel`).
- A confirmar: se o Config é só do administrador.
