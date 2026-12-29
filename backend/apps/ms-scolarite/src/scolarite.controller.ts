import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { SCOLARITE_PATTERNS } from '@app/common';
import { ScolariteService } from './scolarite.service';

@Controller()
export class ScolariteController {
  constructor(private readonly scolariteService: ScolariteService) {}

  @MessagePattern(SCOLARITE_PATTERNS.GET_STATS)
  getStats() {
    return this.scolariteService.getStats();
  }

  @MessagePattern(SCOLARITE_PATTERNS.LIST_CLASSES)
  listClasses() {
    return this.scolariteService.listClasses();
  }

  @MessagePattern(SCOLARITE_PATTERNS.CREATE_CLASS)
  createClass(@Payload() payload: any) {
    return this.scolariteService.createClass(payload);
  }

  @MessagePattern(SCOLARITE_PATTERNS.UPDATE_CLASS)
  updateClass(@Payload() payload: any) {
    return this.scolariteService.updateClass(payload);
  }

  @MessagePattern(SCOLARITE_PATTERNS.DELETE_CLASS)
  deleteClass(@Payload() payload: { id: string; actorId?: string }) {
    return this.scolariteService.deleteClass(payload.id, payload.actorId);
  }

  @MessagePattern(SCOLARITE_PATTERNS.GET_CLASS_MEMBERS)
  getClassMembers(@Payload() payload: { classGroupId: string }) {
    return this.scolariteService.getClassMembers(payload.classGroupId);
  }

  @MessagePattern(SCOLARITE_PATTERNS.ADD_CLASS_MEMBER)
  addClassMember(@Payload() payload: { classGroupId: string; studentId: string; actorId?: string }) {
    return this.scolariteService.addClassMember(payload);
  }

  @MessagePattern(SCOLARITE_PATTERNS.REMOVE_CLASS_MEMBER)
  removeClassMember(@Payload() payload: { classGroupId: string; studentId: string; actorId?: string }) {
    return this.scolariteService.removeClassMember(payload);
  }

  @MessagePattern(SCOLARITE_PATTERNS.LIST_ROOMS)
  listRooms() {
    return this.scolariteService.listRooms();
  }

  @MessagePattern(SCOLARITE_PATTERNS.LIST_TEACHER_SUBJECTS)
  listTeacherSubjects(@Payload() payload: { teacherId?: string }) {
    return this.scolariteService.listTeacherSubjects(payload?.teacherId);
  }

  @MessagePattern(SCOLARITE_PATTERNS.ASSIGN_TEACHER_SUBJECT)
  assignTeacherSubject(@Payload() payload: { teacherId: string; subjectId: string; actorId?: string }) {
    return this.scolariteService.assignTeacherSubject(payload);
  }

  @MessagePattern(SCOLARITE_PATTERNS.REMOVE_TEACHER_SUBJECT)
  removeTeacherSubject(@Payload() payload: { id: string; actorId?: string }) {
    return this.scolariteService.removeTeacherSubject(payload);
  }

  @MessagePattern(SCOLARITE_PATTERNS.LIST_SESSIONS)
  listSessions(@Payload() payload: any) {
    return this.scolariteService.listSessions(payload || {});
  }

  @MessagePattern(SCOLARITE_PATTERNS.CREATE_SESSION)
  createSession(@Payload() payload: any) {
    return this.scolariteService.createSession(payload);
  }

  @MessagePattern(SCOLARITE_PATTERNS.UPDATE_SESSION)
  updateSession(@Payload() payload: any) {
    return this.scolariteService.updateSession(payload);
  }

  @MessagePattern(SCOLARITE_PATTERNS.DELETE_SESSION)
  deleteSession(@Payload() payload: { id: string; actorId?: string }) {
    return this.scolariteService.deleteSession(payload.id, payload.actorId);
  }

  @MessagePattern(SCOLARITE_PATTERNS.GET_SESSION_ATTENDANCE)
  getSessionAttendance(@Payload() payload: { sessionId: string }) {
    return this.scolariteService.getSessionAttendance(payload.sessionId);
  }

  @MessagePattern(SCOLARITE_PATTERNS.MARK_ATTENDANCE)
  markAttendance(@Payload() payload: any) {
    return this.scolariteService.markAttendance(payload);
  }

  @MessagePattern(SCOLARITE_PATTERNS.MARK_TEACHER_PRESENCE)
  markTeacherPresence(@Payload() payload: any) {
    return this.scolariteService.markTeacherPresence(payload);
  }

  @MessagePattern(SCOLARITE_PATTERNS.GET_VIE_SCOLAIRE_SUMMARY)
  getVieScolaireSummary() {
    return this.scolariteService.getVieScolaireSummary();
  }

