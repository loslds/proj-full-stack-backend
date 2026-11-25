# Imagens do sistema

Descrição da dona do produto (2026-11-25).

## Regra

1. Se houver ZIP em `src/assets/arq_zip`, o sistema descompacta e grava os arquivos na tabela `imagens`, pelo processo definido.
2. Arquivo com nome fora do padrão é **recusado**: não entra na tabela, fica na **quarentena** e é mostrado.
3. Depois, o sistema baixa os arquivos da tabela para uma pasta `C:\imagens-sgv` em cada terminal, para repor arquivo corrompido ou faltando.
4. **Sem ZIP**, apenas baixa para a pasta os arquivos que estão na tabela.
5. **Futuro:** um atalho para o sistema buscar as imagens nesse diretório; e imprimir formulários com logos, painéis e botões, formando um "book" do sistema.

## Verificado no código (2026-11-25, `services/table/imagens.service.ts`)

- O processo roda a cada subida (`ensureSystemReady`), em 12 passos: ZIP → validação → quarentena → tabela → reconstrói `src/assets` a partir da tabela → copia para a pasta do terminal. Os itens 1, 2 e 4 correspondem ao código; no item 2 a lista é mostrada no console.
- `config/systemPaths.ts` grava em **`C:/imagens-sgb`** (desde o commit de 2026-06-09); as mensagens e a regra dizem `sgv`. A pasta `C:\imagens-sgv` ainda existe, com arquivos de 2026-11-19.
- A pasta é a da máquina onde o **backend** roda; terminais em outras máquinas não recebem os arquivos.
- O passo 4 esvazia `src/assets/img`; os passos 10 e 11 esvaziam as pastas operacionais antes de regravar. Arquivo que só exista nessas pastas é apagado.
