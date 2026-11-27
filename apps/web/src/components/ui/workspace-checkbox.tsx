import type { ComponentPropsWithRef } from 'react';

export type WorkspaceCheckboxProps = Omit<ComponentPropsWithRef<'input'>, 'type' | 'aria-label'> & {
  label: string;
};

export function WorkspaceCheckbox({ label, ...props }: WorkspaceCheckboxProps) {
  return <input {...props} type="checkbox" aria-label={label} />;
}
