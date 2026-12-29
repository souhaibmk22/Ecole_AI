import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { PEDAGOGIE_PATTERNS } from '@app/common';
import { PedagogieService } from './pedagogie.service';

@Controller()
export class PedagogieController {
  constructor(private readonly pedagogieService: PedagogieService) {}

  // ==================== COURS & RESSOURCES (E09) ====================

  @MessagePattern(PEDAGOGIE_PATTERNS.LIST_MATERIALS)
  listMaterials(@Payload() payload: any) {
    return this.pedagogieService.listMaterials(payload || {});
  }

  @MessagePattern(PEDAGOGIE_PATTERNS.CREATE_MATERIAL)
  createMaterial(@Payload() payload: any) {
    return this.pedagogieService.createMaterial(payload);
  }

  @MessagePattern(PEDAGOGIE_PATTERNS.UPDATE_MATERIAL)
  updateMaterial(@Payload() payload: any) {
    return this.pedagogieService.updateMaterial(payload);
  }

  @MessagePattern(PEDAGOGIE_PATTERNS.DELETE_MATERIAL)
  deleteMaterial(@Payload() payload: { id: string; actorId?: string }) {
    return this.pedagogieService.deleteMaterial(payload.id, payload.actorId);
  }

  @MessagePattern(PEDAGOGIE_PATTERNS.RECORD_MATERIAL_VIEW)
  recordMaterialView(@Payload() payload: { materialId: string; studentId: string }) {
    return this.pedagogieService.recordMaterialView(payload.materialId, payload.studentId);
  }

  @MessagePattern(PEDAGOGIE_PATTERNS.GET_MATERIAL_PROGRESS)
  getMaterialProgress(@Payload() payload: { materialId: string }) {
    return this.pedagogieService.getMaterialProgress(payload.materialId);
  }

  @MessagePattern(PEDAGOGIE_PATTERNS.NOTIFY_UNVIEWED_STUDENTS)
  notifyUnviewedStudents(@Payload() payload: { materialId: string; actorId?: string }) {
    return this.pedagogieService.notifyUnviewedStudents(payload);
  }

  @MessagePattern(PEDAGOGIE_PATTERNS.UNLOCK_PAID_MATERIAL)
  unlockPaidMaterial(@Payload() payload: { materialId: string; studentId: string; actorId?: string }) {
    return this.pedagogieService.unlockPaidMaterial(payload);
  }

  // ==================== DEVOIRS & CORRECTIONS (E10) ====================

  @MessagePattern(PEDAGOGIE_PATTERNS.LIST_ASSIGNMENTS)
  listAssignments(@Payload() payload: any) {
    return this.pedagogieService.listAssignments(payload || {});
  }

  @MessagePattern(PEDAGOGIE_PATTERNS.CREATE_ASSIGNMENT)
  createAssignment(@Payload() payload: any) {
    return this.pedagogieService.createAssignment(payload);
  }

  @MessagePattern(PEDAGOGIE_PATTERNS.UPDATE_ASSIGNMENT)
  updateAssignment(@Payload() payload: any) {
    return this.pedagogieService.updateAssignment(payload);
  }

  @MessagePattern(PEDAGOGIE_PATTERNS.DELETE_ASSIGNMENT)
  deleteAssignment(@Payload() payload: { id: string; actorId?: string }) {
    return this.pedagogieService.deleteAssignment(payload.id, payload.actorId);
  }

  @MessagePattern(PEDAGOGIE_PATTERNS.PUBLISH_SOLUTION)
  publishSolution(@Payload() payload: any) {
    return this.pedagogieService.publishSolution(payload);
  }

  @MessagePattern(PEDAGOGIE_PATTERNS.LIST_SUBMISSIONS)
  listSubmissions(@Payload() payload: { assignmentId: string }) {
    return this.pedagogieService.listSubmissions(payload.assignmentId);
  }

