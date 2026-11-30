import Decimal from 'decimal.js';

Decimal.set({ precision: 28, rounding: Decimal.ROUND_HALF_UP });

export function toDecimal(value: string | number): Decimal {
  return new Decimal(value || '0');
}

export function multiplyEth(unitPriceEth: string, quantity: number): string {
  return toDecimal(unitPriceEth).mul(quantity).toFixed();
}

export function calculateTotalsEth(params: {
  subtotalEth: string;
  discountEth: string;
  networkFeeEth: string;
}): { subtotalEth: string; discountEth: string; networkFeeEth: string; totalEth: string } {
  const subtotal = toDecimal(params.subtotalEth);
  const discount = Decimal.min(subtotal, toDecimal(params.discountEth));
  const fee = toDecimal(params.networkFeeEth);
  const total = Decimal.max(new Decimal('0'), subtotal.minus(discount).plus(fee));

  return {
    subtotalEth: subtotal.toFixed(),
    discountEth: discount.toFixed(),
    networkFeeEth: fee.toFixed(),
    totalEth: total.toFixed(),
  };
}

export function formatEth(value: string, decimals = 4): string {
  const num = toDecimal(value);
  return `${num.toFixed(decimals)} ETH`;
}