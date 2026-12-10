// C:\repository\proj-full-stack-backend\src\services\acesso\login.service.ts
//
// LOGIN do usuário (identificador + senha) com as regras de bloqueio da dona:
//   - 5 erros seguidos bloqueiam: 1º bloqueio 15 min, 2º 1 h, 3º até o resgate;
//   - o relógio é do servidor (`users.bloqueado_ate`): fechar o sistema não libera;
//   - tipos: tentativas | ferias | administrador | inatividade (`tipo_bloqueio`);
//   - `is_actived` nasce 0 e vira 1 quando a chave (login) é criada;
//   - `arquivado = 1` não entra;
//   - inatividade: sem entrar há mais de DIAS_INATIVIDADE dias bloqueia até o resgate;
//   - erro de senha e identificador inexistente têm a MESMA resposta (401);
//   - o acesso é empresa + identificador (mínimo 3 caracteres) + senha ou PIN.
// Todas as comparações de data são feitas no MySQL (NOW()), sem fuso do Node.

import jwt from 'jsonwebtoken';
import { AppDataSource } from '../../config/db';
import { HASH_FALSO, verificarSenha } from '../../helpers/senha';
import { getDailyJwtSecret } from '../../utils/dailyKey';

export const MAX_TENTATIVAS = 5;
export const DIAS_INATIVIDADE = 90;
/** Minutos de bloqueio por nível: 1º = 15 min, 2º = 1 h; 3º em diante = resgate. */
const MINUTOS_POR_NIVEL = [15, 60] as const;

const MSG_INVALIDO = 'Acesso negado.';

type Falha = {
  ok: false;
  status: 400 | 401 | 423 | 500;
  message: string;
  minutos_restantes?: number;
  resgate?: boolean;
};

export type ResultadoLogin =
  | {
      ok: true;
      token: string;
      usuario: { id: number; id_cadastros: number; nome: string; foto: string };
      permissoes: { modulo: string; cargo: string; acao: string; cor: string; nivel: number }[];
      empresa: { id: number; nome: string; fantasy: string; logo: string };
      id_login: number;
    }
  | Falha;

const falha = (
  status: Falha['status'],
  message: string,
  extra: { minutos_restantes?: number; resgate?: boolean } = {}
): Falha => ({ ok: false, status, message, ...extra });

const minutosAte = (segundos: number) => Math.max(1, Math.ceil(segundos / 60));

/** Empresas para a tela de login escolher: só o id e o nome fantasia. */
export function empresasDoLogin(): Promise<{ id: number; fantasy: string }[]> {
  return AppDataSource.query('SELECT id, fantasy FROM empresas WHERE id > 0 ORDER BY fantasy');
}

