/**
 * Redux Agent Slice
 * Manages agent state including connection status, skills, messages, and streaming events
 */

import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import {
  SkillInfo,
  StreamEvent,
  ToolCallPayload,
  ToolResultPayload,
  ThinkingPayload,
  TextPayload,
} from '../types/events';

interface ToolCall {
  id: string;
  name: string;
  args: Record<string, unknown>;
  status: 'pending' | 'running' | 'success' | 'error';
  result?: string;
  timestamp: number;
}

interface AgentMessage {
  id: string;
  content: string;
  role: 'user' | 'assistant';
  timestamp: number;
  thinking: string[];
  toolCalls: ToolCall[];
  response: string;
  isComplete: boolean;
  error?: string;
}

interface ConnectionState {
  status: 'disconnected' | 'connecting' | 'connected' | 'error';
  error?: string;
}

interface AgentState {
  connection: ConnectionState;
  sessionId: string;
  skills: SkillInfo[];
  messages: AgentMessage[];
  currentMessage: AgentMessage | null;
}

const initialState: AgentState = {
  connection: {
    status: 'disconnected',
  },
  sessionId: '',
  skills: [],
  messages: [],
  currentMessage: null,
};

export const agentSlice = createSlice({
  name: 'agent',
  initialState,
  reducers: {
    setConnecting: (state) => {
      state.connection.status = 'connecting';
    },
    setConnected: (state, action: PayloadAction<{ sessionId: string; skills: SkillInfo[] }>) => {
      state.connection.status = 'connected';
      state.sessionId = action.payload.sessionId;
      state.skills = action.payload.skills;
    },
    setDisconnected: (state) => {
      state.connection.status = 'disconnected';
      state.sessionId = '';
      state.skills = [];
    },
    setConnectionError: (state, action: PayloadAction<string>) => {
      state.connection.status = 'error';
      state.connection.error = action.payload;
    },
    startMessage: (state, action: PayloadAction<string>) => {
      const message: AgentMessage = {
        id: Date.now().toString(),
        content: action.payload,
        role: 'assistant',
        timestamp: Date.now(),
        thinking: [],
        toolCalls: [],
        response: '',
        isComplete: false,
      };
      state.currentMessage = message;
      state.messages.push(message);
    },
    handleStreamEvent: (state, action: PayloadAction<StreamEvent>) => {
      if (!state.currentMessage) {
        console.warn('[agentSlice] No current message for event:', action.payload.eventType);
        return;
      }

      const { eventType, payload } = action.payload;

      // Debug logging for done event
      if (eventType === 'done') {
        console.log('[agentSlice] Processing DONE event, setting isComplete=true');
      }

      switch (eventType) {
        case 'thinking':
          const thinkingPayload = payload as ThinkingPayload;
          state.currentMessage.thinking.push(thinkingPayload.content);
          break;

        case 'text':
          const textPayload = payload as TextPayload;
          state.currentMessage.response += textPayload.content;
          break;

        case 'tool_call':
          const toolCallPayload = payload as ToolCallPayload;
          const existingCall = state.currentMessage.toolCalls.find(
            (tc) => tc.id === toolCallPayload.id
          );
          if (existingCall) {
            existingCall.args = toolCallPayload.args;
          } else {
            state.currentMessage.toolCalls.push({
              id: toolCallPayload.id,
              name: toolCallPayload.name,
              args: toolCallPayload.args,
              status: 'running',
              timestamp: Date.now(),
            });
          }
          break;

        case 'tool_result':
          const toolResultPayload = payload as ToolResultPayload;
          // Update all tool calls with this name to success/error
          state.currentMessage.toolCalls.forEach((tc) => {
            if (tc.name === toolResultPayload.name && tc.status === 'running') {
              tc.status = toolResultPayload.success ? 'success' : 'error';
              tc.result = toolResultPayload.content;
            }
          });
          break;

        case 'done':
          // Complete the current message
          if (state.currentMessage) {
            state.currentMessage.isComplete = true;
            // Find and update the message in messages array
            const msgIndex = state.messages.findIndex(m => m.id === state.currentMessage!.id);
            if (msgIndex !== -1) {
              state.messages[msgIndex].isComplete = true;
              // Copy over all current message fields to ensure sync
              state.messages[msgIndex].thinking = [...state.currentMessage.thinking];
              state.messages[msgIndex].toolCalls = [...state.currentMessage.toolCalls];
              state.messages[msgIndex].response = state.currentMessage.response;
            }
          }
          state.currentMessage = null;
          break;

        case 'error':
          const errorPayload = payload as { message: string };
          if (state.currentMessage) {
            state.currentMessage.error = errorPayload.message;
            state.currentMessage.isComplete = true;
            // Find and update the message in messages array
            const msgIndex = state.messages.findIndex(m => m.id === state.currentMessage!.id);
            if (msgIndex !== -1) {
              state.messages[msgIndex].error = errorPayload.message;
              state.messages[msgIndex].isComplete = true;
            }
          }
          state.currentMessage = null;
          break;
      }
    },
  },
});

export const {
  setConnecting,
  setConnected,
  setDisconnected,
  setConnectionError,
  startMessage,
  handleStreamEvent,
} = agentSlice.actions;

export default agentSlice.reducer;
