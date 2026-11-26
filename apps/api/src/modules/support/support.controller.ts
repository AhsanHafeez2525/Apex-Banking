import { Controller, Get, Post, Param, Body, Query } from '@nestjs/common';
import { SupportService } from './support.service.js';
import { CreateComplaintDto } from './dto/create-complaint.dto.js';
import { ReplyComplaintDto } from './dto/reply-complaint.dto.js';
import { BranchQueryDto } from './dto/branch-query.dto.js';

@Controller('v1')
export class SupportController {
  constructor(private readonly supportService: SupportService) {}

  @Get('faqs/categories')
  getFaqCategories() {
    return this.supportService.getFaqCategories();
  }

  @Get('faqs')
  getFaqs(@Query('categoryId') categoryId?: string, @Query('q') q?: string) {
    return this.supportService.getFaqs(categoryId, q);
  }

  @Get('complaint-categories')
  getComplaintCategories() {
    return this.supportService.getComplaintCategories();
  }

  @Post('complaints')
  createComplaint(@Body() dto: CreateComplaintDto) {
    return this.supportService.createComplaint('cust-hamza-01', dto);
  }

  @Get('complaints')
  getComplaints() {
    return this.supportService.getComplaints('cust-hamza-01');
  }

  @Get('complaints/:id')
  getComplaint(@Param('id') id: string) {
    return this.supportService.getComplaint(id);
  }

  @Post('complaints/:id/messages')
  replyComplaint(@Param('id') id: string, @Body() dto: ReplyComplaintDto) {
    return this.supportService.addMessage(id, dto, 'customer');
  }

  @Post('complaints/:id/reopen')
  reopenComplaint(@Param('id') id: string) {
    return this.supportService.reopenComplaint(id);
  }

  @Get('branches')
  getBranches(@Query() query: BranchQueryDto) {
    const lat = query.lat ? parseFloat(query.lat) : undefined;
    const lng = query.lng ? parseFloat(query.lng) : undefined;
    const radius = query.radiusKm ? parseFloat(query.radiusKm) : 20;
    return this.supportService.getBranches(lat, lng, radius, query.type || 'all', query.city);
  }

  @Get('cities')
  getCities() {
    return this.supportService.getCities();
  }
}
