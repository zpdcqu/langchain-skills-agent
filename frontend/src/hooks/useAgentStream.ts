/**
 * useAgentStream Hook
 * Combines WebSocket with Redux for complete agent interaction
 */

import { useEffect, useCallback } from 'react';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { startMessage } from '../store/agentSlice';
import { useWebSocket } from './useWebSocket';

interface UseAgentStreamOptions {
  onConnected?: (sessionId: string, skills: unknown[]) => void;
  onError?: (error: string) => void;
}

export function useAgentStream(options: UseAgentStreamOptions = {}) {
  const { onConnected, onError } = options;
  const dispatch = useAppDispatch();

  // Get state from Redux
  const connection = useAppSelector((state) => state.agent.connection);
  const sessionId = useAppSelector((state) => state.agent.sessionId);
  const skills = useAppSelector((state) => state.agent.skills);
  const messages = useAppSelector((state) => state.agent.messages);
  const currentMessage = useAppSelector((state) => state.agent.currentMessage);

  // Setup WebSocket
  const { isConnected, sendConnect, sendMessage } = useWebSocket({
    onEvent: (event) => {
      if (event.eventType === 'error') {
        onError?.((event.payload as { message: string }).message);
      }
    },
  });

  // Handle connection state sync
  useEffect(() => {
    if (isConnected && connection.status === 'connected') {
      onConnected?.(sessionId, skills);
    } else if (!isConnected && connection.status === 'error') {
      onError?.(connection.error || 'Connection error');
    }
  }, [isConnected, connection, sessionId, skills, onConnected, onError]);

  // Auto-send connect message when WebSocket connects
  useEffect(() => {
    if (isConnected && !sessionId) {
      sendConnect({ sessionId: '', config: undefined });
    }
  }, [isConnected, sessionId, sendConnect]);

  const streamMessage = useCallback(
    (content: string, threadId: string = 'default') => {
      dispatch(startMessage(content));
      sendMessage({ content, threadId });
    },
    [dispatch, sendMessage]
  );

  return {
    // Connection state
    isConnected,
    connectionStatus: connection.status,
    sessionId,
    skills,

    // Messages
    messages,
    currentMessage,

    // Actions
    streamMessage,
  };
}
