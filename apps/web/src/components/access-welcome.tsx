'use client';

import type { AccessPage } from '@auluniva/appearance/studio-document';
import { useAccessCopy } from './access-copy';
import { VolumeObject } from './apertura';

function splitTwoTone(text: string): [string, string | null] {
  const trimmed = text.trim();
  const dotIdx = trimmed.indexOf('.');
  if (dotIdx > 0 && dotIdx < trimmed.length - 1) {
    return [trimmed.slice(0, dotIdx + 1), trimmed.slice(dotIdx + 1).trim()];
  }
  const words = trimmed.split(/\s+/);
  if (words.length >= 2) {
    const mid = Math.ceil(words.length / 2);
    return [words.slice(0, mid).join(' '), words.slice(mid).join(' ')];
  }
  return [trimmed, null];
}

export function AccessWelcome({ page }: { page?: AccessPage }) {
  const copy = useAccessCopy('welcome', page);
  const Heading = copy.Heading;
  const [primary, secondary] = splitTwoTone(copy.title);

  return (
    <div className="workspace-intro access-welcome ap3-access-welcome">
      {copy.page
        .composition!.welcome.filter((piece) => piece.visible)
        .map((piece) => {
          if ('text' in piece)
            return piece.text[copy.locale] === null ? null : (
              <p key={piece.id} className="access-custom-copy" data-access-piece={piece.id}>
                {piece.text[copy.locale]}
              </p>
            );
          if (piece.id === 'title')
            return (
              <Heading
                key={piece.id}
                className="access-custom-heading ap3-access-title"
                data-title-size={copy.size}
                data-access-piece={piece.id}
                style={copy.style}
              >
                {primary}
                {secondary ? <em className="ap3-page-heading-secondary">{secondary}</em> : null}
              </Heading>
            );
          if (piece.id === 'description')
            return (
              <p key={piece.id} className="access-custom-copy ap3-access-lead" data-access-piece={piece.id}>
                {copy.description}
              </p>
            );
          if (piece.id === 'artwork') {
            return (
              <div key={piece.id} className="ap3-access-object">
                <VolumeObject kind="material" size="lg" float />
              </div>
            );
          }
          return (
            <p
              key={piece.id}
              className="access-welcome-note access-custom-copy"
              data-access-piece={piece.id}
            >
              {copy.note}
            </p>
          );
        })}
    </div>
  );
}
