'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useLocale } from '../../i18n/locale-provider';

/** Local composition only. Buttons provide the same ordering as desktop dragging. */
export function ReorderList<T extends { id: string }>({
  label,
  items,
  name,
  render,
  onChange,
  disabled = false,
}: {
  label: string;
  items: readonly T[];
  name: (item: T) => string;
  render?: (item: T) => ReactNode;
  onChange: (items: T[]) => void;
  disabled?: boolean;
}) {
  const { t } = useLocale();
  const dragged = useRef<string | null>(null);
  const pendingFocus = useRef<string | null>(null);
  const handles = useRef(new Map<string, HTMLButtonElement>());
  const [target, setTarget] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  useEffect(() => {
    if (pendingFocus.current) {
      handles.current.get(pendingFocus.current)?.focus();
      pendingFocus.current = null;
    }
  }, [items]);
  function move(id: string, index: number) {
    const from = items.findIndex((item) => item.id === id);
    if (disabled || from < 0 || index < 0 || index >= items.length || from === index) return;
    const next = [...items];
    const [item] = next.splice(from, 1);
    next.splice(index, 0, item);
    pendingFocus.current = id;
    onChange(next);
    setNotice(
      t('studio.blockMoved', { name: name(item), position: index + 1, total: items.length }),
    );
  }
  return (
    <div className="studio-block-list">
      <ol aria-label={label}>
        {items.map((item, index) => (
          <li
            key={item.id}
            data-drop-target={target === item.id}
            onDragOver={(event) => {
              if (!disabled && dragged.current) {
                event.preventDefault();
                event.dataTransfer.dropEffect = 'move';
                setTarget(item.id);
              }
            }}
            onDrop={(event) => {
              if (dragged.current) {
                event.preventDefault();
                move(dragged.current, index);
              }
              dragged.current = null;
              setTarget(null);
            }}
          >
            <div className="studio-block-heading">
              <button
                ref={(node) => {
                  if (node) handles.current.set(item.id, node);
                  else handles.current.delete(item.id);
                }}
                type="button"
                className="studio-drag-handle"
                disabled={disabled}
                draggable={!disabled}
                onDragStart={(event) => {
                  dragged.current = item.id;
                  event.dataTransfer.effectAllowed = 'move';
                  event.dataTransfer.setData('text/plain', item.id);
                }}
                onDragEnd={() => {
                  dragged.current = null;
                  setTarget(null);
                }}
                aria-label={t('studio.dragBlock', { name: name(item) })}
              >
                {name(item)}
              </button>
              <span className="studio-block-position" aria-hidden="true">
                {index + 1}
              </span>
            </div>
            {render?.(item)}
            <div className="studio-block-actions">
              <button
                type="button"
                className="institution-refresh"
                disabled={disabled || index === 0}
                onClick={() => move(item.id, index - 1)}
                aria-label={t('studio.moveBlockBefore', { name: name(item) })}
              >
                {t('studio.before')}
              </button>
              <button
                type="button"
                className="institution-refresh"
                disabled={disabled || index === items.length - 1}
                onClick={() => move(item.id, index + 1)}
                aria-label={t('studio.moveBlockAfter', { name: name(item) })}
              >
                {t('studio.after')}
              </button>
            </div>
          </li>
        ))}
      </ol>
      <p role="status" className="sr-only">
        {notice}
      </p>
    </div>
  );
}
