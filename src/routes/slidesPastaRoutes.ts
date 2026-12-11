// C:\repository\proj-full-stack-backend\src\routes\slidesPastaRoutes.ts
//
// Inclusão de slides a partir de uma pasta (/api/slides-pasta).
// Lê o disco do servidor, por isso só com o token da senha-master.

import { NextFunction, Request, Response, Router } from 'express';
import jwt from 'jsonwebtoken';

import { HttpException } from '../exceptions/HttpException';
import { getDailyJwtSecret } from '../utils/dailyKey';
import { analisarPasta } from '../services/slides/analisarPasta';
import { incluirPasta, midiasGravadas } from '../services/slides/incluirPasta';

export const slidesPastaRoutes = Router();

slidesPastaRoutes.use((req: Request, _res: Response, next: NextFunction) => {
  const cab = req.headers.authorization ?? '';
  try {
    const dados = jwt.verify(cab.replace(/^Bearer /, ''), getDailyJwtSecret());
    if (typeof dados === 'string' || dados.scope !== 'master') throw new Error('escopo');
    next();
  } catch {
    next(new HttpException(401, 'Entre com a senha-master'));
  }
});

slidesPastaRoutes.post('/analisar', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const caminho = String(req.body?.caminho ?? '');
    res.json({ success: true, dados: analisarPasta(caminho, await midiasGravadas()) });
  } catch (erro) {
    next(erro);
  }
});

slidesPastaRoutes.post('/incluir', async (req: Request, res: Response, next: NextFunction) => {
  try {
    res.json({ success: true, dados: await incluirPasta(String(req.body?.caminho ?? '')) });
  } catch (erro) {
    next(erro);
  }
});
