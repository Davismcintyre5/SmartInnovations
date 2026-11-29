export function isEmail(s: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
}

export function isPhone(s: string): boolean {
  return /^\+?[1-9]\d{7,14}$/.test(s);
}

export function isUrl(s: string): boolean {
  try {
    const u = new URL(s);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

export function passwordStrength(pw: string): { score: 0 | 1 | 2 | 3 | 4; label: 'weak' | 'fair' | 'good' | 'strong' } {
  let s = 0;
  if (pw.length >= 8) s++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) s++;
  if (/\d/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw)) s++;
  const labels = ['weak', 'weak', 'fair', 'good', 'strong'] as const;
  return { score: s as 0 | 1 | 2 | 3 | 4, label: labels[s] };
}

export function isValidSlug(s: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s);
}