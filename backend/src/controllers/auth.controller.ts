import { Request, Response } from 'express';
import * as authService from '../services/auth.service';
import { recordAudit } from '../services/audit.service';
import { asyncHandler } from '../utils/asyncHandler';
import { Unauthorized } from '../utils/errors';
import { env } from '../config/env';

const REFRESH_COOKIE = 'refreshToken';

function setRefreshCookie(res: Response, token: string): void {
  res.cookie(REFRESH_COOKIE, token, {
    httpOnly: true,
    secure: env.isProd,
    sameSite: env.isProd ? 'none' : 'lax',
    path: env.apiPrefix + '/auth',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

export const register = asyncHandler(async (req: Request, res: Response) => {
  const { user, tokens } = await authService.register(req.body);
  await recordAudit({
    actorId: user.id,
    action: 'auth.register',
    entity: 'User',
    entityId: user.id,
    ip: req.ip,
  });
  setRefreshCookie(res, tokens.refreshToken);
  res.status(201).json({ user, accessToken: tokens.accessToken });
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const { user, tokens } = await authService.login(req.body.email, req.body.password);
  await recordAudit({
    actorId: user.id,
    action: 'auth.login',
    entity: 'User',
    entityId: user.id,
    ip: req.ip,
  });
  setRefreshCookie(res, tokens.refreshToken);
  res.json({ user, accessToken: tokens.accessToken });
});

export const refresh = asyncHandler(async (req: Request, res: Response) => {
  const token = (req.cookies?.[REFRESH_COOKIE] as string) ?? req.body?.refreshToken;
  if (!token) throw Unauthorized('Missing refresh token');
  const tokens = await authService.refresh(token);
  setRefreshCookie(res, tokens.refreshToken);
  res.json({ accessToken: tokens.accessToken });
});

export const logout = asyncHandler(async (req: Request, res: Response) => {
  const token = (req.cookies?.[REFRESH_COOKIE] as string) ?? req.body?.refreshToken;
  await authService.logout(token);
  res.clearCookie(REFRESH_COOKIE, { path: env.apiPrefix + '/auth' });
  res.status(204).send();
});

export const me = asyncHandler(async (req: Request, res: Response) => {
  const user = await authService.getProfile(req.user!.id);
  res.json({ user });
});
