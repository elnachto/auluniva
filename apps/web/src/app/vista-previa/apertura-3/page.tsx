import type { Metadata } from 'next';
import { AperturaPreviewClient } from '../../../components/apertura/apertura-preview-client';

export const metadata: Metadata = {
  title: 'Apertura viva 3.0 · Vista previa',
  robots: { index: false, follow: false },
};

export default function AperturaPreviewPage() {
  return <AperturaPreviewClient />;
}
