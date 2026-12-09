import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';
import { FormInput } from '@/components/form-input';
import { Logo } from '@/components/logo';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FieldGroup } from '@/components/ui/field';
import { Spinner } from '@/components/ui/spinner';
import { ApiError } from '@/lib/api';
import { errorKey, useI18n, type MessageKey } from '@/lib/i18n';
import { signInSchema } from '@/lib/schemas';
import { signIn } from '@/lib/session';

export function SignInPage() {
  const { t } = useI18n();
  const [failure, setFailure] = useState<MessageKey | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof signInSchema>>({ resolver: zodResolver(signInSchema) });

  const onSubmit = handleSubmit(async ({ email, password }) => {
    setFailure(null);
    try {
      await signIn(email, password);
    } catch (error) {
      setFailure(
        error instanceof ApiError && error.status === 401 ? 'signInFailed' : errorKey(error),
      );
    }
  });

  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-6 bg-muted p-6">
      <Logo />
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>
            <h1>{t('signInTitle')}</h1>
          </CardTitle>
          <CardDescription>{t('signInDescription')}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} noValidate>
            <FieldGroup>
              {failure && (
                <Alert variant="destructive" aria-live="polite">
                  <AlertDescription>{t(failure)}</AlertDescription>
                </Alert>
              )}
              <FormInput
                label={t('email')}
                type="email"
                autoComplete="username"
                spellCheck={false}
                autoFocus
                error={errors.email}
                {...register('email')}
              />
              <FormInput
                label={t('password')}
                type="password"
                autoComplete="current-password"
                error={errors.password}
                {...register('password')}
              />
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Spinner data-icon="inline-start" />}
                {t('signIn')}
              </Button>
              <p className="text-center text-sm text-muted-foreground">{t('signInHelp')}</p>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
