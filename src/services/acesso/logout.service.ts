// C:\repository\proj-full-stack-backend\src\services\acesso\logout.service.ts
//
// LOGOFF: fecha a sessão aberta no login (`logins.id_login` do token), gravando
// `dt_logout` e o tempo usado em minutos (`tt_minutos`). Idempotente: fechar
// duas vezes não muda nada. O relógio é o do MySQL.
// O token também pode vir no corpo (`token`), porque quem fecha a aba usa
// navigator.sendBeacon, que não envia o cabeçalho Authorization.

import jwt from 'jsonwebtoken';
import { AppDataSource } from '../../config/db';
import { getDailyJwtSecret } from '../../utils/dailyKey';

export type ResultadoLogout =
  | { ok: true; minutos: number; jaEncerrada: boolean }
  | { ok: false; status: 400 | 401; message: string };

export async function logoutUsuario(token: unknown): Promise<ResultadoLogout> {
  if (typeof token !== 'string' || !token.trim()) {
    return { ok: false, status: 400, message: 'Token obrigatório.' };
  }

  let payload: jwt.JwtPayload;
  try {
    const dec = jwt.verify(token, getDailyJwtSecret());
    if (typeof dec === 'string') throw new Error('payload');
    payload = dec;
  } catch {
    return { ok: false, status: 401, message: 'Sessão inválida ou expirada.' };
  }

  const id_users = Number(payload.sub);
  const id_login = Number(payload.id_login);
  if (payload.role !== 'user' || !Number.isInteger(id_users) || !Number.isInteger(id_login) || id_login <= 0) {
    return { ok: false, status: 401, message: 'Sessão inválida ou expirada.' };
  }

  const r = await AppDataSource.query(
    `UPDATE logins
        SET dt_logout = NOW(), tt_minutos = TIMESTAMPDIFF(MINUTE, dt_login, NOW())
      WHERE id = ? AND id_users = ? AND dt_logout IS NULL`,
    [id_login, id_users]
  );

  const [linha] = await AppDataSource.query(
    `SELECT tt_minutos FROM logins WHERE id = ? AND id_users = ?`,
    [id_login, id_users]
  );

  return {
    ok: true,
    minutos: Number(linha?.tt_minutos ?? 0),
    jaEncerrada: Number(r.affectedRows) === 0
  };
}
