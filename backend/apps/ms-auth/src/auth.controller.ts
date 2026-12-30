import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { AUTH_PATTERNS } from '@app/common';
import { AuthService } from './auth.service';

@Controller()
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @MessagePattern(AUTH_PATTERNS.REGISTER)
  register(@Payload() payload: any) {
    return this.authService.register(payload);
  }

  @MessagePattern(AUTH_PATTERNS.LOGIN)
  login(@Payload() payload: { identifier: string; password: string }) {
    return this.authService.login(payload.identifier, payload.password);
  }

  @MessagePattern(AUTH_PATTERNS.GET_PROFILE)
  getProfile(@Payload() payload: { userId: string }) {
    return this.authService.getProfile(payload.userId);
  }

  @MessagePattern(AUTH_PATTERNS.UPDATE_PROFILE)
  updateProfile(@Payload() payload: any) {
    return this.authService.updateProfile(payload);
  }

  @MessagePattern(AUTH_PATTERNS.CHANGE_PASSWORD)
  changePassword(@Payload() payload: { userId: string; currentPassword: string; newPassword: string }) {
    return this.authService.changePassword(payload);
  }

  @MessagePattern(AUTH_PATTERNS.REQUEST_PASSWORD_RESET)
  requestPasswordReset(@Payload() payload: { identifier: string }) {
    return this.authService.requestPasswordReset(payload.identifier);
  }

  @MessagePattern(AUTH_PATTERNS.RESET_PASSWORD_WITH_TOKEN)
  resetPasswordWithToken(@Payload() payload: { token: string; newPassword: string }) {
    return this.authService.resetPasswordWithToken(payload);
  }

  @MessagePattern(AUTH_PATTERNS.SEND_CREDENTIALS_EMAIL)
  sendCredentialsEmail(
    @Payload()
    payload: {
      toEmail: string;
      fullName: string;
      roleName: string;
      loginEmail: string;
      pseudo?: string;
      tempPassword: string;
      loginUrl?: string;
    },
  ) {
    return this.authService.sendCredentialsEmail(payload);
  }

  @MessagePattern(AUTH_PATTERNS.ADMIN_RESET_PASSWORD)
  adminResetPassword(@Payload() payload: { userId: string; newPassword: string; actorId?: string }) {
    return this.authService.adminResetPassword(payload);
  }

  @MessagePattern(AUTH_PATTERNS.LIST_USERS)
  listUsers(@Payload() payload: { role?: string }) {
    return this.authService.listUsers(payload?.role);
  }

  @MessagePattern(AUTH_PATTERNS.GET_PARENT_CHILDREN)
  getParentChildren(@Payload() payload: { parentId: string }) {
    return this.authService.getParentChildren(payload.parentId);
  }

  @MessagePattern(AUTH_PATTERNS.LIST_PARENT_LINKS)
  listParentLinks() {
    return this.authService.listParentLinks();
  }

  @MessagePattern(AUTH_PATTERNS.LINK_PARENT_STUDENT)
  linkParentStudent(
    @Payload() payload: { parentId: string; studentId: string; relationshipType?: string; actorId?: string },
  ) {
    return this.authService.linkParentStudent(payload);
  }

  @MessagePattern(AUTH_PATTERNS.UNLINK_PARENT_STUDENT)
  unlinkParentStudent(@Payload() payload: { id: string; actorId?: string }) {
    return this.authService.unlinkParentStudent(payload.id, payload.actorId);
  }

  @MessagePattern(AUTH_PATTERNS.TOGGLE_STUDENT_FINANCE_ACCESS)
  toggleStudentFinanceAccess(
    @Payload() payload: { studentId: string; canStudentViewFinance: boolean; actorId?: string },
  ) {
    return this.authService.toggleStudentFinanceAccess(payload);
  }

  @MessagePattern(AUTH_PATTERNS.SET_USER_ACTIVE)
  setUserActive(
    @Payload() payload: { userId: string; isActive: boolean; reason?: string; actorId?: string },
  ) {
    return this.authService.setUserActive(payload);
  }
}
