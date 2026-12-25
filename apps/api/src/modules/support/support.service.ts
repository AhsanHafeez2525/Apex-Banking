import { Injectable, NotFoundException } from '@nestjs/common';
import {
  InMemoryDbService,
  StoredFaqCategory,
  StoredFaq,
  StoredComplaintCategory,
  StoredComplaint,
  StoredBranch,
} from '../../common/data/in-memory-db.service.js';
import { CreateComplaintDto } from './dto/create-complaint.dto.js';
import { ReplyComplaintDto } from './dto/reply-complaint.dto.js';

@Injectable()
export class SupportService {
  constructor(private readonly db: InMemoryDbService) {}

  getFaqCategories(): StoredFaqCategory[] {
    return this.db.getFaqCategories();
  }

  getFaqs(categoryId?: string, q?: string): StoredFaq[] {
    return this.db.getFaqs(categoryId, q);
  }

  getComplaintCategories(): StoredComplaintCategory[] {
    return this.db.getComplaintCategories();
  }

  createComplaint(customerId: string = 'cust-hamza-01', dto: CreateComplaintDto): StoredComplaint {
    return this.db.createComplaint({
      customerId,
      categoryId: dto.categoryId,
      subject: dto.subject,
      description: dto.description,
      transactionId: dto.transactionId,
    });
  }

  getComplaints(customerId: string = 'cust-hamza-01'): StoredComplaint[] {
    return this.db.getComplaints(customerId);
  }

  getComplaint(id: string): StoredComplaint {
    const complaint = this.db.getComplaintById(id);
    if (!complaint) throw new NotFoundException('Complaint not found');
    return complaint;
  }

  addMessage(id: string, dto: ReplyComplaintDto, actorType: 'customer' | 'staff' = 'customer'): StoredComplaint {
    try {
      return this.db.addComplaintMessage(id, actorType, dto.body);
    } catch (err: any) {
      throw new NotFoundException(err.message || 'Complaint not found');
    }
  }

  reopenComplaint(id: string): StoredComplaint {
    try {
      return this.db.reopenComplaint(id);
    } catch (err: any) {
      throw new NotFoundException(err.message || 'Complaint could not be reopened');
    }
  }

  getBranches(
    lat?: number,
    lng?: number,
    radiusKm: number = 20,
    type: string = 'all',
    city?: string,
  ): (StoredBranch & { distanceKm?: string })[] {
    return this.db.getBranches(lat, lng, radiusKm, type, city);
  }

  getCities(): string[] {
    return this.db.getCities();
  }
}