  @MessagePattern(PEDAGOGIE_PATTERNS.SUBMIT_ASSIGNMENT)
  submitAssignment(@Payload() payload: any) {
    return this.pedagogieService.submitAssignment(payload);
  }

  @MessagePattern(PEDAGOGIE_PATTERNS.GRADE_SUBMISSION)
  gradeSubmission(@Payload() payload: any) {
    return this.pedagogieService.gradeSubmission(payload);
  }

  @MessagePattern(PEDAGOGIE_PATTERNS.GET_STUDENT_GRADES)
  getStudentGrades(@Payload() payload: { studentId: string }) {
    return this.pedagogieService.getStudentGrades(payload.studentId);
  }

  @MessagePattern(PEDAGOGIE_PATTERNS.LIST_STUDENT_REPORTS)
  listStudentReports(@Payload() payload: { studentId: string }) {
    return this.pedagogieService.listStudentReports(payload.studentId);
  }

  @MessagePattern(PEDAGOGIE_PATTERNS.CREATE_STUDENT_REPORT)
  createStudentReport(@Payload() payload: any) {
    return this.pedagogieService.createStudentReport(payload);
  }

  // ==================== MESSAGERIE INTERNE & PROTECTION DES MINEURS ====================

  @MessagePattern(PEDAGOGIE_PATTERNS.LIST_CONVERSATIONS)
  listConversations(@Payload() payload: { userId: string }) {
    return this.pedagogieService.listConversations(payload.userId);
  }

  @MessagePattern(PEDAGOGIE_PATTERNS.LIST_SUPERVISED_CONVERSATIONS)
  listSupervisedConversations(@Payload() payload: any) {
    return this.pedagogieService.listSupervisedConversations(payload);
  }

  @MessagePattern(PEDAGOGIE_PATTERNS.GET_OR_CREATE_DIRECT)
  getOrCreateDirect(@Payload() payload: { userId: string; targetUserId: string; initialSubject?: string }) {
    return this.pedagogieService.getOrCreateDirectConversation(payload);
  }

  @MessagePattern(PEDAGOGIE_PATTERNS.CREATE_SUPERVISED_CONVERSATION)
  createSupervisedConversation(@Payload() payload: any) {
    return this.pedagogieService.createSupervisedConversation(payload);
  }

  @MessagePattern(PEDAGOGIE_PATTERNS.CREATE_CLASS_CONVERSATION)
  createClassConversation(@Payload() payload: { classGroupId: string; title?: string; actorId: string }) {
    return this.pedagogieService.createClassConversation(payload);
  }

  @MessagePattern(PEDAGOGIE_PATTERNS.LIST_MESSAGES)
  listMessages(@Payload() payload: { conversationId: string; userId?: string; page?: number; limit?: number }) {
    return this.pedagogieService.listMessages(payload);
  }

  @MessagePattern(PEDAGOGIE_PATTERNS.SEND_MESSAGE)
  sendMessage(@Payload() payload: any) {
    return this.pedagogieService.sendMessage(payload);
  }

  @MessagePattern(PEDAGOGIE_PATTERNS.MARK_CONVERSATION_READ)
  markConversationRead(@Payload() payload: { conversationId: string; userId: string }) {
    return this.pedagogieService.markConversationRead(payload.conversationId, payload.userId);
  }

  @MessagePattern(PEDAGOGIE_PATTERNS.GET_UNREAD_COUNT)
  getUnreadCount(@Payload() payload: { userId: string }) {
    return this.pedagogieService.getUnreadCount(payload.userId);
  }

  @MessagePattern(PEDAGOGIE_PATTERNS.SYNC_AUTO_CHANNELS)
  syncAutoChannels(@Payload() payload: { classGroupId?: string; actorId?: string }) {
    return this.pedagogieService.syncAutoChannels(payload || {});
  }

  @MessagePattern(PEDAGOGIE_PATTERNS.LIST_AUTO_CHANNELS)
  listAutoChannels() {
    return this.pedagogieService.listAutoChannels();
  }
}
