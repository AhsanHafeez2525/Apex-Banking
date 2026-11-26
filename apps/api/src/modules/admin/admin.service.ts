import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import {
  InMemoryDbService,
  StoredStaffUser,
  StoredApproval,
  StoredMonitoringAlert,
  StoredAuditLog,
} from '../../common/data/in-memory-db.service.js';
import { CreateApprovalDto } from './dto/create-approval.dto.js';
import { DecideApprovalDto } from './dto/decide-approval.dto.js';
import { UpdateAlertDto } from './dto/update-alert.dto.js';
import { RevealPiiDto } from './dto/reveal-pii.dto.js';

@Injectable()
export class AdminService {
  constructor(private readonly db: InMemoryDbService) {}

  getMe(): StoredStaffUser {
    return this.db.getStaffMe('staff-01');
  }

  searchCustomers(q?: string): any[] {
    return this.db.searchCustomers(q);
  }

  getCustomer360(id: string): any {
    return this.db.getCustomer360(id);
  }

  revealPii(customerId: string, dto: RevealPiiDto): { value: string; expiresInSeconds: number } {
    return this.db.revealCustomerPii(customerId, 'staff-01', dto.field, dto.reason);
  }

  getApprovals(status?: string): StoredApproval[] {
    return this.db.getApprovals(status);
  }

  createApproval(dto: CreateApprovalDto): StoredApproval {
    return this.db.createApproval({
      ...dto,
      makerId: 'staff-01',
    });
  }

  decideApproval(id: string, dto: DecideApprovalDto, checkerId: string = 'staff-02'): StoredApproval {
    try {
      return this.db.decideApproval(id, checkerId, dto.decision, dto.note);
    } catch (err: any) {
      if (err.message?.includes('Self-approval')) {
        throw new ConflictException(err.message);
      }
      throw new NotFoundException(err.message || 'Approval request not found');
    }
  }

  getAlerts(status?: string, rule?: string): StoredMonitoringAlert[] {
    return this.db.getMonitoringAlerts(status, rule);
  }

  updateAlert(id: string, dto: UpdateAlertDto): StoredMonitoringAlert {
    try {
      return this.db.updateMonitoringAlert(id, dto);
    } catch (err: any) {
      throw new NotFoundException(err.message || 'Alert not found');
    }
  }

  getAuditLogs(actorId?: string, action?: string, targetId?: string): StoredAuditLog[] {
    return this.db.getAuditLogs({ actorId, action, targetId });
  }

  getComplaints(): any[] {
    return this.db.getComplaints('cust-hamza-01');
  }

  replyComplaint(id: string, body: string): any {
    return this.db.addComplaintMessage(id, 'staff', body, 'staff-01');
  }
}
