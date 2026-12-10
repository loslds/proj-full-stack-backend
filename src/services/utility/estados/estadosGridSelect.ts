
//C:\repository\proj-full-stack-backend\src\services\utility\estados\estadosGridSelect.ts

export const estadosGridSelect = `
SELECT
  id,
  nome,
  prefixo

FROM estados

WHERE id > 0

ORDER BY id ASC
`;
