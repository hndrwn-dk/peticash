export const MIN_SECRET_LENGTH = 32;

/** The key that signs login sessions, or null when JWT_SECRET is missing or too short to be safe. */
export function getSessionSecret(): string | null {
  const secret = process.env.JWT_SECRET?.trim();
  return secret && secret.length >= MIN_SECRET_LENGTH ? secret : null;
}
