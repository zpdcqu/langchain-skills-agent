/**
 * WebSocket Event Types
 * Matches the backend event models
 */

export enum MessageType {
  CONNECT = "connect",
  CONNECTED = "connected",
  MESSAGE = "message",
  EVENT = "event",
  ERROR = "error",
}

export enum EventType {
  THINKING = "thinking",
  TEXT = "text",
  TOOL_CALL = "tool_call",
  TOOL_RESULT = "tool_result",
  DONE = "done",
  ERROR = "error",
}

export interface AgentConfig {
  model?: string;
  enableThinking?: boolean;
  thinkingBudget?: number;
  maxTokens?: number;
}

export interface ConnectRequest {
  sessionId?: string;
  config?: AgentConfig;
}

export interface MessageRequest {
  content: string;
  threadId?: string;
}

export interface SkillInfo {
  name: string;
  description: string;
  path: string;
}

export interface ConnectedResponse {
  sessionId: string;
  skills: SkillInfo[];
}

export interface ToolCallPayload {
  name: string;
  args: Record<string, unknown>;
  id: string;
}

export interface ToolResultPayload {
  name: string;
  content: string;
  success: boolean;
}

export interface ThinkingPayload {
  content: string;
  id: number;
}

export interface TextPayload {
  content: string;
}

export interface DonePayload {
  response: string;
}

export interface ErrorPayload {
  message: string;
}

export interface StreamEvent {
  eventType: EventType;
  payload: unknown;
  timestamp: number;
}

export interface ClientMessage {
  type: MessageType;
  data?: unknown;
}

export interface ServerMessage {
  type: MessageType;
  data?: unknown;
}
