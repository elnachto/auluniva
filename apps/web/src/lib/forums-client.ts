export type ForumKind = 'discussion' | 'announcements';

export interface CourseForum {
  id: string;
  title: string;
  description: string;
  kind: ForumKind;
  topicCount: number;
  createdAt: string;
}

export interface ForumTopic {
  id: string;
  forumId: string;
  authorId: string;
  authorName: string;
  title: string;
  body: string;
  pinned: boolean;
  locked: boolean;
  hidden: boolean;
  replyCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ForumPost {
  id: string;
  topicId: string;
  parentPostId: string | null;
  authorId: string;
  authorName: string;
  body: string;
  hidden: boolean;
  createdAt: string;
}

async function parseError(res: Response): Promise<string> {
  try {
    const data = (await res.json()) as { message?: string };
    if (data?.message) return data.message;
  } catch {}
  return `HTTP ${res.status}`;
}

export async function listCourseForums(
  courseId: string,
  signal?: AbortSignal,
): Promise<{ canModerate: boolean; forums: CourseForum[] }> {
  const res = await fetch(`/api/v1/courses/${courseId}/forums`, {
    cache: 'no-store',
    credentials: 'same-origin',
    signal,
  });
  if (!res.ok) throw new Error(await parseError(res));
  return (await res.json()) as { canModerate: boolean; forums: CourseForum[] };
}

export async function createCourseForum(
  courseId: string,
  payload: { title: string; description: string; kind: ForumKind },
): Promise<CourseForum> {
  const res = await fetch(`/api/v1/courses/${courseId}/forums`, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', 'X-Auluniva-Client': 'web' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(await parseError(res));
  return (await res.json()) as CourseForum;
}

export async function listForumTopics(
  courseId: string,
  forumId: string,
  signal?: AbortSignal,
): Promise<{
  forum: CourseForum;
  canModerate: boolean;
  canPost: boolean;
  topics: ForumTopic[];
}> {
  const res = await fetch(`/api/v1/courses/${courseId}/forums/${forumId}/topics`, {
    cache: 'no-store',
    credentials: 'same-origin',
    signal,
  });
  if (!res.ok) throw new Error(await parseError(res));
  return (await res.json()) as {
    forum: CourseForum;
    canModerate: boolean;
    canPost: boolean;
    topics: ForumTopic[];
  };
}

export async function createForumTopic(
  courseId: string,
  forumId: string,
  payload: { title: string; body: string },
): Promise<ForumTopic> {
  const res = await fetch(`/api/v1/courses/${courseId}/forums/${forumId}/topics`, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', 'X-Auluniva-Client': 'web' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(await parseError(res));
  return (await res.json()) as ForumTopic;
}

export async function getForumTopic(
  courseId: string,
  forumId: string,
  topicId: string,
  signal?: AbortSignal,
): Promise<{
  forum: CourseForum;
  topic: ForumTopic;
  canModerate: boolean;
  canReply: boolean;
  posts: ForumPost[];
}> {
  const res = await fetch(`/api/v1/courses/${courseId}/forums/${forumId}/topics/${topicId}`, {
    cache: 'no-store',
    credentials: 'same-origin',
    signal,
  });
  if (!res.ok) throw new Error(await parseError(res));
  return (await res.json()) as {
    forum: CourseForum;
    topic: ForumTopic;
    canModerate: boolean;
    canReply: boolean;
    posts: ForumPost[];
  };
}

export async function createForumPost(
  courseId: string,
  forumId: string,
  topicId: string,
  payload: { body: string; parentPostId?: string | null },
): Promise<ForumPost> {
  const res = await fetch(`/api/v1/courses/${courseId}/forums/${forumId}/topics/${topicId}/posts`, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', 'X-Auluniva-Client': 'web' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(await parseError(res));
  return (await res.json()) as ForumPost;
}

export async function moderateForumTopic(
  courseId: string,
  forumId: string,
  topicId: string,
  patch: { pinned?: boolean; locked?: boolean; hidden?: boolean },
): Promise<{ id: string; pinned: boolean; locked: boolean; hidden: boolean }> {
  const res = await fetch(`/api/v1/courses/${courseId}/forums/${forumId}/topics/${topicId}`, {
    method: 'PATCH',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', 'X-Auluniva-Client': 'web' },
    body: JSON.stringify(patch),
  });
  if (!res.ok) throw new Error(await parseError(res));
  return (await res.json()) as { id: string; pinned: boolean; locked: boolean; hidden: boolean };
}

export async function moderateForumPost(
  courseId: string,
  forumId: string,
  topicId: string,
  postId: string,
  hidden: boolean,
): Promise<{ id: string; hidden: boolean }> {
  const res = await fetch(
    `/api/v1/courses/${courseId}/forums/${forumId}/topics/${topicId}/posts/${postId}`,
    {
      method: 'PATCH',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-Auluniva-Client': 'web' },
      body: JSON.stringify({ hidden }),
    },
  );
  if (!res.ok) throw new Error(await parseError(res));
  return (await res.json()) as { id: string; hidden: boolean };
}
