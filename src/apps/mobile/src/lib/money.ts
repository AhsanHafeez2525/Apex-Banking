export function formatMinorUnits(amount: number, currency: string): string {
  const major = amount / 100;
  return new Intl.NumberFormat('en-PK', { style: 'currency', currency }).format(major);
}

export function parseToMinorUnits(display: string): number {
  const cleaned = display.replace(/[^0-9.-]/g, '');
  return Math.round(parseFloat(cleaned) * 100);
}
