import { Injectable, NotFoundException, ConflictException, UnprocessableEntityException } from '@nestjs/common';
import { InMemoryDbService, StoredCard, StoredCardReplacement, StoredPinSession } from '../../common/data/in-memory-db.service.js';
import { UpdateCardControlsDto } from './dto/update-controls.dto.js';
import { ReportLostDto } from './dto/report-lost.dto.js';

@Injectable()
export class CardsService {
  constructor(private readonly db: InMemoryDbService) {}

  getCards(customerId: string = 'cust-hamza-01'): StoredCard[] {
    return this.db.getCards(customerId);
  }

  getCardById(cardId: string): StoredCard {
    const card = this.db.getCardById(cardId);
    if (!card) {
      throw new NotFoundException(`Card with ID ${cardId} not found`);
    }
    return card;
  }

  freezeCard(cardId: string): { status: string; operationId: string; card: StoredCard } {
    const card = this.getCardById(cardId);
    if (card.status === 'blocked_lost') {
      throw new ConflictException('Cannot freeze a blocked card');
    }
    const updated = this.db.freezeCard(cardId);
    return {
      status: updated.status,
      operationId: `op_freeze_${Date.now()}`,
      card: updated,
    };
  }

  unfreezeCard(cardId: string): { status: string; operationId: string; card: StoredCard } {
    const card = this.getCardById(cardId);
    if (card.status === 'blocked_lost') {
      throw new ConflictException('Cannot unfreeze a blocked card');
    }
    const updated = this.db.unfreezeCard(cardId);
    return {
      status: updated.status,
      operationId: `op_unfreeze_${Date.now()}`,
      card: updated,
    };
  }

  updateControls(cardId: string, dto: UpdateCardControlsDto): StoredCard {
    const card = this.getCardById(cardId);
    if (card.status === 'blocked_lost') {
      throw new ConflictException('Cannot update controls on a blocked card');
    }

    try {
      return this.db.updateCardControls(cardId, {
        ecommerce: dto.ecommerce,
        international: dto.international,
        atmLimit: dto.atmLimit?.amount,
        posLimit: dto.posLimit?.amount,
        ecommerceLimit: dto.ecommerceLimit?.amount,
      });
    } catch (err: any) {
      throw new UnprocessableEntityException(err.message);
    }
  }

  createPinSession(cardId: string): StoredPinSession {
    const card = this.getCardById(cardId);
    if (card.status === 'blocked_lost') {
      throw new ConflictException('Cannot set PIN on a blocked card');
    }
    return this.db.createPinSession(cardId);
  }

  reportLost(cardId: string, dto: ReportLostDto): { card: StoredCard; replacement: StoredCardReplacement } {
    this.getCardById(cardId);
    return this.db.reportCardLost(cardId, dto.reason || 'lost', dto.deliveryAddressId);
  }
}
