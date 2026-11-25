// C:\repository\proj-full-stack-backend\src\services\table\seed\midias.seed.ts
//
// Os ids são fixos: o sistema decide o que mostrar na tela por eles.
// Não há linha id = 0: todo slide precisa de uma mídia definida.
type MidiasSeedType = {
  id: number;
  nome: string;
  createdBy?: number;
  updatedBy?: number;
};

export const midiasSeed: MidiasSeedType[] = [
  { id: 1, nome: 'Vídeo', createdBy: 0, updatedBy: 0 },
  { id: 2, nome: 'Imagem', createdBy: 0, updatedBy: 0 },
  { id: 3, nome: 'Vídeo e Imagem', createdBy: 0, updatedBy: 0 }
];
