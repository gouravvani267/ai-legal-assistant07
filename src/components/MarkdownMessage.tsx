import React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

interface MarkdownMessageProps {
  content: string;
  className?: string;
}

export const MarkdownMessage: React.FC<MarkdownMessageProps> = ({ content, className }) => {
  return (
    <div className={className}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ node, ...props }) => (
            <a {...props} className="underline hover:no-underline" target="_blank" rel="noreferrer" />
          ),
          code: ({ node, className, children, ...props }) => {
            const isInline = !className || !className.includes('language-');
            return (
              <code
                className={`${isInline ? 'px-1 py-0.5 rounded bg-muted' : 'block p-3 rounded bg-muted overflow-auto'} ${className || ''}`}
                {...props}
              >
                {children}
              </code>
            );
          },
          ul: ({ node, ...props }) => <ul className="list-disc pl-6 space-y-1" {...props} />,
          ol: ({ node, ...props }) => <ol className="list-decimal pl-6 space-y-1" {...props} />,
          blockquote: ({ node, ...props }) => (
            <blockquote className="border-l-2 pl-3 text-muted-foreground" {...props} />
          ),
          p: ({ node, ...props }) => <p className="leading-relaxed" {...props} />,
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
};

export default MarkdownMessage;


