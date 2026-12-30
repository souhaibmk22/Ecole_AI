import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { INSCRIPTION_PATTERNS } from '@app/common';
import { InscriptionService } from './inscription.service';

@Controller()
export class InscriptionController {
  constructor(private readonly inscriptionService: InscriptionService) { }

  @MessagePattern(INSCRIPTION_PATTERNS.CREATE_ENROLLMENT)
  createEnrollment(@Payload() payload: any) {
    return this.inscriptionService.createEnrollment(payload);
  }

  @MessagePattern(INSCRIPTION_PATTERNS.LIST_ENROLLMENTS)
  listEnrollments(@Payload() payload: { studentId?: string; status?: string }) {
    return this.inscriptionService.listEnrollments(payload || {});
  }

  @MessagePattern(INSCRIPTION_PATTERNS.GET_ENROLLMENT)
  getEnrollment(@Payload() payload: { id: string }) {
    return this.inscriptionService.getEnrollment(payload.id);
  }

  @MessagePattern(INSCRIPTION_PATTERNS.SUBMIT_ADMIN_DOSSIER)
  submitAdminDossier(@Payload() payload: any) {
    return this.inscriptionService.submitAdminDossier(payload);
  }

  @MessagePattern(INSCRIPTION_PATTERNS.LIST_DOCUMENTS)
  listDocuments(@Payload() payload: { enrollmentId: string }) {
    return this.inscriptionService.listDocuments(payload.enrollmentId);
  }

  @MessagePattern(INSCRIPTION_PATTERNS.ADD_DOCUMENT)
  addDocument(@Payload() payload: any) {
    return this.inscriptionService.addDocument(payload);
  }

  @MessagePattern(INSCRIPTION_PATTERNS.REVIEW_DOCUMENT)
  reviewDocument(@Payload() payload: any) {
    return this.inscriptionService.reviewDocument(payload);
  }

  @MessagePattern(INSCRIPTION_PATTERNS.DELETE_DOCUMENT)
  deleteDocument(@Payload() payload: { enrollmentId: string; docId: string; actorId?: string }) {
    return this.inscriptionService.deleteDocument(payload);
  }

  @MessagePattern(INSCRIPTION_PATTERNS.RECORD_PAYMENT)
  recordPayment(@Payload() payload: any) {
    return this.inscriptionService.recordPayment(payload);
  }

  @MessagePattern(INSCRIPTION_PATTERNS.UPDATE_PAYMENT_STATUS)
  updatePaymentStatus(@Payload() payload: any) {
    return this.inscriptionService.updatePaymentStatus(payload);
  }

  @MessagePattern(INSCRIPTION_PATTERNS.UPDATE_ACCESS_STATUS)
  updateAccessStatus(@Payload() payload: any) {
    return this.inscriptionService.updateAccessStatus(payload);
  }

  @MessagePattern(INSCRIPTION_PATTERNS.UPDATE_ITEM_ACCESS_STATUS)
  updateItemAccessStatus(@Payload() payload: any) {
    return this.inscriptionService.updateItemAccessStatus(payload);
  }

  @MessagePattern(INSCRIPTION_PATTERNS.UPDATE_DISCOUNT)
  updateDiscount(@Payload() payload: any) {
    return this.inscriptionService.updateDiscount(payload);
  }

  @MessagePattern(INSCRIPTION_PATTERNS.CHECK_STUDENT_ACCESS)
  checkStudentAccess(@Payload() payload: { studentId: string }) {
    return this.inscriptionService.checkStudentAccess(payload.studentId);
  }

  @MessagePattern(INSCRIPTION_PATTERNS.GET_FINANCES_SUMMARY)
  getFinancesSummary(@Payload() payload: { overduePage?: number; overdueLimit?: number }) {
    return this.inscriptionService.getFinancesSummary(payload || {});
  }

  @MessagePattern(INSCRIPTION_PATTERNS.CHECK_OVERDUE_PAYMENTS)
  checkOverduePayments(@Payload() payload: { actorId?: string }) {
    return this.inscriptionService.checkOverduePayments(payload?.actorId);
  }

  @MessagePattern(INSCRIPTION_PATTERNS.GET_RECEIPT_DETAILS)
  getReceiptDetails(@Payload() payload: { enrollmentId: string }) {
    return this.inscriptionService.getReceiptDetails(payload.enrollmentId);
  }
}

