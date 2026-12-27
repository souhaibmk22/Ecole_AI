import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({
  cors: {
    origin: '*',
    credentials: true,
  },
  transports: ['websocket', 'polling'],
})
export class RealtimeGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;

  private readonly logger = new Logger(RealtimeGateway.name);

  constructor(private readonly jwtService: JwtService) {}

  async handleConnection(client: Socket) {
    try {
      const rawToken =
        (client.handshake.auth?.token as string) ||
        (client.handshake.query?.token as string) ||
        (client.handshake.headers?.authorization?.replace(/^Bearer\s+/i, '') as string);

      if (!rawToken) {
        this.logger.warn(`Socket refusée (token manquant) : ${client.id}`);
        client.disconnect(true);
        return;
      }

      const payload = await this.jwtService.verifyAsync(rawToken);
      const userId = payload?.sub || payload?.userId || payload?.id;
      const role = payload?.role || 'ETUDIANT';
      if (!userId) {
        client.disconnect(true);
        return;
      }

      client.data.user = { id: userId, role };
      client.join(`user:${userId}`);
      this.logger.log(`Socket connectée : ${client.id} (user=${userId}, role=${role})`);
    } catch {
      this.logger.warn(`Socket refusée (JWT invalide) : ${client.id}`);
      client.disconnect(true);
    }
  }

  handleDisconnect(client: Socket) {
    const uid = client.data?.user?.id;
    if (uid) {
      this.logger.log(`Socket déconnectée : ${client.id} (user=${uid})`);
    }
  }

  @SubscribeMessage('conversation:join')
  handleJoinConversation(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { conversationId: string },
  ) {
    if (!payload?.conversationId) return { ok: false };
    client.join(`conv:${payload.conversationId}`);
    return { ok: true, room: `conv:${payload.conversationId}` };
  }

  @SubscribeMessage('conversation:leave')
  handleLeaveConversation(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { conversationId: string },
  ) {
    if (!payload?.conversationId) return { ok: false };
    client.leave(`conv:${payload.conversationId}`);
    return { ok: true };
  }

  @SubscribeMessage('typing:start')
  handleTypingStart(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { conversationId: string; userName?: string },
  ) {
    const user = client.data?.user;
    if (!user || !payload?.conversationId) return;
    client.to(`conv:${payload.conversationId}`).emit('typing:start', {
      conversationId: payload.conversationId,
      userId: user.id,
      userName: payload.userName || '',
    });
  }

  @SubscribeMessage('typing:stop')
  handleTypingStop(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { conversationId: string },
  ) {
    const user = client.data?.user;
    if (!user || !payload?.conversationId) return;
    client.to(`conv:${payload.conversationId}`).emit('typing:stop', {
      conversationId: payload.conversationId,
      userId: user.id,
    });
  }

  // ==================== ÉMISSIONS SERVEUR ====================

  emitNewMessage(conversationId: string, message: any) {
    if (!this.server || !conversationId) return;
    this.server.to(`conv:${conversationId}`).emit('message:new', {
      conversationId,
      message,
    });
    // Émettre aussi un signal global de rafraîchissement des compteurs non lus
    this.server.emit('conversations:updated', { conversationId });
  }

  emitConversationRead(conversationId: string, userId: string) {
    if (!this.server || !conversationId) return;
    this.server.to(`conv:${conversationId}`).emit('message:read', {
      conversationId,
      userId,
    });
  }

  emitNotification(userId: string, notification: any) {
    if (!this.server || !userId) return;
    this.server.to(`user:${userId}`).emit('notification:new', notification);
  }

  emitNotificationRefresh(scope: string, payload?: any) {
    if (!this.server) return;
    this.server.emit('notifications:refresh', { scope, ...(payload || {}) });
  }
}
