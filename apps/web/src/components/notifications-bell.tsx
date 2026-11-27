'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useLocale } from '../i18n/locale-provider';
import type { MessageKey } from '../i18n/catalog';
import { formatDateTime } from '../lib/format-date';
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type AppNotification,
  type NotificationKind,
} from '../lib/notifications-client';

const KIND_LABEL: Record<NotificationKind, MessageKey> = {
  assignment_new: 'notifications.kind.assignment_new',
  grade_published: 'notifications.kind.grade_published',
  feedback_received: 'notifications.kind.feedback_received',
  forum_reply: 'notifications.kind.forum_reply',
  deadline_24h: 'notifications.kind.deadline_24h',
};

export function NotificationsBell() {
  const { t, locale } = useLocale();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [busy, setBusy] = useState(false);
  const [popoverTop, setPopoverTop] = useState(76);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  async function refresh(signal?: AbortSignal) {
    try {
      const data = await listNotifications(signal);
      setItems(data.notifications);
      setUnreadCount(data.unreadCount);
    } catch {}
  }

  useEffect(() => {
    const controller = new AbortController();
    void refresh(controller.signal);
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!open) return;
    function updatePosition() {
      const header = triggerRef.current?.closest('header');
      const rect = header?.getBoundingClientRect() ?? triggerRef.current?.getBoundingClientRect();
      if (rect) setPopoverTop(Math.max(56, Math.round(rect.bottom + 8)));
    }
    updatePosition();
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }
    function onPointerDown(e: Event) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [open]);

  async function handleToggle() {
    const next = !open;
    setOpen(next);
    if (next) void refresh();
  }

  async function handleReadOne(item: AppNotification) {
    if (!item.readAt) {
      setItems((prev) =>
        prev.map((n) => (n.id === item.id ? { ...n, readAt: new Date().toISOString() } : n)),
      );
      setUnreadCount((c) => Math.max(0, c - 1));
      try {
        await markNotificationRead(item.id);
      } catch {}
    }
    setOpen(false);
  }

  async function handleReadAll() {
    if (busy || unreadCount === 0) return;
    setBusy(true);
    try {
      await markAllNotificationsRead();
      const now = new Date().toISOString();
      setItems((prev) => prev.map((n) => (n.readAt ? n : { ...n, readAt: now })));
      setUnreadCount(0);
    } catch {
    } finally {
      setBusy(false);
    }
  }

  return (
    <div ref={wrapRef} className="ap3-notif-wrap">
      <button
        ref={triggerRef}
        type="button"
        className="ap3-notif-trigger"
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={
          unreadCount > 0
            ? `${t('notifications.open')} (${t('notifications.unreadCount', { count: String(unreadCount) })})`
            : t('notifications.open')
        }
        onClick={() => void handleToggle()}
      >
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
          <path
            d="M12 3a6 6 0 0 0-6 6v3.6L4.4 15.2A1 1 0 0 0 5.2 17h13.6a1 1 0 0 0 .8-1.8L18 12.6V9a6 6 0 0 0-6-6Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path
            d="M9.5 18.5a2.5 2.5 0 0 0 5 0"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
        </svg>
        {unreadCount > 0 ? (
          <span className="ap3-notif-badge" aria-hidden="true">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        ) : null}
      </button>

      {open ? (
        <div
          className="ap3-notif-popover"
          style={{ '--ap3-notif-top': `${popoverTop}px` } as CSSProperties}
          role="dialog"
          aria-label={t('notifications.title')}
        >
          <div className="ap3-notif-head">
            <strong>{t('notifications.title')}</strong>
            {unreadCount > 0 ? (
              <button
                type="button"
                className="ap3-text-action"
                disabled={busy}
                onClick={() => void handleReadAll()}
              >
                {t('notifications.markAllRead')}
              </button>
            ) : null}
          </div>

          {items.length === 0 ? (
            <p className="ap3-notif-empty">{t('notifications.empty')}</p>
          ) : (
            <ul className="ap3-notif-list">
              {items.map((item) => {
                const unread = !item.readAt;
                const inner = (
                  <>
                    <div className="ap3-notif-row-top">
                      <span className="ap3-notif-kind">{t(KIND_LABEL[item.kind])}</span>
                      <span className="ap3-journey-meta">
                        {formatDateTime(item.createdAt, locale)}
                      </span>
                    </div>
                    <strong className="ap3-notif-title">{item.title}</strong>
                    {item.body ? <span className="ap3-notif-body">{item.body}</span> : null}
                  </>
                );
                return (
                  <li key={item.id} className="ap3-notif-item" data-unread={unread ? 'true' : 'false'}>
                    {item.href ? (
                      <Link
                        href={item.href}
                        className="ap3-notif-link"
                        onClick={() => void handleReadOne(item)}
                      >
                        {inner}
                      </Link>
                    ) : (
                      <button
                        type="button"
                        className="ap3-notif-link"
                        onClick={() => void handleReadOne(item)}
                      >
                        {inner}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
