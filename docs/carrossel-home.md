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

## Campos de `slides` (revistos em 2026-11-27)

Substitui os itens 2 e 6 acima e a tabela `midias` (eliminada em 2026-11-27): o formato sai dos próprios campos.

| Campo | Uso |
| --- | --- |
| `id` | 1 a 99 reservados aos padrão; os demais a partir de 100 |
| `id_empresas` | empresa dona, FK `empresas`; 0 = padrão do sistema |
| `id_clientes` | cliente da mesma empresa, FK `clientes`; 0 = nenhum |
| `id_consumidores` | consumidor da mesma empresa, FK `consumidores`; 0 = nenhum; nunca junto com `id_clientes`. Na troca consumidor → cliente o slide passa para `id_clientes` |
| `nome` | como foi digitado; pode repetir entre empresas e clientes |
| `videos`, `url_video`, `conteudo_video` | vídeo; vazio se não houver |
| `imagens`, `url_imagem`, `conteudo_imagem` | imagem; vazio se não houver |
| `descricao` | texto sobre o objeto |
| `duracao_s` | tempo de exibição, 1 a 15 (padrão 15) |
| `ativo` | desativa sem apagar |

## Carga por ZIP (padrão de instalação)

Mesmo modelo das imagens (`services/table/slides.service.ts`); roda a cada subida, depois das linhas `id = 0`.

- Entrada: `src/assets/arq_zip/sld_vdo_sys.zip` e `sld_img_sys.zip`.
- Nomes: `sld_def_vdoNN.mp4` (até 20 MB) e `sld_def_imgNN.jpg|png|webp` (até 5 MB), `NN` de 01 a 99. O número é o `id`; o mesmo número une vídeo e imagem num slide. Inválido vai para `src/assets/quarentena`.
- Com ZIP: insere o slide ou atualiza só o arquivo (nome e descrição do banco são mantidos). Textos iniciais em `seed/slides.seed.ts`.
- Sempre: as pastas `defaults/slides/{vdo,img}` e `userclients/slides/{vdo,img}`, em `src/assets` e `C:/imagens-sgv`, são limpas e repostas a partir do banco.
- Slide 1 (padrão, 2026-12-10): vídeo de 14,6 s montado com as imagens padrão 04 a 13. Os slides 2 e 3 ainda são exemplos de teste.

## API (`/api/slides`)

- `GET /search?id_empresas=&id_clientes=&ativo=&nome=&id=`: filtros somados; valor não numérico responde 400. O conteúdo dos arquivos nunca é devolvido.
- `POST`: grava os dados (empresa > 0, cliente da mesma empresa); nasce desativado. Os arquivos ainda não têm envio.
- `PATCH`: slide padrão não muda de empresa nem de cliente; sem vídeo e sem imagem não ativa.
- `DELETE`: slide padrão não é apagado (409).

## Envio pelo usuário (decidido em 2026-11-27, falta implementar)

Janela simples: nome (pesquisa repetido e sugere outros), vídeo e/ou imagem, descrição e botão de enviar. O sistema forma o nome do arquivo (`sld_cli_vdo...` / `sld_cli_img...`): minúsculas, sem acentos, espaços e símbolos, mais um número automático.

**2026-12-11:** a inclusão fica em Config → Ferramentas, em janela modal. A descrição não é digitada: recebe o nome original do arquivo (sem a extensão), guardado antes de o sistema renomear. Vídeo com mais de 15 s é aceito e cortado na exibição. A origem é uma pasta do computador do servidor, informada na janela; `POST /api/slides-pasta/analisar` (`services/slides/analisarPasta.ts`) só lê e resume, sem gravar. **Antes de inserir** (dona, 2026-12-11): conteúdo igual (MD5), na pasta ou já gravado, não entra de novo; mesmo nome com conteúdo diferente entra com um número no nome. O Incluir aplica a mesma regra.

**Gravação das mídias da empresa (2026-12-11):** `POST /api/slides-pasta/incluir` (`services/slides/incluirPasta.ts`) copia os arquivos para `C:/imagens-sgv/midias/empresa_<id>/{vdo,img}`, pasta que **nunca é limpa**; o banco guarda só nome, descrição e endereço (`/assets/midias/...`), sem o conteúdo. Essa pasta **não entra no backup do banco**. `GET /api/slides/apresentacao` devolve os slides da empresa ou, se não houver, os default.

### Regras a mostrar na página de inclusão de slides

Pedido da dona (2026-11-27), texto guardado como ela enviou:

- Nomes: em minúsculas, com dois dígitos, de 01 a 99.
- Vídeos: .mp4, até 20 MB. O sistema não confere a duração, então use vídeos de até 15 s.
- Imagens: .jpg, .png ou .webp, até 5 MB.
- Mesmo número: vdo01 e img01 formam um só slide.

Ao montar a página, confirmar com ela: pelo desenho acima o usuário não nomeia arquivos (o sistema forma o nome e o número), então a primeira e a última regra valem para os ZIPs de instalação; e a janela pode conferir a duração no navegador, mudando a segunda.

## Estado

Feito (2026-11-27): tabela, CRUD, pesquisa e carga por ZIP, testados na API com os exemplos. A Home piloto (`nova-ui`) já lê os slides padrão (`/nova-home`). **Falta:** envio de arquivos, endpoint de sorteio e escolher os slides pela empresa. Não testado: criar slide de empresa/cliente com sucesso (não há empresa cadastrada).

## Perguntas em aberto

- Sorteio a cada carga da Home ou uma vez por sessão de login?
- Quantos itens por vez (sugestão: 5 a 8)?
- Vídeo com mais de 15 s: cortar na exibição ou recusar no envio?
- Como a Home, que aparece antes do login, sabe de qual empresa buscar (depende de [adr/0002-multi-tenant-pendente.md](adr/0002-multi-tenant-pendente.md))? No MVP single-tenant, usar a empresa única.
- O endpoint de leitura precisa ser **público** quando as rotas passarem a exigir token ([roadmap](roadmap.md), módulo Acesso).
- Redimensionar imagens para a largura do banner?

## Pronto quando

- O Config sobe uma imagem e um vídeo, e eles aparecem na Home em ordem aleatória, cada um por no máximo 15 s.
- Empresa sem itens vê um banner padrão, sem buraco na tela.
