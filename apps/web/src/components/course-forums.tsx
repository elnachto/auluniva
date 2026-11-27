'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useLocale } from '../i18n/locale-provider';
import { formatDateTime } from '../lib/format-date';
import {
  createCourseForum,
  createForumPost,
  createForumTopic,
  getForumTopic,
  listCourseForums,
  listForumTopics,
  moderateForumPost,
  moderateForumTopic,
  type CourseForum,
  type ForumKind,
  type ForumPost,
  type ForumTopic,
} from '../lib/forums-client';
import {
  ActivityMark,
  ArrowLink,
  EmptyState,
  PageHeading,
  PillButton,
  VolumeObject,
} from './apertura';

interface ThreadNode {
  post: ForumPost;
  depth: number;
}

function flattenThreads(posts: ForumPost[]): ThreadNode[] {
  const byParent = new Map<string | null, ForumPost[]>();
  for (const post of posts) {
    const key = post.parentPostId && posts.some((p) => p.id === post.parentPostId)
      ? post.parentPostId
      : null;
    const list = byParent.get(key) ?? [];
    list.push(post);
    byParent.set(key, list);
  }
  const result: ThreadNode[] = [];
  function walk(parentId: string | null, depth: number) {
    const children = byParent.get(parentId) ?? [];
    for (const child of children) {
      result.push({ post: child, depth: Math.min(depth, 3) });
      walk(child.id, depth + 1);
    }
  }
  walk(null, 0);
  return result;
}

