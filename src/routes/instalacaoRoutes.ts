// C:\repository\proj-full-stack-backend\src\routes\instalacaoRoutes.ts
//
// Primeiro cadastro (/api/instalacao). Só com o token da senha-master.

import { NextFunction, Request, Response, Router } from 'express';
import jwt from 'jsonwebtoken';
import { ZodError } from 'zod';

import { HttpException } from '../exceptions/HttpException';
import { getDailyJwtSecret } from '../utils/dailyKey';
import {
  consultarCadastroInicial,
  salvarEmpresa,
  salvarResponsavel,
  salvarUsuario
} from '../services/instalacao/instalacao.service';

export const instalacaoRoutes = Router();

instalacaoRoutes.use((req: Request, _res: Response, next: NextFunction) => {
  const cab = req.headers.authorization ?? '';
  try {
    const dados = jwt.verify(cab.replace(/^Bearer /, ''), getDailyJwtSecret());
    if (typeof dados === 'string' || dados.scope !== 'master') throw new Error('escopo');
    next();
  } catch {
    next(new HttpException(401, 'Entre com a senha-master'));
  }
});

const responder = (acao: (req: Request) => Promise<unknown>) =>
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await acao(req);
      res.json({ success: true, dados: await consultarCadastroInicial() });
    } catch (erro: any) {
      if (erro instanceof ZodError) return next(new HttpException(400, erro.issues[0].message));
      if (erro?.code === 'ER_DUP_ENTRY') {
        return next(new HttpException(409, 'Já existe um registro com esses dados'));
      }
      next(erro);
    }
  };

instalacaoRoutes.get('/', responder(async () => undefined));
instalacaoRoutes.post('/empresa', responder((req) => salvarEmpresa(req.body)));
instalacaoRoutes.post('/cadastro', responder((req) => salvarResponsavel(req.body)));
instalacaoRoutes.post('/usuario', responder((req) => salvarUsuario(req.body)));
