export function formatCompactNumber(value: number): string {
  if (value >= 1000) {
    const compact = (value / 1000).toFixed(1).replace(/\.0$/, '');
    return `${compact}K`;
  }
  return String(value);
}