export function CourseForums({
  courseId,
  standalone = false,
}: {
  courseId: string;
  standalone?: boolean;
}) {
  const { t, locale } = useLocale();
  const [forums, setForums] = useState<CourseForum[]>([]);
  const [canModerate, setCanModerate] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedForumId, setSelectedForumId] = useState<string | null>(null);
  const [topicsData, setTopicsData] = useState<{
    forum: CourseForum;
    canModerate: boolean;
    canPost: boolean;
    topics: ForumTopic[];
  } | null>(null);

  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);
  const [topicDetail, setTopicDetail] = useState<{
    forum: CourseForum;
    topic: ForumTopic;
    canModerate: boolean;
    canReply: boolean;
    posts: ForumPost[];
  } | null>(null);

  const [showNewForum, setShowNewForum] = useState(false);
  const [forumTitle, setForumTitle] = useState('');
  const [forumDesc, setForumDesc] = useState('');
  const [forumKind, setForumKind] = useState<ForumKind>('discussion');

  const [showNewTopic, setShowNewTopic] = useState(false);
  const [topicTitle, setTopicTitle] = useState('');
  const [topicBody, setTopicBody] = useState('');

  const [replyBody, setReplyBody] = useState('');
  const [replyParent, setReplyParent] = useState<ForumPost | null>(null);
  const [busy, setBusy] = useState(false);

  async function refreshForums(signal?: AbortSignal) {
    setLoading(true);
    setError(null);
    try {
      const data = await listCourseForums(courseId, signal);
      setForums(data.forums);
      setCanModerate(data.canModerate);
      if (data.forums.length > 0 && !selectedForumId) {
        setSelectedForumId(data.forums[0].id);
      }
    } catch (err: unknown) {
      if (!signal?.aborted) setError(err instanceof Error ? err.message : t('error.operation'));
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    void refreshForums(controller.signal);
    return () => controller.abort();
  }, [courseId]);

  useEffect(() => {
    if (!selectedForumId) {
      setTopicsData(null);
      return;
    }
    const controller = new AbortController();
    listForumTopics(courseId, selectedForumId, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setTopicsData(data);
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : t('error.operation'));
        }
      });
    return () => controller.abort();
  }, [courseId, selectedForumId]);

  useEffect(() => {
    if (!selectedForumId || !selectedTopicId) {
      setTopicDetail(null);
      return;
    }
    const controller = new AbortController();
    getForumTopic(courseId, selectedForumId, selectedTopicId, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setTopicDetail(data);
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : t('error.operation'));
        }
      });
    return () => controller.abort();
  }, [courseId, selectedForumId, selectedTopicId]);

  const threadedPosts = useMemo(
    () => flattenThreads(topicDetail?.posts ?? []),
    [topicDetail?.posts],
  );

  async function handleCreateForum(e: FormEvent) {
    e.preventDefault();
    if (!forumTitle.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const created = await createCourseForum(courseId, {
        title: forumTitle.trim(),
        description: forumDesc.trim(),
        kind: forumKind,
      });
      setForums((prev) => [...prev, created]);
      setSelectedForumId(created.id);
      setSelectedTopicId(null);
      setForumTitle('');
      setForumDesc('');
      setForumKind('discussion');
      setShowNewForum(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t('error.operation'));
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateTopic(e: FormEvent) {
    e.preventDefault();
    if (!selectedForumId || !topicTitle.trim() || !topicBody.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const created = await createForumTopic(courseId, selectedForumId, {
        title: topicTitle.trim(),
        body: topicBody.trim(),
      });
      setTopicTitle('');
      setTopicBody('');
      setShowNewTopic(false);
      const refreshed = await listForumTopics(courseId, selectedForumId);
      setTopicsData(refreshed);
      setSelectedTopicId(created.id);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t('error.operation'));
    } finally {
      setBusy(false);
    }
  }

  async function handleSendReply(e: FormEvent) {
    e.preventDefault();
    if (!selectedForumId || !selectedTopicId || !replyBody.trim()) return;
    setBusy(true);
    setError(null);
    try {
      await createForumPost(courseId, selectedForumId, selectedTopicId, {
        body: replyBody.trim(),
        parentPostId: replyParent?.id ?? null,
      });
      setReplyBody('');
      setReplyParent(null);
      const refreshed = await getForumTopic(courseId, selectedForumId, selectedTopicId);
      setTopicDetail(refreshed);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t('error.operation'));
    } finally {
      setBusy(false);
    }
  }

  async function handleModerateTopic(patch: { pinned?: boolean; locked?: boolean; hidden?: boolean }) {
    if (!selectedForumId || !selectedTopicId) return;
    setBusy(true);
    try {
      await moderateForumTopic(courseId, selectedForumId, selectedTopicId, patch);
      const [detail, list] = await Promise.all([
        getForumTopic(courseId, selectedForumId, selectedTopicId),
        listForumTopics(courseId, selectedForumId),
      ]);
      setTopicDetail(detail);
      setTopicsData(list);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t('error.operation'));
    } finally {
      setBusy(false);
    }
  }

  async function handleModeratePost(postId: string, hidden: boolean) {
    if (!selectedForumId || !selectedTopicId) return;
    setBusy(true);
    try {
      await moderateForumPost(courseId, selectedForumId, selectedTopicId, postId, hidden);
      const detail = await getForumTopic(courseId, selectedForumId, selectedTopicId);
      setTopicDetail(detail);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t('error.operation'));
    } finally {
      setBusy(false);
    }
  }

  const content = (
    <div className="ap3-forums">
      {standalone ? (
        <>
          <div style={{ marginBottom: '0.5rem' }}>
            <ArrowLink href={`/administracion/cursos/${courseId}`}>{t('course.back')}</ArrowLink>
          </div>
          <PageHeading
            primary={t('forums.headingPrimary')}
            secondary={t('forums.headingSecondary')}
            aside={<VolumeObject kind="forum" size="lg" />}
            actions={
              canModerate ? (
                <PillButton size="sm" onClick={() => setShowNewForum((v) => !v)}>
                  {t('forums.createForum')}
                </PillButton>
              ) : undefined
            }
          />
        </>
      ) : canModerate ? (
        <div className="ap3-forum-toolbar">
          <PillButton size="sm" onClick={() => setShowNewForum((v) => !v)}>
            {t('forums.createForum')}
          </PillButton>
        </div>
      ) : null}

      {error ? (
        <p className="status-message" data-state="unavailable" role="alert">
          {error}
        </p>
      ) : null}

      {showNewForum ? (
        <form className="institution-form ap3-forum-form" onSubmit={(e) => void handleCreateForum(e)}>
          <label>
            {t('forums.forumTitle')}
            <input
              type="text"
              required
              maxLength={160}
              value={forumTitle}
              onChange={(e) => setForumTitle(e.target.value)}
            />
          </label>
          <label>
            {t('forums.forumDescription')}
            <input
              type="text"
              maxLength={1000}
              value={forumDesc}
              onChange={(e) => setForumDesc(e.target.value)}
            />
          </label>
          <label>
            {t('forums.forumKind')}
            <select value={forumKind} onChange={(e) => setForumKind(e.target.value as ForumKind)}>
              <option value="discussion">{t('forums.kindDiscussion')}</option>
              <option value="announcements">{t('forums.kindAnnouncements')}</option>
            </select>
          </label>
          <div className="unit-form-actions">
            <PillButton type="submit" size="sm" disabled={busy || !forumTitle.trim()}>
              {t('forums.createForum')}
            </PillButton>
            <PillButton size="sm" tone="quiet" onClick={() => setShowNewForum(false)}>
              {t('forums.cancelReply')}
            </PillButton>
          </div>
        </form>
      ) : null}

      {loading ? (
        <p role="status">{t('account.loading')}</p>
      ) : forums.length === 0 ? (
        <EmptyState
          kind="forum"
          title={t('forums.emptyForumsTitle')}
          description={t('forums.emptyForumsBody')}
          action={
            canModerate ? (
              <PillButton size="sm" onClick={() => setShowNewForum(true)}>
                {t('forums.createForum')}
              </PillButton>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="ap3-forum-switcher" role="tablist" aria-label={t('forums.title')}>
            {forums.map((forum) => {
              const active = forum.id === selectedForumId;
              return (
                <button
                  key={forum.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className="ap3-forum-pill"
                  data-active={active ? 'true' : 'false'}
                  onClick={() => {
                    setSelectedForumId(forum.id);
                    setSelectedTopicId(null);
                    setShowNewTopic(false);
                  }}
                >
                  <span>{forum.title}</span>
                  <span className="ap3-journey-meta">
                    {forum.kind === 'announcements'
                      ? t('forums.kindAnnouncements')
                      : t('forums.topicsCount', { count: String(forum.topicCount) })}
                  </span>
                </button>
              );
            })}
          </div>

          {topicDetail ? (
            <section className="ap3-forum-thread" aria-label={topicDetail.topic.title}>
              <div className="ap3-forum-thread-head">
                <ArrowLink onClick={() => setSelectedTopicId(null)}>
                  {t('forums.backToTopics')}
                </ArrowLink>
                {topicDetail.canModerate ? (
                  <div className="ap3-forum-mod-bar">
                    <PillButton
                      size="sm"
                      tone="quiet"
                      disabled={busy}
                      onClick={() =>
                        void handleModerateTopic({ pinned: !topicDetail.topic.pinned })
                      }
                    >
                      {t(topicDetail.topic.pinned ? 'forums.unpin' : 'forums.pin')}
                    </PillButton>
                    <PillButton
                      size="sm"
                      tone="quiet"
                      disabled={busy}
                      onClick={() =>
                        void handleModerateTopic({ locked: !topicDetail.topic.locked })
                      }
                    >
                      {t(topicDetail.topic.locked ? 'forums.unlock' : 'forums.lock')}
                    </PillButton>
                    <PillButton
                      size="sm"
                      tone="quiet"
                      disabled={busy}
                      onClick={() =>
                        void handleModerateTopic({ hidden: !topicDetail.topic.hidden })
                      }
                    >
                      {t(topicDetail.topic.hidden ? 'forums.show' : 'forums.hide')}
                    </PillButton>
                  </div>
                ) : null}
              </div>

              <article className="ap3-forum-op">
                <h2>{topicDetail.topic.title}</h2>
                <p className="ap3-journey-meta">
                  {topicDetail.topic.authorName} ·{' '}
                  {formatDateTime(topicDetail.topic.createdAt, locale)}
                  {topicDetail.topic.pinned ? ` · ${t('forums.pinned')}` : ''}
                  {topicDetail.topic.locked ? ` · ${t('forums.locked')}` : ''}
                  {topicDetail.topic.hidden ? ` · ${t('forums.hidden')}` : ''}
                </p>
                <p className="ap3-forum-body">{topicDetail.topic.body}</p>
              </article>

              {threadedPosts.length === 0 ? (
                <p className="ap3-journey-meta">{t('forums.emptyReplies')}</p>
              ) : (
                <ul className="ap3-forum-posts">
                  {threadedPosts.map(({ post, depth }) => (
                    <li
                      key={post.id}
                      className="ap3-forum-post"
                      data-depth={String(depth)}
                      data-hidden={post.hidden ? 'true' : 'false'}
                    >
                      <div className="ap3-forum-post-meta">
                        <strong>{post.authorName}</strong>
                        <span className="ap3-journey-meta">
                          {formatDateTime(post.createdAt, locale)}
                          {post.hidden ? ` · ${t('forums.hidden')}` : ''}
                        </span>
                      </div>
                      <p className="ap3-forum-body">{post.body}</p>
                      <div className="ap3-forum-post-actions">
                        {topicDetail.canReply ? (
                          <ArrowLink onClick={() => setReplyParent(post)} tone="brand">
                            {t('forums.reply')}
                          </ArrowLink>
                        ) : null}
                        {topicDetail.canModerate ? (
                          <button
                            type="button"
                            className="ap3-text-action"
                            disabled={busy}
                            onClick={() => void handleModeratePost(post.id, !post.hidden)}
                          >
                            {t(post.hidden ? 'forums.show' : 'forums.hide')}
                          </button>
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              {topicDetail.canReply ? (
                <form
                  className="institution-form ap3-forum-reply-form"
                  onSubmit={(e) => void handleSendReply(e)}
                >
                  {replyParent ? (
                    <div className="ap3-forum-reply-context">
                      <span>{t('forums.replyTo', { author: replyParent.authorName })}</span>
                      <button
                        type="button"
                        className="ap3-text-action"
                        onClick={() => setReplyParent(null)}
                      >
                        {t('forums.cancelReply')}
                      </button>
                    </div>
                  ) : null}
                  <textarea
                    rows={4}
                    maxLength={6000}
                    placeholder={t('forums.replyPlaceholder')}
                    value={replyBody}
                    onChange={(e) => setReplyBody(e.target.value)}
                  />
                  <div className="unit-form-actions">
                    <PillButton type="submit" size="sm" disabled={busy || !replyBody.trim()}>
                      {t('forums.sendReply')}
                    </PillButton>
                  </div>
                </form>
              ) : topicDetail.topic.locked ? (
                <p className="ap3-journey-meta">{t('forums.lockedNotice')}</p>
              ) : (
                <p className="ap3-journey-meta">{t('forums.readOnlyNotice')}</p>
              )}
            </section>
          ) : topicsData ? (
            <section className="ap3-forum-topics">
              <div className="ap3-forum-topics-head">
                <div>
                  <h3>{topicsData.forum.title}</h3>
                  {topicsData.forum.description ? (
                    <p className="ap3-journey-meta">{topicsData.forum.description}</p>
                  ) : null}
                </div>
                {topicsData.canPost ? (
                  <PillButton size="sm" onClick={() => setShowNewTopic((v) => !v)}>
                    {t('forums.createTopic')}
                  </PillButton>
                ) : (
                  <span className="ap3-journey-meta">{t('forums.readOnlyNotice')}</span>
                )}
              </div>

              {showNewTopic && topicsData.canPost ? (
                <form
                  className="institution-form ap3-forum-form"
                  onSubmit={(e) => void handleCreateTopic(e)}
                >
                  <label>
                    {t('forums.topicTitle')}
                    <input
                      type="text"
                      required
                      maxLength={200}
                      value={topicTitle}
                      onChange={(e) => setTopicTitle(e.target.value)}
                    />
                  </label>
                  <label>
                    {t('forums.topicBody')}
                    <textarea
                      rows={5}
                      required
                      maxLength={8000}
                      value={topicBody}
                      onChange={(e) => setTopicBody(e.target.value)}
                    />
                  </label>
                  <div className="unit-form-actions">
                    <PillButton
                      type="submit"
                      size="sm"
                      disabled={busy || !topicTitle.trim() || !topicBody.trim()}
                    >
                      {t('forums.publishTopic')}
                    </PillButton>
                    <PillButton size="sm" tone="quiet" onClick={() => setShowNewTopic(false)}>
                      {t('forums.cancelReply')}
                    </PillButton>
                  </div>
                </form>
              ) : null}

              {topicsData.topics.length === 0 ? (
                <EmptyState
                  kind="forum"
                  title={t('forums.emptyTopicsTitle')}
                  description={t('forums.emptyTopicsBody')}
                  action={
                    topicsData.canPost ? (
                      <PillButton size="sm" onClick={() => setShowNewTopic(true)}>
                        {t('forums.createTopic')}
                      </PillButton>
                    ) : undefined
                  }
                />
              ) : (
                <ul className="ap3-journey-rows">
                  {topicsData.topics.map((topic) => (
                    <li key={topic.id} className="ap3-journey-row">
                      <ActivityMark
                        kind="forum"
                        label={
                          topic.pinned
                            ? t('forums.pinned')
                            : topic.locked
                              ? t('forums.locked')
                              : t('forums.tabLabel')
                        }
                      />
                      <div>
                        <strong>{topic.title}</strong>
                        <span className="ap3-journey-meta">
                          {topic.authorName} · {formatDateTime(topic.createdAt, locale)} ·{' '}
                          {t('forums.repliesCount', { count: String(topic.replyCount) })}
                          {topic.hidden ? ` · ${t('forums.hidden')}` : ''}
                        </span>
                      </div>
                      <ArrowLink onClick={() => setSelectedTopicId(topic.id)} tone="brand">
                        {t('forums.reply')}
                      </ArrowLink>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ) : null}
        </>
      )}
    </div>
  );

  return standalone ? <div className="ap3-canvas">{content}</div> : content;
}
