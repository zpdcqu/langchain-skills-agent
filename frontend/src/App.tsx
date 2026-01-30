/**
 * Main App Component
 * LangChain Skills Agent Web Interface
 */

import { useState, useEffect, useRef, KeyboardEvent, useCallback } from 'react';
import { useAgentStream } from './hooks/useAgentStream';
import { ThinkingPanel, ToolCallsPanel, ResponsePanel } from './components/panels';
import { Send, Loader2, Bot, User, Settings, Sparkles } from 'lucide-react';

function App() {
  // Debug log to verify App mount
  if (import.meta.env.DEV) {
    console.info('[App] Mounting Skills Agent App...');
  }

  const [input, setInput] = useState('');
  const [isConfigOpen, setIsConfigOpen] = useState(false);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const isAutoScrollingRef = useRef(false);

  const {
    isConnected,
    connectionStatus,
    sessionId,
    skills,
    messages,
    currentMessage,
    streamMessage,
  } = useAgentStream({
    onConnected: (id, skillsList) => {
      console.log('Connected with session:', id, 'Skills:', skillsList);
    },
    onError: (error) => {
      console.error('Agent error:', error);
    },
  });

  // Smart auto-scroll: only scroll if user is near bottom
  const scrollToBottom = useCallback((smooth = true) => {
    if (isAutoScrollingRef.current) return;

    const container = messagesContainerRef.current;
    if (!container) return;

    isAutoScrollingRef.current = true;

    if (smooth) {
      container.scrollTo({
        top: container.scrollHeight,
        behavior: 'smooth'
      });
    } else {
      container.scrollTop = container.scrollHeight;
    }

    // Reset flag after animation
    setTimeout(() => {
      isAutoScrollingRef.current = false;
    }, smooth ? 300 : 0);
  }, []);

  // Check if user is near bottom (within 100px)
  const isNearBottom = useCallback(() => {
    const container = messagesContainerRef.current;
    if (!container) return true;
    return container.scrollHeight - container.scrollTop - container.clientHeight < 100;
  }, []);

  // Auto-scroll to bottom when messages update (only if near bottom)
  useEffect(() => {
    if (isNearBottom()) {
      scrollToBottom(true);
    }
  }, [messages, currentMessage, isNearBottom, scrollToBottom]);

  const handleSend = () => {
    if (input.trim() && !currentMessage) {
      streamMessage(input.trim());
      setInput('');
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const isLoading = connectionStatus === 'connecting' || !!currentMessage;

  return (
    <div ref={messagesContainerRef} className="h-screen flex flex-col bg-background text-foreground overflow-y-auto">
      {/* Header */}
      <header className="border-b px-6 py-4 flex items-center justify-between bg-card sticky top-0 z-10 bg-card">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center">
            <Sparkles className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold">LangChain Skills Agent</h1>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <div
                className={`w-2 h-2 rounded-full ${
                  isConnected ? 'bg-green-500' : 'bg-red-500'
                }`}
              />
              <span>
                {connectionStatus === 'connected'
                  ? '已连接'
                  : connectionStatus === 'connecting'
                  ? '连接中...'
                  : '未连接'}
              </span>
              {skills.length > 0 && <span>• 已加载 {skills.length} 个技能</span>}
            </div>
          </div>
        </div>

        <button
          onClick={() => setIsConfigOpen(!isConfigOpen)}
          className="p-2 hover:bg-muted rounded-lg transition-colors"
          aria-label="Settings"
        >
          <Settings className="w-5 h-5" />
        </button>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        <div className="max-w-4xl mx-auto py-6 px-4 sm:px-6 space-y-6 min-h-[calc(100vh-200px)]">
            {messages.length === 0 && !currentMessage ? (
              <div className="min-h-[60vh] flex items-center justify-center">
                <div className="text-center space-y-4">
                  <div className="w-16 h-16 mx-auto rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center">
                    <Bot className="w-8 h-8 text-white" />
                  </div>
                  <h2 className="text-2xl font-bold">欢迎使用 Skills Agent</h2>
                  <p className="text-muted-foreground max-w-md">
                    我拥有多种专业技能，可以帮助您完成各种任务。试试让我提取新闻内容、分析数据或运行脚本。
                  </p>
                  {skills.length > 0 && (
                    <div className="pt-4">
                      <p className="text-sm text-muted-foreground mb-2">可用技能：</p>
                      <div className="flex flex-wrap gap-2 justify-center">
                        {skills.map((skill) => (
                          <span
                            key={skill.name}
                            className="px-3 py-1 bg-muted rounded-full text-sm"
                          >
                            {skill.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              messages
                .filter((msg) => !currentMessage || msg.id !== currentMessage.id)
                .map((message) => (
                <div key={message.id} className="space-y-4">
                  {/* User Message */}
                  <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center flex-shrink-0">
                      <User className="w-4 h-4 text-white" />
                    </div>
                    <div className="flex-1 pt-1">
                      <p className="text-sm">{message.content}</p>
                    </div>
                  </div>

                  {/* Assistant Response */}
                  <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center flex-shrink-0">
                      <Bot className="w-4 h-4 text-white" />
                    </div>
                    <div className="flex-1 space-y-4">
                      {message.thinking.length > 0 && (
                        <ThinkingPanel thoughts={message.thinking} />
                      )}

                      {message.toolCalls.length > 0 && (
                        <ToolCallsPanel toolCalls={message.toolCalls} />
                      )}

                      {message.response && <ResponsePanel content={message.response} />}

                      {message.isComplete === false && !message.response && (
                        <div className="flex items-center gap-2 text-muted-foreground text-sm">
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>思考中...</span>
                        </div>
                      )}

                      {message.error && (
                        <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg text-destructive text-sm">
                          {message.error}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}

            {/* Current streaming message */}
            {currentMessage && (
              <div className="space-y-4">
                <div className="flex gap-3">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center flex-shrink-0">
                    <Bot className="w-4 h-4 text-white" />
                  </div>
                  <div className="flex-1 space-y-4">
                    {currentMessage.thinking.length > 0 && (
                      <ThinkingPanel thoughts={currentMessage.thinking} />
                    )}

                    {currentMessage.toolCalls.length > 0 && (
                      <ToolCallsPanel toolCalls={currentMessage.toolCalls} />
                    )}

                    {currentMessage.response && (
                      <ResponsePanel content={currentMessage.response} />
                    )}

                    {!currentMessage.isComplete && (
                      <div className="flex items-center gap-2 text-muted-foreground text-sm">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>处理中...</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
        </div>
      </main>

      {/* Input Area */}
      <div className="border-t bg-card sticky bottom-0 p-4">
        <div className="max-w-4xl mx-auto">
          <div className="flex gap-3">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="输入您的消息... (按 Enter 发送，Shift+Enter 换行)"
                className="flex-1 resize-none rounded-lg border bg-background px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 min-h-[60px] max-h-[200px]"
                disabled={isLoading || !isConnected}
              />
              <button
                onClick={handleSend}
                disabled={!input.trim() || isLoading || !isConnected}
                className="px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
              >
                {isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                <span className="hidden sm:inline">发送</span>
              </button>
            </div>

            {!isConnected && (
              <p className="text-xs text-center text-muted-foreground mt-2">
                正在连接服务器...
              </p>
            )}
          </div>
        </div>

      {/* Settings Modal */}
      {isConfigOpen && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
          onClick={() => setIsConfigOpen(false)}
        >
          <div
            className="bg-card rounded-lg p-6 w-full max-w-md space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-xl font-bold">设置</h2>

            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium">会话 ID</label>
                <input
                  type="text"
                  value={sessionId}
                  readOnly
                  className="w-full mt-1 px-3 py-2 rounded-md border bg-muted text-sm"
                />
              </div>

              <div>
                <label className="text-sm font-medium">技能 ({skills.length})</label>
                <div className="mt-2 space-y-1 max-h-48 overflow-y-auto">
                  {skills.map((skill) => (
                    <div key={skill.name} className="px-3 py-2 bg-muted rounded-md text-sm">
                      <div className="font-medium">{skill.name}</div>
                      <div className="text-xs text-muted-foreground">{skill.description}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <button
              onClick={() => setIsConfigOpen(false)}
              className="w-full px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:opacity-90 transition-opacity"
            >
              关闭
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
