export function truncate(str: string, max: number, ellipsis = '…'): string {
  if (!str) return '';
  if (str.length <= max) return str;
  return str.slice(0, Math.max(0, max - ellipsis.length)) + ellipsis;
}