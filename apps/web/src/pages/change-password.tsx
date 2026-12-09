import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router';
import type { z } from 'zod';
import { FormInput } from '@/components/form-input';
import { Logo } from '@/components/logo';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { FieldGroup } from '@/components/ui/field';
import { Spinner } from '@/components/ui/spinner';
import { toast } from '@/components/ui/toast';
import { api } from '@/lib/api';
import { errorKey, useI18n, type MessageKey } from '@/lib/i18n';
import { changePasswordSchema } from '@/lib/schemas';
import { reloadUser, signOut, useUser } from '@/lib/session';

export function ChangePasswordPage() {
  const { t } = useI18n();
  const user = useUser();
  const navigate = useNavigate();
  const forced = user.mustChangePassword;
  const [failure, setFailure] = useState<MessageKey | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof changePasswordSchema>>({
    resolver: zodResolver(changePasswordSchema),
  });

  const onSubmit = handleSubmit(async ({ currentPassword, newPassword }) => {
    setFailure(null);
    try {
      await api('/auth/change-password', {
        method: 'POST',
        body: { currentPassword, newPassword },
      });
      await reloadUser();
      toast.add({ title: t('passwordChanged'), type: 'success' });
      navigate('/', { replace: true });
    } catch (error) {
      setFailure(errorKey(error));
    }
  });

  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-6 bg-muted p-6">
      <Logo />
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>
            <h1>{t('changePasswordTitle')}</h1>
          </CardTitle>
          <CardDescription>
            {forced ? t('changePasswordForced') : t('changePasswordDescription')}
          </CardDescription>
        </CardHeader>
        <form onSubmit={onSubmit} noValidate>
          <CardContent>
            <FieldGroup>
              {failure && (
                <Alert variant="destructive" aria-live="polite">
                  <AlertDescription>{t(failure)}</AlertDescription>
                </Alert>
              )}
              {/* Lets password managers save the new password against the right account. */}
              <input type="email" value={user.email} autoComplete="username" readOnly hidden />
              <FormInput
                label={t('currentPassword')}
                type="password"
                autoComplete="current-password"
                autoFocus
                error={errors.currentPassword}
                {...register('currentPassword')}
              />
              <FormInput
                label={t('newPassword')}
                type="password"
                autoComplete="new-password"
                description={t('passwordHint')}
                error={errors.newPassword}
                {...register('newPassword')}
              />
              <FormInput
                label={t('repeatNewPassword')}
                type="password"
                autoComplete="new-password"
                error={errors.repeatPassword}
                {...register('repeatPassword')}
              />
            </FieldGroup>
          </CardContent>
          <CardFooter className="mt-6 flex justify-end gap-2">
            {forced ? (
              <Button type="button" variant="outline" onClick={() => signOut()}>
                {t('signOut')}
              </Button>
            ) : (
              <Button variant="outline" nativeButton={false} render={<Link to="/" />}>
                {t('cancel')}
              </Button>
            )}
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Spinner data-icon="inline-start" />}
              {t('changePassword')}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </main>
  );
}
