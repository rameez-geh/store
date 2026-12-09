import { HistoryIcon, InfoIcon, KeyRoundIcon, UsersIcon } from 'lucide-react';
import { Link } from 'react-router';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useI18n, type MessageKey } from '@/lib/i18n';
import { canListUsers, managedRoles, useUser } from '@/lib/session';

export function HomePage() {
  const { t } = useI18n();
  const user = useUser();
  const manages = managedRoles(user.role).length > 0;

  const links: { to: string; title: MessageKey; text: MessageKey; icon: typeof UsersIcon }[] = [
    ...(canListUsers(user.role)
      ? [
          {
            to: '/users',
            title: 'navUsers' as const,
            text: manages ? ('manageUsersText' as const) : ('viewUsersText' as const),
            icon: UsersIcon,
          },
        ]
      : []),
    { to: '/activity', title: 'navActivity', text: 'activityText', icon: HistoryIcon },
    {
      to: '/change-password',
      title: 'changePassword',
      text: 'changePasswordText',
      icon: KeyRoundIcon,
    },
  ];

  return (
    <>
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{t('welcome', { name: user.name })}</h1>
        <p className="text-muted-foreground">{t('homeIntro')}</p>
      </header>

      {(user.role === 'STOREKEEPER' || user.role === 'TECHNICIAN') && (
        <Alert>
          <InfoIcon />
          <AlertTitle>{t('comingSoonTitle')}</AlertTitle>
          <AlertDescription>{t('comingSoonText')}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>
            <h2>{t('yourAccount')}</h2>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-[max-content_1fr]">
            <dt className="text-muted-foreground">{t('fullName')}</dt>
            <dd>{user.name}</dd>
            <dt className="text-muted-foreground">{t('email')}</dt>
            <dd>{user.email}</dd>
            <dt className="text-muted-foreground">{t('role')}</dt>
            <dd>{t(`role_${user.role}`)}</dd>
          </dl>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        {links.map(({ to, title, text, icon: Icon }) => (
          <Card key={to}>
            <CardHeader>
              <CardTitle>
                <h2 className="flex items-center gap-2">
                  <Icon aria-hidden="true" className="size-4 text-muted-foreground" />
                  {t(title)}
                </h2>
              </CardTitle>
              <CardDescription>{t(text)}</CardDescription>
              <CardAction>
                <Button
                  variant="outline"
                  size="sm"
                  nativeButton={false}
                  render={<Link to={to} aria-label={`${t('open')}: ${t(title)}`} />}
                >
                  {t('open')}
                </Button>
              </CardAction>
            </CardHeader>
          </Card>
        ))}
      </div>
    </>
  );
}
