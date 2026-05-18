import type { AuthSession, SafeUser } from "./auth-client";

const accessTokenKey = "questline.accessToken";
const refreshTokenKey = "questline.refreshToken";
const userKey = "questline.user";

export function saveAuthSession(session: AuthSession) {
  localStorage.setItem(accessTokenKey, session.accessToken);
  localStorage.setItem(refreshTokenKey, session.refreshToken);
  localStorage.setItem(userKey, JSON.stringify(session.user));
}

export function updateStoredUser(user: SafeUser) {
  localStorage.setItem(userKey, JSON.stringify(user));
}

export function clearAuthSession() {
  localStorage.removeItem(accessTokenKey);
  localStorage.removeItem(refreshTokenKey);
  localStorage.removeItem(userKey);
}

export function getAccessToken() {
  return localStorage.getItem(accessTokenKey);
}

export function getRefreshToken() {
  return localStorage.getItem(refreshTokenKey);
}

export function getStoredUser(): SafeUser | null {
  const rawUser = localStorage.getItem(userKey);

  if (!rawUser) {
    return null;
  }

  try {
    return JSON.parse(rawUser) as SafeUser;
  } catch {
    clearAuthSession();
    return null;
  }
}
