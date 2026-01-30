/**
 * ThinkingPanel Component
 * Displays the agent's thinking process with collapsible sections
 */

import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { ChevronDown, ChevronRight, Brain } from 'lucide-react';

interface ThinkingPanelProps {
  thoughts: string[];
  className?: string;
}

export function ThinkingPanel({ thoughts, className = '' }: ThinkingPanelProps) {
  const [isExpanded, setIsExpanded] = useState(true);

  if (thoughts.length === 0) {
    return null;
  }

  // Merge all thoughts into a single content for better display
  const mergedContent = thoughts.join('');

  return (
    <div className={`border rounded-lg bg-muted/50 ${className}`}>
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center gap-2 p-3 text-left hover:bg-muted/80 transition-colors"
      >
        {isExpanded ? (
          <ChevronDown className="w-4 h-4" />
        ) : (
          <ChevronRight className="w-4 h-4" />
        )}
        <Brain className="w-4 h-4 text-purple-500" />
        <span className="font-medium text-sm">Thinking</span>
      </button>

      {isExpanded && (
        <div className="p-4 pt-0">
          <div className="pl-6 border-l-2 border-purple-200 dark:border-purple-800">
            <div className="prose prose-sm dark:prose-invert max-w-none">
              <ReactMarkdown>{mergedContent}</ReactMarkdown>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
