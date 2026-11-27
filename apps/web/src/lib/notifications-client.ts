export type NotificationKind =
  | 'assignment_new'
  | 'grade_published'
  | 'feedback_received'
  | 'forum_reply'
  | 'deadline_24h';

export interface AppNotification {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  href: string;
  readAt: string | null;
  createdAt: string;
}

export async function listNotifications(
  signal?: AbortSignal,
): Promise<{ unreadCount: number; notifications: AppNotification[] }> {
  const res = await fetch('/api/v1/notifications', {
    cache: 'no-store',
    credentials: 'same-origin',
    signal,
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()) as { unreadCount: number; notifications: AppNotification[] };
}

export async function markNotificationRead(id: string): Promise<void> {
  const res = await fetch(`/api/v1/notifications/${id}/read`, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'X-Auluniva-Client': 'web' },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
}

export async function markAllNotificationsRead(): Promise<void> {
  const res = await fetch('/api/v1/notifications/read-all', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'X-Auluniva-Client': 'web' },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
}
