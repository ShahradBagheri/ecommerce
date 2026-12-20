export interface PriceAdjustment {
  type: 'DELIVERY_FEE' | 'TAX' | 'DISCOUNT';
  amount: number | string;
}
