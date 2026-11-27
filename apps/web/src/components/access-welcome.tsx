'use client';
import type { AccessPage } from '@auluniva/appearance/studio-document';
import { useAccessCopy } from './access-copy';
import { ApertureArtwork } from './aperture-artwork';

/** Decorative composition; never represents a course, identity or live data. */
export function AccessWelcome({ page }: { page?: AccessPage }) {
  const copy = useAccessCopy('welcome', page);
  const Heading = copy.Heading;
  return (
    <div className="workspace-intro access-welcome">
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
                className="access-custom-heading"
                data-title-size={copy.size}
                data-access-piece={piece.id}
                style={copy.style}
              >
                {copy.title}
              </Heading>
            );
          if (piece.id === 'description')
            return (
              <p key={piece.id} className="access-custom-copy" data-access-piece={piece.id}>
                {copy.description}
              </p>
            );
          if (piece.id === 'artwork') return <ApertureArtwork key={piece.id} />;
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
