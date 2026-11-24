import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common';
import {
  ApiAcceptedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { StatementsService } from './statements.service.js';
import {
  RequestStatementDto,
  RequestStatementResponseDto,
  StatementDetailResponseDto,
  StatementsListResponseDto,
} from './dto/statement.dto.js';

@ApiTags('6. e-Statements (PDF)')
@Controller('v1')
export class StatementsController {
  constructor(private readonly statementsService: StatementsService) {}

  @Post('accounts/:id/statements')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({
    summary: 'Request asynchronous statement generation for a month',
    description:
      'Enqueues statement creation for any of the last 24 months. Returns 202 Accepted with statementId.',
  })
  @ApiParam({ name: 'id', example: 'acc-0193f-current' })
  @ApiAcceptedResponse({ type: RequestStatementResponseDto })
  async requestStatement(
    @Param('id') accountId: string,
    @Body() dto: RequestStatementDto,
  ): Promise<RequestStatementResponseDto> {
    return this.statementsService.requestStatement(accountId, dto);
  }

  @Get('accounts/:id/statements')
  @ApiOperation({
    summary: 'List statement availability & generation status for the last 24 months',
    description: 'Lists all 24 past months with statuses: available, queued, generating, ready, failed.',
  })
  @ApiParam({ name: 'id', example: 'acc-0193f-current' })
  @ApiOkResponse({ type: StatementsListResponseDto })
  async listStatements(
    @Param('id') accountId: string,
  ): Promise<StatementsListResponseDto> {
    return this.statementsService.listStatements(accountId);
  }

  @Get('statements/:id')
  @ApiOperation({
    summary: 'Get single statement details with fresh 5-minute pre-signed download URL',
    description: 'Returns download URL valid for 300 seconds (5 min) when status is ready.',
  })
  @ApiParam({ name: 'id', example: 'stmt-0193f-2026-10' })
  @ApiOkResponse({ type: StatementDetailResponseDto })
  async getStatementDetail(
    @Param('id') statementId: string,
  ): Promise<StatementDetailResponseDto> {
    return this.statementsService.getStatementDetail(statementId);
  }
}
