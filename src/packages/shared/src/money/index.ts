import type { Currency, MoneyAmount } from '../types';

const MINOR_UNIT_SCALE: Record<Currency, number> = {
  PKR: 100,
  USD: 100,
  GBP: 100,
};

export function toMinorUnits(amount: string, currency: Currency): bigint {
  const scale = MINOR_UNIT_SCALE[currency];
  const [whole = '0', fraction = ''] = amount.split('.');
  const paddedFraction = fraction.padEnd(String(scale).length - 1, '0').slice(0, String(scale).length - 1);
  return BigInt(whole) * BigInt(scale) + BigInt(paddedFraction);
}

export function fromMinorUnits(minorUnits: bigint, currency: Currency): string {
  const scale = BigInt(MINOR_UNIT_SCALE[currency]);
  const whole = minorUnits / scale;
  const fraction = minorUnits % scale;
  const decimals = String(scale).length - 1;
  return `${whole}.${String(Number(fraction)).padStart(decimals, '0')}`;
}

export function formatMoney(money: MoneyAmount): string {
  const display = fromMinorUnits(money.minorUnits, money.currency);
  return `${money.currency} ${display}`;
}

export function addMoney(a: MoneyAmount, b: MoneyAmount): MoneyAmount {
  if (a.currency !== b.currency) {
    throw new Error(`Currency mismatch: ${a.currency} vs ${b.currency}`);
  }
  return { minorUnits: a.minorUnits + b.minorUnits, currency: a.currency };
}
