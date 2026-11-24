export class UpdateCardControlsDto {
  ecommerce?: boolean;
  international?: boolean;
  atmLimit?: { amount: string };
  posLimit?: { amount: string };
  ecommerceLimit?: { amount: string };
}
