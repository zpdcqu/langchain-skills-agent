/**
 * WebSocket Service
 * Manages WebSocket connection to the backend
 */

import {
  MessageType,
  ClientMessage,
  ConnectRequest,
  ConnectedResponse,
  ServerMessage,
  StreamEvent,
} from '../types/events';

export type WebSocketEventHandler = (event: StreamEvent) => void;
export type ConnectionChangeHandler = (connected: boolean) => void;
export type ErrorHandler = (error: string) => void;
export type ConnectedHandler = (response: ConnectedResponse) => void;

class WebSocketService {
  private ws: WebSocket | null = null;
  private url: string;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000;
  private eventHandlers: Set<WebSocketEventHandler> = new Set();
  private connectionHandlers: Set<ConnectionChangeHandler> = new Set();
  private errorHandlers: Set<ErrorHandler> = new Set();
  private connectedHandlers: Set<ConnectedHandler> = new Set();
  private isManualClose = false;

  constructor(url: string = 'ws://localhost:8000/api/ws/chat') {
    this.url = url;
  }

  connect(): void {
    console.info('[WebSocketService] Attempting to connect to:', this.url);
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      console.info('[WebSocketService] Already connected or connecting. ReadyState:', this.ws.readyState);
      return;
    }

    this.isManualClose = false;
    console.info('[WebSocketService] Creating new WebSocket...');
    this.ws = new WebSocket(this.url);
    console.info('[WebSocketService] WebSocket created, readyState:', this.ws.readyState);

    this.ws.onopen = () => {
      console.info('[WebSocketService] WebSocket connected successfully');
      this.reconnectAttempts = 0;
      this.notifyConnectionChange(true);
    };

    this.ws.onmessage = (event) => {
      try {
        const message: ServerMessage = JSON.parse(event.data);
        this.handleMessage(message);
      } catch (error) {
        console.error('Failed to parse WebSocket message:', error);
      }
    };

    this.ws.onclose = () => {
      console.log('[WebSocketService] WebSocket disconnected');
      this.notifyConnectionChange(false);

      if (!this.isManualClose && this.reconnectAttempts < this.maxReconnectAttempts) {
        this.reconnectAttempts++;
        console.log(`[WebSocketService] Reconnecting... attempt ${this.reconnectAttempts}`);
        setTimeout(() => this.connect(), this.reconnectDelay * this.reconnectAttempts);
      }
    };

    this.ws.onerror = (error) => {
      console.error('[WebSocketService] WebSocket error:', error);
    };
  }

  disconnect(): void {
    this.isManualClose = true;
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  sendConnect(sessionId: string, config?: ConnectRequest['config']): void {
    console.log('[WebSocketService] Sending CONNECT message:', { sessionId, config });
    this.send({
      type: MessageType.CONNECT,
      data: { sessionId, config },
    } as ClientMessage);
  }

  sendMessage(content: string, threadId: string = 'default'): void {
    this.send({
      type: MessageType.MESSAGE,
      data: { content, threadId },
    } as ClientMessage);
  }

  private send(message: ClientMessage): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      console.log('[WebSocketService] Sending message:', message);
      this.ws.send(JSON.stringify(message));
    } else {
      console.error('[WebSocketService] Cannot send, WebSocket is not connected. readyState:', this.ws?.readyState);
    }
  }

  private handleMessage(message: ServerMessage): void {
    // Debug logging for all incoming messages
    console.log('[WebSocketService] Received message:', message.type, message.data);

    if (message.type === MessageType.EVENT && message.data) {
      const event = message.data as StreamEvent;
      // Log done events specifically
      if (event.eventType === 'done') {
        console.log('[WebSocketService] Received DONE event:', event);
      }
      this.notifyEvent(event);
    } else if (message.type === MessageType.CONNECTED && message.data) {
      const response = message.data as ConnectedResponse;
      this.notifyConnected(response);
    } else if (message.type === MessageType.ERROR) {
      const error = message.data as { message: string };
      this.notifyError(error.message);
    }
  }

  onEvent(handler: WebSocketEventHandler): () => void {
    this.eventHandlers.add(handler);
    return () => this.eventHandlers.delete(handler);
  }

  onConnectionChange(handler: ConnectionChangeHandler): () => void {
    this.connectionHandlers.add(handler);
    return () => this.connectionHandlers.delete(handler);
  }

  onError(handler: ErrorHandler): () => void {
    this.errorHandlers.add(handler);
    return () => this.errorHandlers.delete(handler);
  }

  onConnected(handler: ConnectedHandler): () => void {
    this.connectedHandlers.add(handler);
    return () => this.connectedHandlers.delete(handler);
  }

  private notifyEvent(event: StreamEvent): void {
    this.eventHandlers.forEach((handler) => handler(event));
  }

  private notifyConnectionChange(connected: boolean): void {
    this.connectionHandlers.forEach((handler) => handler(connected));
  }

  private notifyError(error: string): void {
    this.errorHandlers.forEach((handler) => handler(error));
  }

  private notifyConnected(response: ConnectedResponse): void {
    this.connectedHandlers.forEach((handler) => handler(response));
  }

  isConnected(): boolean {
    return this.ws !== null && this.ws.readyState === WebSocket.OPEN;
  }
}

// Singleton instance
export const websocketService = new WebSocketService();
