/**
 * ResponsePanel Component
 * Displays the agent's text response with Markdown rendering
 */

import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { Copy, Check } from 'lucide-react';

interface ResponsePanelProps {
  content: string;
  className?: string;
}

export function ResponsePanel({ content, className = '' }: ResponsePanelProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!content) {
    return null;
  }

  return (
    <div className={`border rounded-lg ${className}`}>
      <div className="flex items-center justify-between p-3 border-b bg-muted/30">
        <span className="font-medium text-sm">响应</span>
        <button
          onClick={handleCopy}
          className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          {copied ? (
            <>
              <Check className="w-3 h-3" />
              已复制
            </>
          ) : (
            <>
              <Copy className="w-3 h-3" />
              复制
            </>
          )}
        </button>
      </div>

      <div className="p-4">
        <ReactMarkdown
          components={{
            code(props: any) {
              const { className, children, ...rest } = props;
              const match = /language-(\w+)/.exec(className || '');
              const language = match ? match[1] : '';
              const inline = !props.className; // Check if it's inline code

              return !inline && language ? (
                <div className="relative group">
                  <SyntaxHighlighter
                    language={language}
                    style={vscDarkPlus as any}
                    customStyle={{
                      margin: 0,
                      borderRadius: '0.375rem',
                      fontSize: '0.875rem',
                    }}
                    {...rest}
                  >
                    {String(children).replace(/\n$/, '')}
                  </SyntaxHighlighter>
                </div>
              ) : (
                <code
                  className="px-1.5 py-0.5 rounded bg-muted text-sm font-mono"
                  {...rest}
                >
                  {children}
                </code>
              );
            },
            p({ children }: any) {
              return <p className="mb-4 last:mb-0">{children}</p>;
            },
            ul({ children }: any) {
              return <ul className="list-disc list-inside mb-4 space-y-1">{children}</ul>;
            },
            ol({ children }: any) {
              return <ol className="list-decimal list-inside mb-4 space-y-1">{children}</ol>;
            },
            li({ children }: any) {
              return <li className="text-sm">{children}</li>;
            },
            h1({ children }: any) {
              return <h1 className="text-2xl font-bold mb-4">{children}</h1>;
            },
            h2({ children }: any) {
              return <h2 className="text-xl font-bold mb-3">{children}</h2>;
            },
            h3({ children }: any) {
              return <h3 className="text-lg font-semibold mb-2">{children}</h3>;
            },
            a({ children, href }: any) {
              return (
                <a
                  href={href}
                  className="text-blue-500 hover:underline"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {children}
                </a>
              );
            },
          }}
        >
          {content}
        </ReactMarkdown>
      </div>
    </div>
  );
}
