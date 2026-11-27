'use client';
import { useId, useRef } from 'react';
import { useLocale } from '../i18n/locale-provider';
import type { CourseAssignment } from '../lib/assignment-client';
import { AssignmentHeading } from './assignment-heading';
import { ReceptionLabel, ScheduleSummary } from './assignment-schedule';
import { RichContent } from './rich-content';
export function AssignmentDetail({ assignment }: { assignment: CourseAssignment }) {
  const { t } = useLocale();
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const id = useId();
  function close() {
    dialog.current?.close();
    opener.current?.focus();
  }
  return (
    <>
      <button
        ref={opener}
        type="button"
        className="organization-text-button"
        aria-label={t('aula.assignment.openLabel', { title: assignment.title })}
        onClick={() => dialog.current?.showModal()}
      >
        {t('aula.assignment.open')}
      </button>
      <dialog
        ref={dialog}
        className="workspace-dialog assignment-detail-dialog"
        aria-labelledby={id}
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
      >
        <div className="assignment-detail-close">
          <button
            type="button"
            className="workspace-dialog-close"
            aria-label={t('organization.close')}
            onClick={close}
          >
            <span aria-hidden="true">×</span>
          </button>
        </div>
        <AssignmentHeading
          id={id}
          title={assignment.title}
          dueDate={assignment.dueDate}
          lead={assignment.unit?.title}
        />
        <div className="assignment-detail-grid">
          <section aria-labelledby={id + '-instructions'}>
            <h2 id={id + '-instructions'}>{t('assignment.instructions')}</h2>
            <RichContent value={assignment.instructions} format={assignment.format} />
          </section>
          <aside aria-label={t('aula.assignment.details')}>
            <dl>
              <dt>{t('assignment.state')}</dt>
              <dd>
                {t(
                  assignment.state === 'draft'
                    ? 'assignment.draft'
                    : assignment.state === 'published'
                      ? 'assignment.published'
                      : 'assignment.archived',
                )}
              </dd>
              <dt>{t('assignment.reception')}</dt>
              <dd>
                <ReceptionLabel assignment={assignment} />
                {!assignment.schedule && assignment.reception === 'open' && t('schedule.open')}
              </dd>
            </dl>
            <ScheduleSummary value={assignment.schedule} />
            {!assignment.schedule && assignment.dueDate && <p>{t('aula.deadline.dayOnly')}</p>}
          </aside>
        </div>
      </dialog>
    </>
  );
}
