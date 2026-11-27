'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useLocale } from '../i18n/locale-provider';
import { readUnits, type CourseUnit } from '../lib/course-structure-client';
import {
  createCourseMaterial,
  deleteCourseMaterial,
  fileDownloadUrl,
  formatFileSize,
  listCourseMaterials,
  updateCourseMaterialState,
  type CourseMaterial,
  type UploadedFileRecord,
} from '../lib/files-client';
import {
  ActivityMark,
  ArrowLink,
  EmptyState,
  PageHeading,
  PillButton,
  VolumeObject,
} from './apertura';
import { FileUploadDropzone } from './files';

export function CourseMaterialsManager({ courseId }: { courseId: string }) {
  const { t } = useLocale();
  const [materials, setMaterials] = useState<CourseMaterial[]>([]);
  const [units, setUnits] = useState<CourseUnit[]>([]);
  const [kind, setKind] = useState<'file' | 'link'>('file');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [unitId, setUnitId] = useState('');
  const [externalUrl, setExternalUrl] = useState('');
  const [files, setFiles] = useState<UploadedFileRecord[]>([]);
  const [error, setError] = useState<string | null>(null);

  async function reload() {
    try {
      const [mRes, uRes] = await Promise.all([
        listCourseMaterials(courseId),
        readUnits(courseId, null, false).catch(() => ({ units: [], nextCursor: null })),
      ]);
      setMaterials(mRes.materials);
      setUnits(uRes.units);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t('error.operation'));
    }
  }

  useEffect(() => {
    void reload();
  }, [courseId]);

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      await createCourseMaterial(courseId, {
        title,
        description,
        kind,
        unitId: unitId || null,
        fileId: kind === 'file' ? files[0]?.id : undefined,
        externalUrl: kind === 'link' ? externalUrl : undefined,
        state: 'published',
      });
      setTitle('');
      setDescription('');
      setExternalUrl('');
      setFiles([]);
      await reload();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t('error.operation'));
    }
  }

  return (
    <div className="ap3-canvas">
      <div style={{ marginBottom: '0.5rem' }}>
        <ArrowLink href={`/administracion/cursos/${courseId}`}>{t('quiz.backToCourse')}</ArrowLink>
      </div>

      <PageHeading
        primary={t('files.headingPrimary')}
        secondary={t('files.headingSecondary')}
        aside={<VolumeObject kind="material" size="md" />}
      />

      {error ? (
        <p className="status-message" data-state="unavailable" role="alert">
          {error}
        </p>
      ) : null}

      <div className="ap3-quiz-manager-grid">
        <form className="ap3-quiz-form" onSubmit={(e) => void handleCreate(e)}>
          <h2>{t('files.addMaterial')}</h2>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <PillButton
              size="sm"
              tone={kind === 'file' ? 'brand' : 'quiet'}
              onClick={() => setKind('file')}
            >
              {t('files.kindFile')}
            </PillButton>
            <PillButton
              size="sm"
              tone={kind === 'link' ? 'brand' : 'quiet'}
              onClick={() => setKind('link')}
            >
              {t('files.kindLink')}
            </PillButton>
          </div>
          <label>
            {t('files.titleLabel')}
            <input required value={title} onChange={(e) => setTitle(e.target.value)} />
          </label>
          <label>
            {t('files.descriptionLabel')}
            <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
          </label>
          <label>
            {t('files.unitLabel')}
            <select value={unitId} onChange={(e) => setUnitId(e.target.value)}>
              <option value="">{t('files.noUnitOption')}</option>
              {units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.title}
                </option>
              ))}
            </select>
          </label>
          {kind === 'file' ? (
            <FileUploadDropzone
              courseId={courseId}
              purpose="material"
              value={files}
              onChange={setFiles}
              maxFiles={1}
            />
          ) : (
            <label>
              {t('files.urlLabel')}
              <input
                type="url"
                required
                placeholder="https://..."
                value={externalUrl}
                onChange={(e) => setExternalUrl(e.target.value)}
              />
            </label>
          )}
          <PillButton
            type="submit"
            disabled={kind === 'file' && files.length === 0}
            arrow="right"
          >
            {t('files.addMaterial')}
          </PillButton>
        </form>

        <div>
          {materials.length === 0 ? (
            <EmptyState
              kind="material"
              title={t('files.emptyTitle')}
              description={t('files.emptyBody')}
              action={
                <ArrowLink href={`/administracion/cursos/${courseId}`} tone="brand">
                  {t('course.back')}
                </ArrowLink>
              }
            />
          ) : (
            <ul className="ap3-journey-rows">
              {materials.map((m) => (
                <li key={m.id} className="ap3-journey-row">
                  <ActivityMark
                    kind="material"
                    label={m.state === 'published' ? t('files.publishedState') : t('files.draftState')}
                  />
                  <div>
                    <strong>{m.title}</strong>
                    <span className="ap3-journey-meta">
                      {m.unit ? `${m.unit.title} · ` : ''}
                      {m.file ? `${m.file.name} (${formatFileSize(m.file.byteSize)})` : m.externalUrl}
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                    {m.file ? (
                      <a
                        className="ap3-arrow-link ap3-arrow-link--brand"
                        href={fileDownloadUrl(courseId, m.file.id)}
                      >
                        <span>{t('files.download')}</span>
                        <span aria-hidden="true">↓</span>
                      </a>
                    ) : null}
                    <PillButton
                      size="sm"
                      tone="quiet"
                      onClick={() =>
                        void updateCourseMaterialState(
                          courseId,
                          m.id,
                          m.state === 'published' ? 'draft' : 'published',
                        ).then(reload)
                      }
                    >
                      {m.state === 'published' ? t('files.draftState') : t('files.publishNow')}
                    </PillButton>
                    <PillButton
                      size="sm"
                      tone="quiet"
                      onClick={() => void deleteCourseMaterial(courseId, m.id).then(reload)}
                    >
                      {t('files.remove')}
                    </PillButton>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
