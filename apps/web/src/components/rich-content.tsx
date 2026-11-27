'use client';
import { common, createLowlight } from 'lowlight';
import { useEffect, useRef } from 'react';
import type { ContentFormat } from '../lib/rich-text';

const lowlight = createLowlight(common);
type Token = {
  type: string;
  value?: string;
  children?: Token[];
  properties?: { className?: unknown };
};
function appendTokens(parent: Node, tokens: Token[]) {
  for (const token of tokens) {
    if (token.type === 'text') parent.appendChild(document.createTextNode(token.value ?? ''));
    else if (token.type === 'element') {
      const span = document.createElement('span');
      const classes = token.properties?.className;
      if (Array.isArray(classes))
        span.className = classes
          .filter((value) => typeof value === 'string' && /^[a-z0-9_-]+$/i.test(value))
          .join(' ');
      appendTokens(span, token.children ?? []);
      parent.appendChild(span);
    }
  }
}

export function RichContent({ value, format }: { value: string; format?: ContentFormat }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (format !== 'html') return;
    root.current?.querySelectorAll('pre code').forEach((code) => {
      const language = Array.from(code.classList)
        .find((name) => name.startsWith('language-'))
        ?.slice(9);
      const text = code.textContent ?? '';
      if (!text.trim()) return;
      const tree =
        language && lowlight.registered(language)
          ? lowlight.highlight(language, text)
          : lowlight.highlightAuto(text);
      const fragment = document.createDocumentFragment();
      appendTokens(fragment, tree.children);
      code.replaceChildren(fragment);
    });
  }, [value, format]);
  return format === 'html' ? (
    <div ref={root} className="rich-content" dangerouslySetInnerHTML={{ __html: value }} />
  ) : (
    <div className="rich-content rich-content-plain">{value}</div>
  );
}
