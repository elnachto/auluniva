type Variant = 'hero' | 'story';

function Aperture({ scope, pale = false }: { scope: string; pale?: boolean }) {
  const shape =
    'M106 30H240Q330 30 330 120V380Q330 470 240 470H106Q26 470 26 380V120Q26 30 106 30Z M130 108Q101 108 101 140V354Q101 386 130 386H218Q255 386 255 354V140Q255 108 218 108Z';
  return (
    <svg viewBox="0 0 380 500" fill="none" focusable="false">
      <defs>
        <linearGradient
          id={`${scope}-face`}
          x1="50"
          y1="40"
          x2="300"
          y2="450"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor={pale ? '#ffffff' : '#f37865'} />
          <stop offset="0.35" stopColor={pale ? '#f1f1f3' : '#e74836'} />
          <stop offset="1" stopColor={pale ? '#d6d8dc' : '#b9251a'} />
        </linearGradient>
        <linearGradient
          id={`${scope}-edge`}
          x1="20"
          y1="100"
          x2="340"
          y2="480"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor={pale ? '#bfc2c8' : '#9e2319'} />
          <stop offset="1" stopColor={pale ? '#e3e4e7' : '#67160f'} />
        </linearGradient>
      </defs>
      <path
        d={shape}
        fill={`url(#${scope}-edge)`}
        fillRule="evenodd"
        transform="translate(18 14)"
      />
      <path d={shape} fill={`url(#${scope}-face)`} fillRule="evenodd" />
    </svg>
  );
}

export function IdentitySculpture({ variant }: { variant: Variant }) {
  return (
    <div className="identity-sculpture" data-variant={variant} aria-hidden="true">
      <div className="sculpture-shadow" />
      <div className="sculpture-window">
        <Aperture scope={`${variant}-window`} />
      </div>
      <div className="sculpture-loop">
        <Aperture scope={`${variant}-loop`} pale />
      </div>
      <div className="sculpture-disc" />
      {variant === 'hero' && (
        <div className="sculpture-type">
          <span>
            hecho
            <br />
            <strong>para ti.</strong>
          </span>
          <span className="sculpture-period">.</span>
        </div>
      )}
    </div>
  );
}
