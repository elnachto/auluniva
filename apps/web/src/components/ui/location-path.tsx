'use client';
/** Una ruta funcional, sin envolver cada nivel en tarjetas. */
export function LocationPath({
  label,
  items,
  disabled = false,
}: {
  label: string;
  items: readonly { id: string; name: string; action?: () => void }[];
  disabled?: boolean;
}) {
  return (
    <nav className="workspace-location" aria-label={label}>
      <ol>
        {items.map((item, index) => (
          <li key={item.id}>
            {index > 0 && (
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="m6 4 4 4-4 4" />
              </svg>
            )}
            {index === items.length - 1 ? (
              <span aria-current="location">{item.name}</span>
            ) : (
              <button type="button" disabled={disabled} onClick={item.action}>
                {item.name}
              </button>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
