import { format, parseISO, isValid } from 'date-fns';

function toDate(input: string | Date): Date | null {
  const d = typeof input === 'string' ? parseISO(input) : input;
  return isValid(d) ? d : null;
}

export function formatDate(input: string | Date, pattern = 'dd MMM yyyy'): string {
  const d = toDate(input);
  return d ? format(d, pattern) : '';
}

export function formatDateTime(input: string | Date): string {
  const d = toDate(input);
  return d ? format(d, 'dd MMM yyyy, HH:mm') : '';
}

export function formatTime(input: string | Date): string {
  const d = toDate(input);
  return d ? format(d, 'HH:mm') : '';
}