import { formatDistanceToNow, parseISO, isValid } from 'date-fns';

export function formatRelative(input: string | Date): string {
  const d = typeof input === 'string' ? parseISO(input) : input;
  if (!isValid(d)) return '';
  return formatDistanceToNow(d, { addSuffix: true });
}