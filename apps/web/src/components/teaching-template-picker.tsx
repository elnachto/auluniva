'use client';
import type { MessageKey } from '../i18n/catalog';
import { useLocale } from '../i18n/locale-provider';
import {
  TEACHING_CAPABILITIES,
  TEACHING_TEMPLATES,
  templateOf,
  toggleCapability,
  type TeachingCapability,
  type TeachingTemplate,
} from '../lib/teaching-templates';
import { WorkspaceCheckbox } from './ui/workspace-checkbox';

export const capabilityLabel: Record<TeachingCapability, MessageKey> = {
  'course:read': 'teaching.readPermission',
  'course:update': 'teaching.editPermission',
  'announcement:manage': 'announcement.managePermission',
  'assignment:manage': 'assignment.managePermission',
  'course:structure': 'structure.permission',
  'submission:review': 'submission.reviewPermission',
  'submission:feedback': 'feedback.permission',
  'submission:grade': 'grade.permission',
  'quiz:manage': 'admin.template.quizManage',
  'quiz:grade': 'admin.template.quizGrade',
};
export const templateLabel: Record<TeachingTemplate, MessageKey> = {
  holder: 'admin.template.holder',
  assistant: 'admin.template.assistant',
  reader: 'admin.template.reader',
};
const templateHelp: Record<TeachingTemplate, MessageKey> = {
  holder: 'admin.template.holderHelp',
  assistant: 'admin.template.assistantHelp',
  reader: 'admin.template.readerHelp',
};

export function TeachingTemplatePicker({
  id,
  value,
  onChange,
  disabled,
}: {
  id: string;
  value: TeachingCapability[];
  onChange: (value: TeachingCapability[]) => void;
  disabled: boolean;
}) {
  const { t } = useLocale();
  const current = templateOf(value);
  return (
    <div className="teaching-templates">
      <fieldset className="teaching-template-options" disabled={disabled}>
        <legend>{t('admin.template.legend')}</legend>
        {(Object.keys(TEACHING_TEMPLATES) as TeachingTemplate[]).map((name) => (
          <label key={name} className="teaching-template-option" data-selected={current === name}>
            <input
              type="radio"
              name={id + '-template'}
              checked={current === name}
              onChange={() => onChange([...TEACHING_TEMPLATES[name]])}
            />
            <span className="teaching-template-name">{t(templateLabel[name])}</span>
            <span className="teaching-template-help">{t(templateHelp[name])}</span>
          </label>
        ))}
      </fieldset>
      {!current && <p className="teacher-note">{t('admin.template.custom')}</p>}
      <details className="teaching-template-advanced" open={!current || undefined}>
        <summary>{t('admin.template.advanced')}</summary>
        <fieldset className="workspace-checks" disabled={disabled}>
          <legend className="sr-only">{t('teaching.actions')}</legend>
          {TEACHING_CAPABILITIES.map((cap) => (
            <label key={cap}>
              <WorkspaceCheckbox
                label={t(capabilityLabel[cap])}
                checked={value.includes(cap)}
                disabled={cap === 'course:read'}
                onChange={(e) => onChange(toggleCapability(value, cap, e.target.checked))}
              />
              <span>{t(capabilityLabel[cap])}</span>
            </label>
          ))}
        </fieldset>
      </details>
    </div>
  );
}
