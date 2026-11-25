# Carrossel da Home

Decisões da dona do produto (2026-11-24) para o conteúdo de apresentação da Home. **Tabela e CRUD criados no backend em 2026-11-24 (só compilados, ainda não executados); upload e sorteio ainda não.** O frontend já tem o componente `CarrosselBanner` com imagens temporárias (ver `proj-full-stack-frontend/docs/layout-padrao.md`).

## Decisões

1. **Tabela própria**, separada de `imagens` (que guarda os ícones e SVGs do sistema). Nome: **`slides`** (criada em 2026-11-24: `src/use-cases/slide/`, `services/table/slides.service.ts`, rota `/api/slides`).
2. **Imagens e vídeos** na mesma tabela, campo `tipo` (`imagem` ou `video`).
3. **Cada item dura no máximo 15 segundos** na apresentação, tanto imagem quanto vídeo. Vídeo mais longo é cortado na apresentação ou recusado no upload (a definir).
4. **Vídeo vertical** (9:16, como os do TikTok) com a **imagem ao lado** e a **descrição do objeto**. O item mostra o vídeo e, ao lado, a imagem e o texto de descrição.
5. **Origem dos arquivos:** o vídeo é arquivo próprio (`.mp4` original da dona), guardado em pasta e servido pelo backend. Sem embed do TikTok (script e rastreio de terceiros, dependência de internet).
6. **Upload pelo Config**, por empresa (`id_empresas`), com nome de arquivo no padrão `img_def_carrocel`.
7. **Sorteio no backend:** ao entrar no sistema, o backend devolve uma lista embaralhada de itens ativos; o frontend gira entre eles.

## Campos (implementados em 2026-11-24)

| Campo | Uso |
| --- | --- |
| `id` | chave |
| `id_empresas` | dona do item (`0` = padrão do sistema). Sem FK por enquanto: as tabelas-pai ainda não têm a linha `id = 0` |
| `tipo` | `imagem` ou `video` |
| `nome` | identifica o slide no Config |
| `arquivo`, `public_url` | arquivo principal (imagem, ou vídeo) |
| `arquivo_apoio`, `public_url_apoio` | imagem que fica ao lado do vídeo (opcional) |
| `descricao` | texto sobre o objeto |
| `duracao_s` | tempo de exibição, 1 a 15 (validado no DTO; padrão 15) |
| `ativo` | desativa sem apagar |
| `createdBy/At`, `updatedBy/At` | padrão das tabelas |

## Tabela `midias` (formato do slide)

Criada em 2026-11-25: `src/use-cases/midia/`, `services/table/midias.service.ts` e `seed/midias.seed.ts`, rota `/api/midias`. Campos: `id`, `nome` (único) e auditoria. Ids fixos: `1` Vídeo, `2` Imagem, `3` Vídeo e Imagem. Sem linha `0` (decisão da dona, 2026-11-25).

**Combinado, ainda não implementado:** em `slides`, `id_midias` substitui o campo `tipo`; os arquivos passam a se chamar pelo conteúdo (proposta: `arquivo_video`, `url_video`, `arquivo_imagem`, `url_imagem`). A dona vai desenhar `slides_rascunho` no Workbench para conferência.

## Estado

Feito: tabela, CRUD e pesquisa (`GET /api/slides/search?id_empresas=&tipo=&ativo=&nome=`). **Falta:** upload pelo Config, endpoint de sorteio, pasta de arquivos, e o frontend ler daqui.

## Perguntas em aberto

- Sorteio a cada carga da Home ou uma vez por sessão de login?
- Quantos itens por vez (sugestão: 5 a 8)?
- Vídeo com mais de 15 s: cortar na exibição ou recusar no upload? Limite de tamanho do arquivo?
- Como a Home, que aparece antes do login, sabe de qual empresa buscar (depende de [adr/0002-multi-tenant-pendente.md](adr/0002-multi-tenant-pendente.md))? No MVP single-tenant, usar a empresa única.
- O endpoint de leitura precisa ser **público** quando as rotas passarem a exigir token ([roadmap](roadmap.md), módulo Acesso).
- Upload: aceitar só jpg, png, webp e mp4; redimensionar imagens para a largura do banner.

## Pronto quando

- O Config sobe uma imagem e um vídeo, e eles aparecem na Home em ordem aleatória, cada um por no máximo 15 s.
- Empresa sem itens vê um banner padrão, sem buraco na tela.
