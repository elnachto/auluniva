'use client';

import { useEffect, useState } from 'react';
import { useLocale } from '../i18n/locale-provider';
import {
  fileDownloadUrl,
  formatFileSize,
  listSubmissionAttachments,
  type UploadedFileRecord,
} from '../lib/files-client';

export function SubmissionAttachmentsList({
  courseId,
  assignmentId,
  submissionId,
}: {
  courseId: string;
  assignmentId: string;
  submissionId: string;
}) {
  const { t } = useLocale();
  const [items, setItems] = useState<UploadedFileRecord[]>([]);

  useEffect(() => {
    const controller = new AbortController();
    listSubmissionAttachments(courseId, assignmentId, submissionId, controller.signal)
      .then((data) => setItems(data.attachments))
      .catch(() => {});
    return () => controller.abort();
  }, [courseId, assignmentId, submissionId]);

  if (items.length === 0) return null;

  return (
    <div className="ap3-submission-attachments">
      <h4>{t('files.attachmentsHeading')}</h4>
      <ul className="ap3-file-list">
        {items.map((item) => (
          <li key={item.id} className="ap3-file-row">
            <div>
              <strong>{item.name}</strong>
              <span className="ap3-journey-meta">{formatFileSize(item.byteSize)}</span>
            </div>
            <div className="ap3-file-actions">
              <a
                className="ap3-arrow-link ap3-arrow-link--brand"
                href={fileDownloadUrl(courseId, item.id)}
              >
                <span>{t('files.download')}</span>
                <span aria-hidden="true">↓</span>
              </a>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
