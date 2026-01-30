/**
 * ToolCallsPanel Component
 * Displays tool calls with status indicators and expandable details
 */

import { useState } from 'react';
import { ChevronDown, ChevronRight, Terminal, CheckCircle, XCircle, Loader2 } from 'lucide-react';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';

interface ToolCall {
  id: string;
  name: string;
  args: Record<string, unknown>;
  status: 'pending' | 'running' | 'success' | 'error';
  result?: string;
  timestamp: number;
}

interface ToolCallsPanelProps {
  toolCalls: ToolCall[];
  className?: string;
}

function getStatusIcon(status: ToolCall['status']) {
  switch (status) {
    case 'pending':
      return <Loader2 className="w-4 h-4 text-gray-400 animate-spin" />;
    case 'running':
      return <Loader2 className="w-4 h-4 text-yellow-500 animate-spin" />;
    case 'success':
      return <CheckCircle className="w-4 h-4 text-green-500" />;
    case 'error':
      return <XCircle className="w-4 h-4 text-red-500" />;
  }
}

function getToolIcon(_name: string) {
  return <Terminal className="w-4 h-4 text-blue-500" />;
}

export function ToolCallsPanel({ toolCalls, className = '' }: ToolCallsPanelProps) {
  const [expandedCalls, setExpandedCalls] = useState<Set<string>>(new Set());

  if (toolCalls.length === 0) {
    return null;
  }

  const toggleExpand = (id: string) => {
    setExpandedCalls((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const completedCount = toolCalls.filter(
    (tc) => tc.status === 'success' || tc.status === 'error'
  ).length;
  const runningCount = toolCalls.filter((tc) => tc.status === 'running').length;

  return (
    <div className={`border rounded-lg bg-muted/50 ${className}`}>
      <div className="flex items-center gap-2 p-3 border-b">
        <Terminal className="w-4 h-4" />
        <span className="font-medium text-sm">工具调用</span>
        <span className="text-xs text-muted-foreground">
          ({completedCount}/{toolCalls.length} 已完成{runningCount > 0 && `, ${runningCount} 运行中`})
        </span>
      </div>

      <div className="divide-y">
        {toolCalls.map((toolCall) => {
          const isExpanded = expandedCalls.has(toolCall.id);
          const hasResult = toolCall.result !== undefined;

          return (
            <div key={toolCall.id} className="hover:bg-muted/80 transition-colors">
              <button
                onClick={() => toggleExpand(toolCall.id)}
                className="w-full flex items-center gap-2 p-3 text-left"
              >
                {hasResult ? (
                  isExpanded ? (
                    <ChevronDown className="w-4 h-4 text-muted-foreground" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-muted-foreground" />
                  )
                ) : (
                  <div className="w-4" />
                )}
                {getStatusIcon(toolCall.status)}
                {getToolIcon(toolCall.name)}
                <span className="font-medium text-sm">{toolCall.name}</span>
                <span className="text-xs text-muted-foreground ml-auto">
                  {new Date(toolCall.timestamp).toLocaleTimeString()}
                </span>
              </button>

              {isExpanded && (
                <div className="px-3 pb-3 space-y-3">
                  {/* Arguments */}
                  <div>
                    <div className="text-xs font-medium text-muted-foreground mb-1">参数</div>
                    <SyntaxHighlighter
                      language="json"
                      style={vscDarkPlus}
                      customStyle={{
                        margin: 0,
                        borderRadius: '0.375rem',
                        fontSize: '0.75rem',
                      }}
                    >
                      {JSON.stringify(toolCall.args, null, 2)}
                    </SyntaxHighlighter>
                  </div>

                  {/* Result */}
                  {hasResult && (
                    <div>
                      <div className="text-xs font-medium text-muted-foreground mb-1">结果</div>
                      <div className="p-3 bg-muted rounded-md">
                        <pre className="text-xs overflow-x-auto whitespace-pre-wrap">
                          {toolCall.result}
                        </pre>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
