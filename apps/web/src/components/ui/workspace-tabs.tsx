'use client';
import { useId, useRef, type KeyboardEvent, type ReactNode } from 'react';

/** Navigation between real panels; settings remain native ChoiceField radios. */
export function WorkspaceTabs<T extends string>({
  label,
  value,
  onChange,
  items,
  orientation = 'horizontal',
}: {
  label: string;
  value: T;
  onChange: (value: T) => void;
  items: readonly { value: T; label: string; content: ReactNode }[];
  orientation?: 'horizontal' | 'vertical';
}) {
  const prefix = useId(),
    buttons = useRef<(HTMLButtonElement | null)[]>([]);
  function keyboard(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next: number;
    if (event.key === (orientation === 'vertical' ? 'ArrowDown' : 'ArrowRight'))
      next = (index + 1) % items.length;
    else if (event.key === (orientation === 'vertical' ? 'ArrowUp' : 'ArrowLeft'))
      next = (index + items.length - 1) % items.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = items.length - 1;
    else return;
    event.preventDefault();
    onChange(items[next].value);
    buttons.current[next]?.focus();
  }
  return (
    <div className="workspace-tabs" data-orientation={orientation}>
      <div
        className="workspace-tab-list"
        role="tablist"
        aria-label={label}
        aria-orientation={orientation}
      >
        {items.map((item, index) => (
          <button
            key={item.value}
            ref={(element) => {
              buttons.current[index] = element;
            }}
            type="button"
            role="tab"
            className="workspace-tab"
            id={prefix + '-tab-' + item.value}
            aria-controls={prefix + '-panel-' + item.value}
            aria-selected={item.value === value}
            tabIndex={item.value === value ? 0 : -1}
            onClick={() => onChange(item.value)}
            onKeyDown={(event) => keyboard(event, index)}
          >
            {item.label}
          </button>
        ))}
      </div>
      {items.map((item) => (
        <div
          key={item.value}
          id={prefix + '-panel-' + item.value}
          role="tabpanel"
          aria-labelledby={prefix + '-tab-' + item.value}
          className="workspace-tab-panel"
          hidden={item.value !== value}
          tabIndex={item.value === value ? 0 : -1}
        >
          {item.value === value ? item.content : null}
        </div>
      ))}
    </div>
  );
}
