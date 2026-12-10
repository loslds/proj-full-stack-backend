
// C:\repository\proj-full-stack-backend\src\use-cases\auth\auth.controller.ts

import { Request, Response } from "express";
import jwt from "jsonwebtoken";

import { getDailyJwtSecret } from "../../utils/dailyKey";
import { logoutUsuario } from "../../services/acesso/logout.service";
import { empresasDoLogin, loginUsuario } from "../../services/acesso/login.service";
import { validateMasterInput } from "../../utils/masterKeyValidator";

type MasterBody = { masterKey?: unknown };

export class AuthController {
  master = async (req: Request, res: Response) => {
    try {
      const body = (req.body ?? {}) as MasterBody;
      const masterKey = body.masterKey;

      // ✅ valida payload
      if (typeof masterKey !== "string" || masterKey.trim().length === 0) {
        return res.status(400).json({
          success: false,
          message: "masterKey obrigatório.",
        });
      }

      // ✅ valida entrada master: PIN4 / DATE8 / STATIC
      const v = validateMasterInput(masterKey);
      if (!v.ok) {
        return res.status(401).json({
          success: false,
          message: "Chave master inválida.",
        });
      }

      // ✅ segredo diário (não pode ser vazio)
      const secret = getDailyJwtSecret();
      if (!secret || typeof secret !== "string" || secret.trim().length < 10) {
        // 10 é um mínimo prático; ajuste se quiser
        return res.status(500).json({
          success: false,
          message: "Servidor sem segredo JWT configurado.",
        });
      }

      const token = jwt.sign(
        {
          role: "admin",
          scope: "master",
          mode: v.mode, // DATE8 | PIN4 | STATIC
        },
        secret,
        { expiresIn: "1h" }
      );

      return res.status(200).json({
        success: true,
        token,
        mode: v.mode,
      });
    } catch (err) {
      console.error("[AUTH MASTER] erro:", err);
      return res.status(500).json({
        success: false,
        message: "Erro interno ao autenticar.",
      });
    }
  };

  /** GET /auth/empresas -> lista para a tela de login (sem dados sensíveis) */
  empresas = async (_req: Request, res: Response) => {
    try {
      return res.status(200).json({ success: true, empresas: await empresasDoLogin() });
    } catch (err) {
      console.error("Erro ao listar empresas do login:", err);
      return res.status(500).json({ success: false, message: "Erro interno do servidor." });
    }
  };

  /** POST /auth/login -> { id_empresas, identificador, senha, modo } */
  login = async (req: Request, res: Response) => {
    try {
      const r = await loginUsuario(req.body ?? {});

      if (!r.ok) {
        return res.status(r.status).json({
          success: false,
          message: r.message,
          ...(r.minutos_restantes !== undefined && { minutos_restantes: r.minutos_restantes }),
          ...(r.resgate !== undefined && { resgate: r.resgate })
        });
      }

      return res.status(200).json({
        success: true,
        token: r.token,
        usuario: r.usuario,
        empresa: r.empresa,
        permissoes: r.permissoes,
        id_login: r.id_login
      });
    } catch (err) {
      console.error("Erro no login:", err);
      return res.status(500).json({ success: false, message: "Erro interno do servidor." });
    }
  };

  /** POST /auth/logout -> token no Authorization (Bearer) ou em { token } (sendBeacon) */
  logout = async (req: Request, res: Response) => {
    try {
      const cab = req.headers.authorization ?? "";
      const token = cab.startsWith("Bearer ") ? cab.slice(7) : (req.body ?? {}).token;
      const r = await logoutUsuario(token);

      if (!r.ok) {
        return res.status(r.status).json({ success: false, message: r.message });
      }

      return res.status(200).json({
        success: true,
        minutos: r.minutos,
        jaEncerrada: r.jaEncerrada
      });
    } catch (err) {
      console.error("Erro no logout:", err);
      return res.status(500).json({ success: false, message: "Erro interno do servidor." });
    }
  };
}
