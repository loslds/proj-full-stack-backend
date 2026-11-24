
//C:\repository\proj-full-stack-backend\src\services\utility\pessoas\pessoasGridSelect.ts

export const pessoasGridSelect = `
SELECT
  id,
  nome,
  sigla
FROM pessoas
WHERE id > 0

ORDER BY id ASC
`;
