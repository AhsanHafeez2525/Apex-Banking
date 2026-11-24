export class ReportLostDto {
  reason: 'lost' | 'stolen' | 'damaged';
  deliveryAddressId?: string;
}