export async function loginUsuario(entrada: {
  id_empresas?: unknown;
  identificador?: unknown;
  senha?: unknown;
  /** 'senha' (padrão) ou 'pin': o segredo digitado é conferido em psw_hash ou pin_hash. */
  modo?: unknown;
}): Promise<ResultadoLogin> {
  const id_empresas = Number(entrada.id_empresas);
  const porPin = entrada.modo === 'pin';

  if (
    !Number.isInteger(id_empresas) ||
    id_empresas <= 0 ||
    typeof entrada.identificador !== 'string' ||
    entrada.identificador.trim().length < 3 ||
    typeof entrada.senha !== 'string' ||
    !entrada.senha
  ) {
    return falha(400, 'Informe a empresa, o identificador (mínimo 3 caracteres) e a senha.');
  }
  const identificador = entrada.identificador.trim();
  const senha = entrada.senha;

  const secret = getDailyJwtSecret();
  if (!secret || secret.trim().length < 10) {
    return falha(500, 'Servidor sem segredo JWT configurado.');
  }

  return AppDataSource.transaction(async (manager): Promise<ResultadoLogin> => {
    const [chave] = await manager.query(
      `SELECT c.id_users, c.psw_hash, c.pin_hash, e.bloqueado AS empresa_bloqueada
         FROM chaves c
         JOIN users us ON us.id = c.id_users
         JOIN cadastros cd ON cd.id = us.id_cadastros AND cd.id_empresas = c.id_empresas
         JOIN empresas e ON e.id = c.id_empresas
        WHERE c.id_empresas = ? AND c.identificador = ? AND c.ativo = 1 AND c.id_users > 0
        LIMIT 1`,
      [id_empresas, identificador]
    );

    // Gasta o mesmo tempo quando não existe e responde igual a senha errada.
    if (!chave) {
      await verificarSenha(senha, HASH_FALSO);
      return falha(401, MSG_INVALIDO);
    }

    // o bloqueio da empresa vale para todos os usuários dela
    if (Number(chave.empresa_bloqueada) === 1) {
      return falha(423, 'Empresa bloqueada.');
    }

    const [u] = await manager.query(
      `SELECT id, id_cadastros, is_actived, arquivado, tentativas_falhas, nivel_bloqueio,
              tipo_bloqueio, ultimo_login,
              (bloqueado_ate IS NOT NULL AND bloqueado_ate > NOW()) AS prazo_vigente,
              (bloqueado_de IS NULL OR bloqueado_de <= NOW()) AS ja_comecou,
              TIMESTAMPDIFF(SECOND, NOW(), bloqueado_ate) AS segundos_restantes,
              TIMESTAMPDIFF(DAY, ultimo_login, NOW()) AS dias_sem_entrar
         FROM users WHERE id = ? FOR UPDATE`,
      [chave.id_users]
    );

    if (!u || Number(u.arquivado) === 1) {
      await verificarSenha(senha, HASH_FALSO);
      return falha(401, MSG_INVALIDO);
    }

    // ---- bloqueios (só aparecem para quem acertou o identificador) ----
    const tipo: string = u.tipo_bloqueio ?? '';
    const prazoVigente = Number(u.prazo_vigente) === 1;
    const jaComecou = Number(u.ja_comecou) === 1;
    const minutosRestantes = prazoVigente
      ? minutosAte(Number(u.segundos_restantes))
      : undefined;

    if (tipo === 'ferias') {
      // férias agendadas para depois (ainda não começou) ou já vencidas: não bloqueia
      if (jaComecou && prazoVigente) {
        return falha(423, 'Acesso suspenso (férias).', {
          minutos_restantes: minutosRestantes
        });
      }
    } else if (tipo !== '' && prazoVigente) {
      return falha(423, 'Acesso bloqueado temporariamente.', {
        minutos_restantes: minutosRestantes
      });
    }

    if (tipo !== 'ferias' && Number(u.is_actived) === 0) {
      if (tipo === '') {
        return falha(423, 'Acesso ainda não ativado.');
      }
      return falha(
        423,
        'Acesso bloqueado. Use o resgate ou fale com o administrador.',
        { resgate: tipo !== 'administrador' }
      );
    }

    // inatividade: bloqueia até o resgate
    if (u.ultimo_login && Number(u.dias_sem_entrar) > DIAS_INATIVIDADE) {
      await manager.query(
        `UPDATE users SET is_actived = 0, tipo_bloqueio = 'inatividade',
                motivo_bloqueio = 'sem entrar há muito tempo',
                bloqueado_de = NULL, bloqueado_ate = NULL WHERE id = ?`,
        [u.id]
      );
      return falha(423, 'Acesso bloqueado por inatividade. Use o resgate.', {
        resgate: true
      });
    }

    // ---- senha ----
    // por PIN: quem não cadastrou PIN responde igual a senha errada
    const guardado: string = porPin ? chave.pin_hash : chave.psw_hash;
    const confere = guardado
      ? await verificarSenha(senha, guardado)
      : (await verificarSenha(senha, HASH_FALSO), false);

    if (!confere) {
      const falhas = Number(u.tentativas_falhas) + 1;

      if (falhas < MAX_TENTATIVAS) {
        await manager.query(
          `UPDATE users SET tentativas_falhas = ? WHERE id = ?`,
          [falhas, u.id]
        );
        return falha(401, MSG_INVALIDO);
      }

      const nivel = Number(u.nivel_bloqueio) + 1;
      const minutos = MINUTOS_POR_NIVEL[nivel - 1];

      if (minutos) {
        await manager.query(
          `UPDATE users SET tentativas_falhas = 0, nivel_bloqueio = ?,
                  tipo_bloqueio = 'tentativas', motivo_bloqueio = ?, bloqueado_de = NULL,
                  bloqueado_ate = DATE_ADD(NOW(), INTERVAL ? MINUTE)
            WHERE id = ?`,
          [nivel, `${MAX_TENTATIVAS} tentativas falhas`, minutos, u.id]
        );
        return falha(423, 'Acesso bloqueado temporariamente.', {
          minutos_restantes: minutos
        });
      }

      await manager.query(
        `UPDATE users SET tentativas_falhas = 0, nivel_bloqueio = ?, is_actived = 0,
                tipo_bloqueio = 'tentativas', motivo_bloqueio = ?,
                bloqueado_de = NULL, bloqueado_ate = NULL
          WHERE id = ?`,
        [nivel, `${MAX_TENTATIVAS} tentativas falhas (repetido)`, u.id]
      );
      return falha(423, 'Acesso bloqueado. Use o resgate.', { resgate: true });
    }

    // ---- sucesso ----
    await manager.query(
      `UPDATE users SET tentativas_falhas = 0, nivel_bloqueio = 0, ultimo_login = NOW(),
              bloqueado_ate = IF(tipo_bloqueio = 'tentativas', NULL, bloqueado_ate),
              motivo_bloqueio = IF(tipo_bloqueio = 'tentativas', '', motivo_bloqueio),
              tipo_bloqueio = IF(tipo_bloqueio = 'tentativas', '', tipo_bloqueio)
        WHERE id = ?`,
      [u.id]
    );

    const reg = await manager.query(
      `INSERT INTO logins (id_users, dt_login, createdBy) VALUES (?, NOW(), ?)`,
      [u.id, u.id]
    );

    const token = jwt.sign(
      { sub: u.id, role: 'user', id_login: reg.insertId },
      secret,
      { expiresIn: '8h' }
    );

    // nomes para a tela mostrar quem entrou e em qual empresa
    const [pessoa] = await manager.query(
      `SELECT f.fantasy FROM cadastros cd JOIN funcionarios f ON f.id = cd.id_funcionarios
        WHERE cd.id = ? AND cd.id_funcionarios > 0`,
      [u.id_cadastros]
    );
    const [empresa] = await manager.query('SELECT id, nome, fantasy FROM empresas WHERE id = ?', [id_empresas]);

    // logo do cadastro da própria empresa (o cadastro sem papel); '' = não tem
    const [logo] = await manager.query(
      `SELECT i.svg FROM cadastros cd JOIN imagens i ON i.id = cd.id_imagens
        WHERE cd.id_empresas = ? AND cd.id_imagens > 0 AND cd.id_visitantes = 0 AND cd.id_consumidores = 0
          AND cd.id_clientes = 0 AND cd.id_fornecedores = 0 AND cd.id_funcionarios = 0
        ORDER BY cd.id LIMIT 1`,
      [id_empresas]
    );

    const [foto] = await manager.query(
      'SELECT i.svg FROM cadastros cd JOIN imagens i ON i.id = cd.id_imagens WHERE cd.id = ? AND cd.id_imagens > 0',
      [u.id_cadastros]
    );

    const [acesso] = await manager.query(
      'SELECT permissoes FROM acessos WHERE id_users = ? ORDER BY id LIMIT 1',
      [u.id]
    );
    const permissoes =
      typeof acesso?.permissoes === 'string' ? JSON.parse(acesso.permissoes) : (acesso?.permissoes ?? []);

    return {
      ok: true,
      token,
      usuario: { id: u.id, id_cadastros: u.id_cadastros, nome: pessoa?.fantasy ?? identificador, foto: foto?.svg ?? '' },
      empresa: { id: empresa.id, nome: empresa.nome, fantasy: empresa.fantasy, logo: logo?.svg ?? '' },
      permissoes,
      id_login: reg.insertId
    };
  });
}
