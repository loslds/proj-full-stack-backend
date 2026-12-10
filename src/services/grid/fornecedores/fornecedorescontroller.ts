
//C:\repository\proj-full-stack-backend\src\services\grid\fornecedores\fornecedorescontroller.ts

import { Request, Response } from "express";
import { lerArquivadoDaQuery } from "../../../helpers/arquivado";
import { AppDataSource } from "../../../config/db";
import { fornecedoresGridSelect } from "../../utility/fornecedores/fornecedoresGridSelect";
import { mapFornecedoresGridRow } from "../../utility/fornecedores/mapFornecedoresGridRow";

export async function getFornecedoresGrid(req: Request, res: Response) {
  const rows = await AppDataSource.query(fornecedoresGridSelect, [
    lerArquivadoDaQuery(req.query.arquivado),
  ]);

  const result = rows.map(mapFornecedoresGridRow);

  return res.json(result);
}