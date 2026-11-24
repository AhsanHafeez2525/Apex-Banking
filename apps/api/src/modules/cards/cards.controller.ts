import {
  Controller,
  Get,
  Post,
  Put,
  Param,
  Body,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger';
import { CardsService } from './cards.service.js';
import { UpdateCardControlsDto } from './dto/update-controls.dto.js';
import { ReportLostDto } from './dto/report-lost.dto.js';

@ApiTags('10. Debit Cards Management')
@Controller('cards')
export class CardsController {
  constructor(private readonly cardsService: CardsService) {}

  @Get()
  @ApiOperation({ summary: 'List customer debit cards (CRD-1)' })
  @ApiResponse({ status: 200, description: 'Cards retrieved successfully' })
  getCards() {
    const cards = this.cardsService.getCards();
    return { data: cards };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get debit card details by ID' })
  @ApiParam({ name: 'id', description: 'Card ID' })
  @ApiResponse({ status: 200, description: 'Card details' })
  @ApiResponse({ status: 404, description: 'Card not found' })
  getCard(@Param('id') id: string) {
    const card = this.cardsService.getCardById(id);
    return { data: card };
  }

  @Post(':id/freeze')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Freeze debit card instantly (CRD-2)' })
  @ApiParam({ name: 'id', description: 'Card ID' })
  @ApiResponse({ status: 200, description: 'Card frozen successfully' })
  @ApiResponse({ status: 409, description: 'Card is blocked permanently' })
  freezeCard(@Param('id') id: string) {
    return this.cardsService.freezeCard(id);
  }

  @Post(':id/unfreeze')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Unfreeze debit card with biometric signature (CRD-2, TC-CRD-02)' })
  @ApiParam({ name: 'id', description: 'Card ID' })
  @ApiResponse({ status: 200, description: 'Card unfrozen successfully' })
  @ApiResponse({ status: 409, description: 'Card is blocked permanently' })
  unfreezeCard(@Param('id') id: string) {
    return this.cardsService.unfreezeCard(id);
  }

  @Put(':id/controls')
  @ApiOperation({ summary: 'Update card controls and daily spending limits (CRD-4, DI-18)' })
  @ApiParam({ name: 'id', description: 'Card ID' })
  @ApiResponse({ status: 200, description: 'Controls updated successfully' })
  @ApiResponse({ status: 422, description: 'Limit exceeds bank maximum' })
  updateControls(
    @Param('id') id: string,
    @Body() dto: UpdateCardControlsDto,
  ) {
    const card = this.cardsService.updateControls(id, dto);
    return { data: card };
  }

  @Post(':id/pin-session')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Create secure processor PIN session (CRD-3)' })
  @ApiParam({ name: 'id', description: 'Card ID' })
  @ApiResponse({ status: 200, description: 'PIN session created' })
  createPinSession(@Param('id') id: string) {
    return this.cardsService.createPinSession(id);
  }

  @Post(':id/report-lost')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Report card lost or stolen and order replacement (CRD-5)' })
  @ApiParam({ name: 'id', description: 'Card ID' })
  @ApiResponse({ status: 200, description: 'Card blocked and replacement requested' })
  reportLost(
    @Param('id') id: string,
    @Body() dto: ReportLostDto,
  ) {
    return this.cardsService.reportLost(id, dto);
  }
}
