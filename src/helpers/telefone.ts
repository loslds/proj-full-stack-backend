// C:\repository\proj-full-stack-backend\src\helpers\telefone.ts
//
// Telefone é gravado SOMENTE com números, com o código do país e sem o "+".
// Ex.: "(62) 99999-1234" -> "5562999991234". A máscara é só da tela.
//   - 10 ou 11 dígitos (DDD + número): recebe o 55 (Brasil);
//   - 12 ou 13 dígitos começando por 55: já está completo;
//   - número de outro país: precisa ser digitado com "+" (8 a 15 dígitos).

import { HttpException } from '../exceptions/HttpException';

export const TAMANHO_FONE = 15;

export const soDigitos = (valor: string) => valor.replace(/\D/g, '');

/** Número normalizado, ou null quando o texto não forma um telefone válido. */
export function normalizarFone(valor: string): string | null {
  const texto = valor.trim();
  // só dígitos e os sinais de máscara são aceitos
  if (!/^\+?[\d\s().-]+$/.test(texto)) return null;

  const digitos = soDigitos(texto);

  if (texto.startsWith('+') && !digitos.startsWith('55')) {
    return digitos.length >= 8 && digitos.length <= TAMANHO_FONE ? digitos : null;
  }
  if (!texto.startsWith('+') && (digitos.length === 10 || digitos.length === 11)) {
    return `55${digitos}`;
  }
  if (digitos.startsWith('55') && (digitos.length === 12 || digitos.length === 13)) {
    return digitos;
  }
  return null;
}

/** Para gravar: vazio vira null; inválido responde 400 dizendo qual campo. */
export function foneParaGravar(
  valor: string | null | undefined,
  campo: string
): string | null {
  if (!valor || !valor.trim()) return null;

  const fone = normalizarFone(valor);
  if (!fone) {
    throw new HttpException(400, `${campo} inválido. Informe DDD e número.`);
  }
  return fone;
}

/** Para pesquisa exata: aceita com máscara, com ou sem o 55. */
export const foneParaPesquisa = (valor: string) =>
  normalizarFone(valor) ?? soDigitos(valor);
