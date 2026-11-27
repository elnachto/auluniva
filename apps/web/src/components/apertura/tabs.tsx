'use client';

import { useId, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { nextTabIndex } from './types';

export interface AperturaTabItem<T extends string = string> {
  value: T;
  label: string;
  count?: number;
  content: ReactNode;
}

export interface TabsProps<T extends string = string> {
  label: string;
  value: T;
  onChange: (value: T) => void;
  items: readonly AperturaTabItem<T>[];
  className?: string;
}

export function Tabs<T extends string>({
  label,
  value,
  onChange,
  items,
  className = '',
}: TabsProps<T>) {
  const prefix = useId();
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const next = nextTabIndex(index, items.length, event.key);
    if (next === null) return;
    event.preventDefault();
    onChange(items[next].value);
    buttons.current[next]?.focus();
  }

  return (
    <div className={`ap3-tabs ${className}`.trim()}>
      <div className="ap3-tabs-desktop" role="tablist" aria-label={label}>
        {items.map((item, index) => (
          <button
            key={item.value}
            ref={(node) => {
              buttons.current[index] = node;
            }}
            type="button"
            role="tab"
            className="ap3-tab"
            id={`${prefix}-tab-${item.value}`}
            aria-controls={`${prefix}-panel-${item.value}`}
            aria-selected={item.value === value}
            tabIndex={item.value === value ? 0 : -1}
            onClick={() => onChange(item.value)}
            onKeyDown={(event) => onKeyDown(event, index)}
          >
            <span>{item.label}</span>
            {item.count !== undefined ? <span className="ap3-tab-count">{item.count}</span> : null}
          </button>
        ))}
      </div>

      <div className="ap3-tabs-mobile">
        <label className="ap3-tabs-select-label" htmlFor={`${prefix}-select`}>
          {label}
        </label>
        <select
          id={`${prefix}-select`}
          className="ap3-tabs-select"
          value={value}
          onChange={(event) => onChange(event.target.value as T)}
        >
          {items.map((item) => (
            <option key={item.value} value={item.value}>
              {item.count !== undefined ? `${item.label} (${item.count})` : item.label}
            </option>
          ))}
        </select>
      </div>

      {items.map((item) => (
        <div
          key={item.value}
          id={`${prefix}-panel-${item.value}`}
          role="tabpanel"
          aria-labelledby={`${prefix}-tab-${item.value}`}
          className="ap3-tab-panel"
          hidden={item.value !== value}
          tabIndex={item.value === value ? 0 : -1}
        >
          {item.value === value ? item.content : null}
        </div>
      ))}
    </div>
  );
}
