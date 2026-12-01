// Authentication business logic: registration, login, refresh-token rotation, revocation.
import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma.js';
import { conflict, notFound, unauthorized } from '../utils/httpError.js';
import { signAccessToken, verifyRefreshToken } from '../utils/tokens.js';

const BCRYPT_ROUNDS = 12;

export const toPublicUser = (u) => ({ id: u.id, email: u.email, name: u.name, createdAt: u.createdAt });

/** Full DB user (needed to sign the refresh cookie) plus a fresh access token. */
const session = (user) => ({ user, accessToken: signAccessToken(user) });

export async function register({ email, password, name }) {
  const exists = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (exists) throw conflict('Email already registered');

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const user = await prisma.user.create({ data: { email, passwordHash, name: name || null } });
  return session(user);
}

export async function login({ email, password }) {
  const user = await prisma.user.findUnique({ where: { email } });
  const ok = user && (await bcrypt.compare(password, user.passwordHash));
  if (!ok) throw unauthorized('Invalid email or password');
  return session(user);
}

/** Verifies a refresh token and returns the user if the token is still valid (not revoked). */
export async function refresh(refreshToken) {
  if (!refreshToken) throw unauthorized('No refresh token');

  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    throw unauthorized('Invalid refresh token');
  }

  const user = await prisma.user.findUnique({ where: { id: Number(payload.sub) } });
  if (!user || user.tokenVersion !== payload.tv) throw unauthorized('Session revoked');
  return session(user);
}

/** Invalidates every refresh token issued to the user ("log out all devices"). */
export async function revokeAllSessions(userId) {
  await prisma.user.update({ where: { id: userId }, data: { tokenVersion: { increment: 1 } } });
}

export async function getUser(userId) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw notFound('User not found');
  return toPublicUser(user);
}
