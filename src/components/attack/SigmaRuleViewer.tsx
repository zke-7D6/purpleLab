import React from 'react';

interface SigmaRuleViewerProps {
  yaml: string;
  title?: string;
}

export const SigmaRuleViewer: React.FC<SigmaRuleViewerProps> = ({ yaml, title }) => {
  const highlightYaml = (text: string) => {
    return text.split('\n').map((line, i) => {
      // Comments
      if (line.trimStart().startsWith('#')) return <div key={i} className="sigma-comment">{line}</div>;

      // Key: value pairs
      const keyMatch = line.match(/^(\s*)([\w\-]+)(\s*:\s*)(.*)/);
      if (keyMatch) {
        const [, indent, key, colon, val] = keyMatch;
        const isList = val.trim() === '' || val.trim() === '|';
        return (
          <div key={i}>
            {indent}<span className="sigma-key">{key}</span>{colon}
            {!isList && <span className="sigma-value">{val}</span>}
            {isList && val.trim() === '|' && <span className="sigma-comment">|</span>}
          </div>
        );
      }

      // List items
      if (line.trimStart().startsWith('- ')) {
        const indent = line.match(/^(\s*)/)?.[1] || '';
        const value = line.trimStart().substring(2);
        return <div key={i}>{indent}<span className="text-slate-400">- </span><span className="sigma-string">{value}</span></div>;
      }

      // Continuation / plain text
      return <div key={i} className="sigma-value">{line}</div>;
    });
  };

  return (
    <div className="terminal rounded-md overflow-hidden">
      {title && (
        <div className="terminal-header">
          <span className="text-xs text-slate-400 font-mono">{title}</span>
        </div>
      )}
      <div className="sigma-block !rounded-none !border-0">
        {highlightYaml(yaml)}
      </div>
    </div>
  );
};
