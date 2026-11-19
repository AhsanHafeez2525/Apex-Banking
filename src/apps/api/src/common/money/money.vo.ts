export class Money {
  constructor(
    readonly amount: string,
    readonly currency: string,
  ) {
    if (typeof amount !== 'string' || amount.includes('e')) {
      throw new Error('Money amount must be a decimal string, never a float');
    }
  }

  add(other: Money): Money {
    this.assertSameCurrency(other);
    const result = BigInt(this.toMinorUnits()) + BigInt(other.toMinorUnits());
    return Money.fromMinorUnits(result.toString(), this.currency);
  }

  subtract(other: Money): Money {
    this.assertSameCurrency(other);
    const result = BigInt(this.toMinorUnits()) - BigInt(other.toMinorUnits());
    return Money.fromMinorUnits(result.toString(), this.currency);
  }

  negate(): Money {
    const negated = this.amount.startsWith('-') ? this.amount.slice(1) : `-${this.amount}`;
    return new Money(negated, this.currency);
  }

  isZero(): boolean {
    return BigInt(this.toMinorUnits()) === 0n;
  }

  toMinorUnits(): string {
    const [whole = '0', fraction = ''] = this.amount.replace('-', '').split('.');
    const padded = fraction.padEnd(4, '0').slice(0, 4);
    const sign = this.amount.startsWith('-') ? '-' : '';
    return `${sign}${whole}${padded}`;
  }

  static fromMinorUnits(minor: string, currency: string): Money {
    const sign = minor.startsWith('-') ? '-' : '';
    const abs = minor.replace('-', '').padStart(5, '0');
    const whole = abs.slice(0, -4) || '0';
    const fraction = abs.slice(-4);
    return new Money(`${sign}${whole}.${fraction}`, currency);
  }

  private assertSameCurrency(other: Money): void {
    if (this.currency !== other.currency) {
      throw new Error(`Currency mismatch: ${this.currency} vs ${other.currency}`);
    }
  }
}
