// C:\repository\proj-full-stack-backend\src\helpers\senha.ts
//
// Hash de senha com scrypt (nativo do Node, sem dependência nova).
// Formato guardado em `chaves.psw_hash`: scrypt$<salt hex>$<hash hex>.
// A senha nunca é guardada nem devolvida em claro.

import { randomBytes, scrypt, timingSafeEqual } from 'crypto';

const PREFIXO = 'scrypt';
const TAMANHO = 64;

function derivar(senha: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(senha, salt, TAMANHO, (erro, chave) =>
      erro ? reject(erro) : resolve(chave)
    );
  });
}

export function jaEstaEmHash(valor: string): boolean {
  return valor.startsWith(`${PREFIXO}$`);
}

export async function hashSenha(senha: string): Promise<string> {
  const salt = randomBytes(16);
  const chave = await derivar(senha, salt);
  return `${PREFIXO}$${salt.toString('hex')}$${chave.toString('hex')}`;
}

export async function verificarSenha(
  senha: string,
  guardado: string
): Promise<boolean> {
  const [prefixo, saltHex, hashHex] = guardado.split('$');
  if (prefixo !== PREFIXO || !saltHex || !hashHex) return false;

  const esperado = Buffer.from(hashHex, 'hex');
  const obtido = await derivar(senha, Buffer.from(saltHex, 'hex'));
  return esperado.length === obtido.length && timingSafeEqual(esperado, obtido);
}

// Hash de mentira para gastar o mesmo tempo quando o identificador não existe
// (a resposta não pode revelar quais usuários existem).
export const HASH_FALSO =
  `${PREFIXO}$00000000000000000000000000000000$` + '00'.repeat(TAMANHO);