  @MessagePattern(SCOLARITE_PATTERNS.GET_STUDENT_ATTENDANCE)
  getStudentAttendance(@Payload() payload: { studentId: string }) {
    return this.scolariteService.getStudentAttendance(payload.studentId);
  }

  @MessagePattern(SCOLARITE_PATTERNS.GET_TEACHER_ATTENDANCE)
  getTeacherAttendance(@Payload() payload: { teacherId: string }) {
    return this.scolariteService.getTeacherAttendance(payload.teacherId);
  }

  @MessagePattern(SCOLARITE_PATTERNS.GET_ATTENDANCE_HISTORY)
  getAttendanceHistory(@Payload() payload: any) {
    return this.scolariteService.getAttendanceHistory(payload || {});
  }

  @MessagePattern(SCOLARITE_PATTERNS.GET_ATTENDANCE_PAGINATED)
  getAttendancePaginated(@Payload() payload: any) {
    return this.scolariteService.getAttendancePaginated(payload || {});
  }

  @MessagePattern(SCOLARITE_PATTERNS.LIST_AVAILABILITIES)
  listAvailabilities(@Payload() payload: { teacherId?: string }) {
    return this.scolariteService.listAvailabilities(payload?.teacherId);
  }

  @MessagePattern(SCOLARITE_PATTERNS.CREATE_AVAILABILITY)
  createAvailability(@Payload() payload: any) {
    return this.scolariteService.createAvailability(payload);
  }

  @MessagePattern(SCOLARITE_PATTERNS.DELETE_AVAILABILITY)
  deleteAvailability(@Payload() payload: { id: string; actorId?: string }) {
    return this.scolariteService.deleteAvailability(payload.id, payload.actorId);
  }

  @MessagePattern(SCOLARITE_PATTERNS.LIST_AUDIT_LOGS)
  listAuditLogs(@Payload() payload: { limit?: number }) {
    return this.scolariteService.listAuditLogs(payload?.limit);
  }

  @MessagePattern(SCOLARITE_PATTERNS.LIST_NOTIFICATIONS)
  listNotifications(@Payload() payload: { userId: string }) {
    return this.scolariteService.listNotifications(payload.userId);
  }

  @MessagePattern(SCOLARITE_PATTERNS.MARK_NOTIFICATION_READ)
  markNotificationRead(@Payload() payload: { id: string; userId?: string }) {
    return this.scolariteService.markNotificationRead(payload.id, payload.userId);
  }

  @MessagePattern(SCOLARITE_PATTERNS.MARK_ALL_NOTIFICATIONS_READ)
  markAllNotificationsRead(@Payload() payload: { userId: string }) {
    return this.scolariteService.markAllNotificationsRead(payload.userId);
  }

  // ==================== RÉUNIONS ADMINISTRATIVES ====================

  @MessagePattern(SCOLARITE_PATTERNS.LIST_MEETINGS)
  listMeetings(@Payload() payload: { targetAudience?: string }) {
    return this.scolariteService.listMeetings(payload?.targetAudience);
  }

  @MessagePattern(SCOLARITE_PATTERNS.CREATE_MEETING)
  createMeeting(@Payload() payload: any) {
    return this.scolariteService.createMeeting(payload);
  }

  @MessagePattern(SCOLARITE_PATTERNS.UPDATE_MEETING)
  updateMeeting(@Payload() payload: any) {
    return this.scolariteService.updateMeeting(payload);
  }

  @MessagePattern(SCOLARITE_PATTERNS.DELETE_MEETING)
  deleteMeeting(@Payload() payload: { id: string; actorId?: string }) {
    return this.scolariteService.deleteMeeting(payload.id, payload.actorId);
  }

  // ==================== DEMANDES DE COURS PARTICULIERS ====================

  @MessagePattern(SCOLARITE_PATTERNS.LIST_PRIVATE_REQUESTS)
  listPrivateRequests(@Payload() payload: { requesterId?: string; studentId?: string; status?: string }) {
    return this.scolariteService.listPrivateRequests(payload || {});
  }

  @MessagePattern(SCOLARITE_PATTERNS.CREATE_PRIVATE_REQUEST)
  createPrivateRequest(@Payload() payload: any) {
    return this.scolariteService.createPrivateRequest(payload);
  }

  @MessagePattern(SCOLARITE_PATTERNS.UPDATE_PRIVATE_REQUEST_STATUS)
  updatePrivateRequestStatus(@Payload() payload: any) {
    return this.scolariteService.updatePrivateRequestStatus(payload);
  }

  // ==================== PRISE DE RDV ADMINISTRATION ====================

  @MessagePattern(SCOLARITE_PATTERNS.LIST_APPOINTMENTS)
  listAppointments(@Payload() payload: { requesterId?: string; status?: string }) {
    return this.scolariteService.listAppointments(payload || {});
  }

