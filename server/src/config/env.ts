const IS_PROD = process.env.NODE_ENV === 'production';

function resolveJwtSecret(): string {
  const secret = process.env.JWT_SECRET?.trim();
  if (secret) return secret;
  if (IS_PROD) {
    throw new Error('JWT_SECRET environment variable must be set in production.');
  }
  return 'lobbyloop-dev-secret-change-in-prod';
}

function resolveAllowedOrigins(): string[] | '*' {
  const raw = process.env.CLIENT_URL?.trim();
  if (!raw || raw === '*') {
    if (IS_PROD) {
      throw new Error('CLIENT_URL environment variable must be set to explicit origin(s) in production.');
    }
    return '*';
  }
  return raw
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

export const JWT_SECRET = resolveJwtSecret();
export const allowedOrigins = resolveAllowedOrigins();
