// C:\repository\proj-full-stack-backend\src\services\table\seed\slides.seed.ts
//
// Textos dos slides PADRÃO (instalação). Os arquivos vêm dos ZIPs
// `sld_vdo_sys.zip` e `sld_img_sys.zip`; o número do arquivo é o `id` do slide
// (`sld_def_vdo01` e `sld_def_img01` = slide 1). Estes textos valem só na
// primeira inclusão: depois, o que estiver no banco é mantido.
type SlidesSeedType = {
  id: number;
  nome: string;
  descricao: string;
};

export const slidesSeed: SlidesSeedType[] = [
  { id: 1, nome: 'Exemplo de vídeo', descricao: 'Slide padrão de exemplo, só com vídeo.' },
  { id: 2, nome: 'Exemplo de imagem', descricao: 'Slide padrão de exemplo, só com imagem.' },
  { id: 3, nome: 'Exemplo de vídeo e imagem', descricao: 'Slide padrão de exemplo, com vídeo e imagem.' }
];