  @MessagePattern(SCOLARITE_PATTERNS.CREATE_APPOINTMENT)
  createAppointment(@Payload() payload: any) {
    return this.scolariteService.createAppointment(payload);
  }

  @MessagePattern(SCOLARITE_PATTERNS.UPDATE_APPOINTMENT_STATUS)
  updateAppointmentStatus(@Payload() payload: any) {
    return this.scolariteService.updateAppointmentStatus(payload);
  }

  // ==================== ÉVALUATIONS DE COURS / ENSEIGNANTS ====================

  @MessagePattern(SCOLARITE_PATTERNS.LIST_EVALUATIONS)
  listEvaluations(@Payload() payload: { subjectId?: string; studentId?: string }) {
    return this.scolariteService.listEvaluations(payload || {});
  }

  @MessagePattern(SCOLARITE_PATTERNS.CREATE_EVALUATION)
  createEvaluation(@Payload() payload: any) {
    return this.scolariteService.createEvaluation(payload);
  }

  @MessagePattern(SCOLARITE_PATTERNS.REPORT_TEACHER_ABSENCE_ALERT)
  reportTeacherAbsenceAlert(@Payload() payload: any) {
    return this.scolariteService.reportTeacherAbsenceAlert(payload);
  }

  // ==================== CONTRATS & PAIE ENSEIGNANTS (DA) ====================

  @MessagePattern(SCOLARITE_PATTERNS.GET_TEACHER_PAYROLL_SUMMARY)
  getTeacherPayrollSummary(@Payload() payload: { teacherId: string }) {
    return this.scolariteService.getTeacherPayrollSummary(payload.teacherId);
  }

  @MessagePattern(SCOLARITE_PATTERNS.UPSERT_TEACHER_CONTRACT)
  upsertTeacherContract(@Payload() payload: any) {
    return this.scolariteService.upsertTeacherContract(payload);
  }

  @MessagePattern(SCOLARITE_PATTERNS.CREATE_TEACHER_PAYMENT)
  createTeacherPayment(@Payload() payload: any) {
    return this.scolariteService.createTeacherPayment(payload);
  }

  @MessagePattern(SCOLARITE_PATTERNS.MARK_TEACHER_PAYMENT_PAID)
  markTeacherPaymentPaid(@Payload() payload: any) {
    return this.scolariteService.markTeacherPaymentPaid(payload);
  }

  @MessagePattern(SCOLARITE_PATTERNS.CREATE_ROOM)
  createRoom(@Payload() payload: any) {
    return this.scolariteService.createRoom(payload);
  }

  @MessagePattern(SCOLARITE_PATTERNS.UPDATE_ROOM)
  updateRoom(@Payload() payload: any) {
    return this.scolariteService.updateRoom(payload);
  }

  @MessagePattern(SCOLARITE_PATTERNS.DELETE_ROOM)
  deleteRoom(@Payload() payload: { id: string }) {
    return this.scolariteService.deleteRoom(payload.id);
  }

  @MessagePattern(SCOLARITE_PATTERNS.GET_DIRECTION_BI)
  getDirectionBi() {
    return this.scolariteService.getDirectionBi();
  }

  @MessagePattern(SCOLARITE_PATTERNS.RECORD_SITE_VISIT)
  recordSiteVisit() {
    return this.scolariteService.recordSiteVisit();
  }

  @MessagePattern(SCOLARITE_PATTERNS.GET_SITE_VISITS)
  getSiteVisits() {
    return this.scolariteService.getSiteVisits();
  }

  @MessagePattern(SCOLARITE_PATTERNS.SUBMIT_PUBLIC_CONTACT)
  submitPublicContact(@Payload() payload: any) {
    return this.scolariteService.submitPublicContact(payload);
  }

  @MessagePattern(SCOLARITE_PATTERNS.SUBMIT_TEACHER_APPLICATION)
  submitTeacherApplication(@Payload() payload: any) {
    return this.scolariteService.submitTeacherApplication(payload);
  }

  @MessagePattern(SCOLARITE_PATTERNS.LIST_PUBLIC_INQUIRIES)
  listPublicInquiries() {
    return this.scolariteService.listPublicInquiries();
  }

  @MessagePattern(SCOLARITE_PATTERNS.SUBMIT_PRE_ENROLLMENT)
  submitPreEnrollment(@Payload() payload: any) {
    return this.scolariteService.submitPreEnrollment(payload);
  }

  @MessagePattern(SCOLARITE_PATTERNS.APPROVE_PRE_ENROLLMENT)
  approvePreEnrollment(@Payload() payload: any) {
    return this.scolariteService.approvePreEnrollment(payload);
  }

  @MessagePattern(SCOLARITE_PATTERNS.REJECT_PRE_ENROLLMENT)
  rejectPreEnrollment(@Payload() payload: any) {
    return this.scolariteService.rejectPreEnrollment(payload);
  }
}
