import { Router, type CookieOptions } from 'express';
import { env } from '../../config/env.js';
import { requireAuth, SESSION_COOKIE } from '../../middleware/auth.js';
import { loginLimiter } from '../../middleware/security.js';
import { changePasswordSchema, loginSchema } from './auth.schemas.js';
import { authService } from './auth.service.js';

const cookieOptions: CookieOptions = {
  httpOnly: true,
  sameSite: 'strict',
  secure: env.COOKIE_SECURE,
  path: '/',
};

export const authRoutes = Router();

authRoutes.post('/login', loginLimiter, async (req, res) => {
  const { email, password } = loginSchema.parse(req.body);
  const { token, user } = await authService.login(email, password);
  res.cookie(SESSION_COOKIE, token, { ...cookieOptions, maxAge: env.SESSION_HOURS * 3600 * 1000 });
  res.json({ user });
});

authRoutes.post('/logout', (_req, res) => {
  res.clearCookie(SESSION_COOKIE, cookieOptions);
  res.status(204).end();
});

authRoutes.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

authRoutes.post('/change-password', requireAuth, async (req, res) => {
  const { currentPassword, newPassword } = changePasswordSchema.parse(req.body);
  const user = await authService.changePassword(req.user!.id, currentPassword, newPassword);
  res.json({ user });
});
