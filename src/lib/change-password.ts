export interface ChangePasswordFields {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

// Checks the current password and returns the hash of the new one. The password itself only
// changes once that hash is set as AUTH_PASSWORD_HASH and the app is redeployed.
export async function requestPasswordHash(fields: ChangePasswordFields): Promise<string> {
  const response = await fetch('/api/auth/reset-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(fields),
  }).catch(() => null);

  const result = await response?.json().catch(() => null);
  if (!result?.success) {
    throw new Error(result?.error || 'Gagal membuat hash password');
  }
  return result.data.newPasswordHash;
}
