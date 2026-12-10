
// C:\repository\proj-full-stack-backend\src\services\utility\chaves\mapChavesGridRow.ts

export function mapChavesGridRow(row: any) {
  return {
    id: row.id,

    id_users: row.id_users,

    nome: row.nome,

    identificador: row.identificador,

    id_empresas: row.id_empresas,

    tem_pin: Number(row.tem_pin) === 1,

    ativo: Number(row.ativo),

    is_actived: Number(row.is_actived)
  };
}

