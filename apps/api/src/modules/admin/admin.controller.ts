import { Controller, Get, Post, Patch, Param, Body, Query, Headers } from '@nestjs/common';
import { AdminService } from './admin.service.js';
import { RevealPiiDto } from './dto/reveal-pii.dto.js';
import { CreateApprovalDto } from './dto/create-approval.dto.js';
import { DecideApprovalDto } from './dto/decide-approval.dto.js';
import { UpdateAlertDto } from './dto/update-alert.dto.js';

@Controller('admin/v1')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('me')
  getMe() {
    return this.adminService.getMe();
  }

  @Get('customers')
  searchCustomers(@Query('q') q?: string) {
    return this.adminService.searchCustomers(q);
  }

  @Get('customers/:id')
  getCustomer360(@Param('id') id: string) {
    return this.adminService.getCustomer360(id);
  }

  @Post('customers/:id/reveal')
  revealPii(@Param('id') id: string, @Body() dto: RevealPiiDto) {
    return this.adminService.revealPii(id, dto);
  }

  @Get('approvals')
  getApprovals(@Query('status') status?: string) {
    return this.adminService.getApprovals(status);
  }

  @Post('approvals')
  createApproval(@Body() dto: CreateApprovalDto) {
    return this.adminService.createApproval(dto);
  }

  @Post('approvals/:id/approve')
  approveApproval(
    @Param('id') id: string,
    @Body() dto: { note?: string },
    @Headers('x-staff-id') staffId?: string,
  ) {
    return this.adminService.decideApproval(id, { decision: 'approved', note: dto.note }, staffId || 'staff-02');
  }

  @Post('approvals/:id/reject')
  rejectApproval(
    @Param('id') id: string,
    @Body() dto: { note?: string },
    @Headers('x-staff-id') staffId?: string,
  ) {
    return this.adminService.decideApproval(id, { decision: 'rejected', note: dto.note }, staffId || 'staff-02');
  }

  @Get('alerts')
  getAlerts(@Query('status') status?: string, @Query('rule') rule?: string) {
    return this.adminService.getAlerts(status, rule);
  }

  @Patch('alerts/:id')
  updateAlert(@Param('id') id: string, @Body() dto: UpdateAlertDto) {
    return this.adminService.updateAlert(id, dto);
  }

  @Get('audit-logs')
  getAuditLogs(
    @Query('actorId') actorId?: string,
    @Query('action') action?: string,
    @Query('targetId') targetId?: string,
  ) {
    return this.adminService.getAuditLogs(actorId, action, targetId);
  }

  @Get('complaints')
  getComplaints() {
    return this.adminService.getComplaints();
  }

  @Post('complaints/:id/messages')
  replyComplaint(@Param('id') id: string, @Body('body') body: string) {
    return this.adminService.replyComplaint(id, body);
  }
}
