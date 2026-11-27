/** Approved mark and theme-driven surfaces, purely decorative in every placement. */
export function ApertureArtwork({ className = '' }: { className?: string }) {
  return (
    <div className={'access-welcome-art aperture-art ' + className} aria-hidden="true">
      <div className="access-art-ground" />
      <div className="access-art-sheet access-art-sheet--back">
        <div className="access-art-inset" />
      </div>
      <div className="access-art-sheet access-art-sheet--front">
        <div className="access-art-aperture" />
      </div>
      <div className="access-art-orbit" />
    </div>
  );
}
