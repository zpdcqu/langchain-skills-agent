/**
 * useWebSocket Hook
 * Provides WebSocket connection management and event handling
 */

import { useEffect, useState, useCallback, useRef } from 'react';
import { websocketService } from '../services/websocket';
import { useAppDispatch } from '../store/hooks';
import {
  setConnecting,
  setConnected,
  setDisconnected,
  setConnectionError,
  handleStreamEvent,
} from '../store/agentSlice';
import { StreamEvent, ConnectRequest, MessageRequest, ConnectedResponse } from '../types/events';

interface UseWebSocketOptions {
  autoConnect?: boolean;
  onEvent?: (event: StreamEvent) => void;
  onConnected?: (response: ConnectedResponse) => void;
}

export function useWebSocket(options: UseWebSocketOptions = {}) {
  const { autoConnect = true, onEvent, onConnected: onConnectedCallback } = options;
  const dispatch = useAppDispatch();
  const [isConnected, setIsConnected] = useState(false);
  const handlersRegisteredRef = useRef(false);
  const connectAttemptedRef = useRef(false);

  console.log('[useWebSocket] Hook initialized, autoConnect:', autoConnect);

  useEffect(() => {
    if (!handlersRegisteredRef.current) {
      console.log('[useWebSocket] Registering event handlers');
      // Register event handlers
      const unsubscribeEvent = websocketService.onEvent((event) => {
        // Debug logging for all events
        console.log('[useWebSocket] Event received:', event.eventType, event);
        dispatch(handleStreamEvent(event));
        onEvent?.(event);
      });

      const unsubscribeConnection = websocketService.onConnectionChange((connected) => {
        setIsConnected(connected);
        if (connected) {
          dispatch(setConnecting());
        } else {
          dispatch(setDisconnected());
          connectAttemptedRef.current = false; // Reset on disconnect
        }
      });

      const unsubscribeConnected = websocketService.onConnected((response) => {
        console.log('[useWebSocket] Connected response received:', response);
        dispatch(setConnected({
          sessionId: response.sessionId,
          skills: response.skills,
        }));
        onConnectedCallback?.(response);
      });

      const unsubscribeError = websocketService.onError((error) => {
        dispatch(setConnectionError(error));
      });

      handlersRegisteredRef.current = true;

      return () => {
        unsubscribeEvent();
        unsubscribeConnection();
        unsubscribeConnected();
        unsubscribeError();
        handlersRegisteredRef.current = false;
      };
    }
  }, [dispatch, onEvent, onConnectedCallback]);

  useEffect(() => {
    // Only connect once when autoConnect is true
    if (autoConnect && !connectAttemptedRef.current) {
      console.log('[useWebSocket] Auto-connecting to WebSocket...');
      connectAttemptedRef.current = true;
      websocketService.connect();
    } else {
      console.log('[useWebSocket] Skipping connection, autoConnect:', autoConnect, 'alreadyAttempted:', connectAttemptedRef.current);
    }

    return () => {
      // Don't disconnect - let the service handle reconnection
    };
  }, [autoConnect]); // Only depend on autoConnect

  const connect = useCallback(() => {
    websocketService.connect();
  }, []);

  const disconnect = useCallback(() => {
    websocketService.disconnect();
  }, []);

  const sendConnect = useCallback((request: ConnectRequest) => {
    console.log('[useWebSocket] Sending connect message:', request);
    websocketService.sendConnect(request.sessionId || '', request.config);
  }, []);

  const sendMessage = useCallback((request: MessageRequest) => {
    websocketService.sendMessage(request.content, request.threadId);
  }, []);

  return {
    isConnected,
    connect,
    disconnect,
    sendConnect,
    sendMessage,
  };
}
