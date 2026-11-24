
// C:\repository\proj-full-stack-backend\src\services\grid\users\usersController.ts

import { Request, Response } from 'express';

import { lerArquivadoDaQuery } from "../../../helpers/arquivado";
import { AppDataSource } from '../../../config/db';

import { usersGridSelect } from '../../utility/users/usersGridSelect';
import { mapUsersGridRow } from '../../utility/users/mapUsersGridRow';

export async function getUsersGrid(
  req: Request,
  res: Response
) {
  const rows = await AppDataSource.query(usersGridSelect, [
    lerArquivadoDaQuery(req.query.arquivado),
  ]);

  const result = rows.map(mapUsersGridRow);

  return res.json(result);
}

