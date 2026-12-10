// C:\repository\proj-full-stack-backend\src\routes\paisesRoutes.ts
//
// PAÍSES para o telefone: sigla, nome em português, DDI e bandeira.
//   GET /api/paises                      -> lista (Brasil primeiro)
//   GET /api/paises/bandeiras/BR.svg     -> a bandeira
// Os DDI vêm de `libphonenumber-js` e as bandeiras de `country-flag-icons`.

import { existsSync } from 'fs';
import path from 'path';
import express, { Router } from 'express';
import { getCountries, getCountryCallingCode } from 'libphonenumber-js';
import metadados from 'libphonenumber-js/metadata.min.json';

const BANDEIRAS = path.resolve(process.cwd(), 'node_modules/country-flag-icons/3x2');
const nomes = new Intl.DisplayNames(['pt-BR'], { type: 'region' });
// vários países dividem o mesmo DDI (+1, +44...): o primeiro da lista é o principal
const doDdi = (metadados as unknown as { country_calling_codes: Record<string, string[]> })
  .country_calling_codes;

const PAISES = getCountries()
  .filter((sigla) => existsSync(path.join(BANDEIRAS, `${sigla}.svg`)))
  .map((sigla) => {
    const ddi = getCountryCallingCode(sigla);
    return { sigla: String(sigla), nome: nomes.of(sigla) ?? sigla, ddi: String(ddi), principal: doDdi[ddi]?.[0] === sigla };
  })
  .sort((a, b) => Number(b.sigla === 'BR') - Number(a.sigla === 'BR') || a.nome.localeCompare(b.nome, 'pt-BR'));

const paisesRoutes = Router();

paisesRoutes.get('/', (_req, res) => {
  res.json({ success: true, paises: PAISES });
});
paisesRoutes.use('/bandeiras', express.static(BANDEIRAS, { maxAge: '7d' }));

export { paisesRoutes };
