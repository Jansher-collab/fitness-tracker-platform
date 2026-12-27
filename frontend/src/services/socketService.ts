import { io, Socket } from 'socket.io-client';
import { useAuthStore } from '../store/authStore';

class SocketService {
  private socket: Socket | null = null;

  connect(userId?: string): Socket | null {
    const token = useAuthStore.getState().tokens?.accessToken;
    if (!token) return null;

    if (!this.socket) {
      const serverUrl = import.meta.env.VITE_API_URL
        ? import.meta.env.VITE_API_URL.replace('/api/v1', '')
        : 'http://localhost:5000';

      this.socket = io(serverUrl, {
        auth: { token },
        autoConnect: true,
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 1000,
      });

      this.socket.on('connect', () => {
        const activeUserId = userId || useAuthStore.getState().user?.id;
        if (activeUserId) {
          this.socket?.emit('join_room', `user:${activeUserId}`);
        }
      });
    }

    return this.socket;
  }

  joinRoom(roomId: string): void {
    if (this.socket && this.socket.connected) {
      this.socket.emit('join_room', roomId);
    }
  }

  onNotification(callback: (data: Record<string, unknown>) => void): void {
    if (this.socket) {
      this.socket.on('notification', callback);
      this.socket.on('broadcast', callback);
    }
  }

  onMessage(callback: (message: Record<string, unknown>) => void): void {
    if (this.socket) {
      this.socket.on('message:new', callback);
    }
  }

  offMessage(callback: (message: Record<string, unknown>) => void): void {
    if (this.socket) {
      this.socket.off('message:new', callback);
    }
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  getSocket(): Socket | null {
    return this.socket;
  }
}

export const socketService = new SocketService();
export default socketService;
