'use client';
import type { CSSProperties, ReactNode } from 'react';
import { glassSurfaceOpacity, type AccessPage } from '@auluniva/appearance/studio-document';
import { useAccessPage } from './access-copy';

/** Real DOM order is shared by the published access and Studio, including mobile. */
export function AccessLayout({
  page,
  welcome,
  login,
}: {
  page?: AccessPage;
  welcome: ReactNode;
  login: ReactNode;
}) {
  const document = useAccessPage(page);
  const composition = document.composition!;
  const surface = document.surface!;
  const blocks = { welcome, login };
  return (
    <div
      className="workspace-access-layout access-composition"
      style={{ '--access-glass-opacity': glassSurfaceOpacity } as CSSProperties}
      data-layout={composition.layout}
      data-compact-mobile={composition.compactMobile}
      data-material={surface.material}
      data-shape={surface.shape}
      data-padding={surface.padding}
      data-gap={surface.gap}
    >
      {composition.order.map((id) => (
        <div className="access-composition-block" key={id} data-access-block={id}>
          {blocks[id]}
        </div>
      ))}
    </div>
  );
}
