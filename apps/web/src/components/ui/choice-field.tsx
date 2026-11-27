'use client';
import { useId, type ReactNode } from 'react';

/** Opciones cortas con radios nativos: teclado y selección sin menús del sistema. */
export function ChoiceField<T extends string>({
  label,
  value,
  options,
  onChange,
  disabled = false,
  variant = 'cards',
}: {
  label: string;
  value: T;
  options: readonly { value: T; label: ReactNode; preview?: ReactNode }[];
  onChange: (value: T) => void;
  disabled?: boolean;
  variant?: 'cards' | 'segmented';
}) {
  const name = useId();
  return (
    <fieldset className="workspace-choice" data-variant={variant} disabled={disabled}>
      <legend>{label}</legend>
      <div className="workspace-choice-options">
        {options.map((option) => (
          <label className="workspace-choice-option" key={option.value}>
            <input
              type="radio"
              name={name}
              value={option.value}
              aria-label={typeof option.label === 'string' ? option.label : undefined}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
            />
            <span className="workspace-choice-content">
              {option.preview && (
                <span className="workspace-choice-preview" aria-hidden="true">
                  {option.preview}
                </span>
              )}
              <span>{option.label}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
