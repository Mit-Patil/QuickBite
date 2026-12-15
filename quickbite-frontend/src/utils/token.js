// Reads the exp claim (seconds since 1970) from a JWT. It does not verify the token, the server does that on every request.
export function tokenExpiresAt(token) {
  try {
    const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(atob(part.padEnd(Math.ceil(part.length / 4) * 4, '=')));
    return typeof payload.exp === 'number' ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
}

export function isTokenExpired(token) {
  const expiresAt = token ? tokenExpiresAt(token) : null;
  return !expiresAt || expiresAt <= Date.now();
}