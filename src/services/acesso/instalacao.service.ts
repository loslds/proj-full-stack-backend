// C:\repository\proj-full-stack-backend\src\services\acesso\instalacao.service.ts
//
// A instalação está COMPLETA quando existe, na mesma empresa:
// empresa -> funcionário -> usuário ativo com acesso (chave).
// Enquanto não estiver, a Home oferece a Instalação à senha-master.
// Falta conferir o NÍVEL de administrador (ainda não definido em `acessos`).
// A linha id = 0 ("Não definido") nunca conta.

import { AppDataSource } from '../../config/db';

export async function consultarInstalacao(): Promise<{
  empresa: boolean;
  completa: boolean;
}> {
  const [linha] = await AppDataSource.query(`
    SELECT
      EXISTS(SELECT 1 FROM empresas WHERE id > 0) AS empresa,
      EXISTS(
        SELECT 1
          FROM empresas e
          JOIN cadastros c ON c.id_empresas = e.id AND c.id_funcionarios > 0
          JOIN users u ON u.id_cadastros = c.id
                      AND u.arquivado = 0 AND u.is_actived = 1
          JOIN chaves k ON k.id_users = u.id AND k.id_empresas = e.id
         WHERE e.id > 0
      ) AS completa
  `);

  return {
    empresa: Number(linha.empresa) === 1,
    completa: Number(linha.completa) === 1
  };
}
