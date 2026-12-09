import * as React from 'react';
import type { FieldError as FormError } from 'react-hook-form';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { useI18n, type MessageKey } from '@/lib/i18n';

// Label, input, hint, and translated validation error, wired for screen readers.
export function FormInput({
  label,
  description,
  error,
  ...input
}: React.ComponentProps<typeof Input> & {
  label: string;
  description?: string;
  error?: FormError;
}) {
  const { t } = useI18n();
  const id = React.useId();
  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={description ? `${id}-hint` : undefined}
        {...input}
      />
      {description && <FieldDescription id={`${id}-hint`}>{description}</FieldDescription>}
      {error?.message && <FieldError>{t(error.message as MessageKey)}</FieldError>}
    </Field>
  );
}
