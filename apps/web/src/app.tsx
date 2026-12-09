import type { ReactNode } from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router';
import { AppShell } from '@/components/app-shell';
import { Logo } from '@/components/logo';
import { PageError } from '@/components/page';
import { Spinner } from '@/components/ui/spinner';
import { useI18n } from '@/lib/i18n';
import { ACTIVITY_PERMISSIONS, can, useSession, useUser } from '@/lib/session';
import { ActivityPage } from '@/pages/activity';
import { ChangePasswordPage } from '@/pages/change-password';
import { HomePage } from '@/pages/home';
import { PermissionsPage } from '@/pages/permissions';
import { RolesPage } from '@/pages/roles';
import { SignInPage } from '@/pages/sign-in';
import { UsersPage } from '@/pages/users';

function Centered({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-6 p-6">
      <Logo />
      {children}
    </main>
  );
}

// Waits for the session restore that runs on page load, then routes by sign-in state.
function SessionGate({ signedIn }: { signedIn: boolean }) {
  const { t } = useI18n();
  const session = useSession();
  const { pathname } = useLocation();

  if (session.isPending) {
    return (
      <Centered>
        <Spinner aria-label={t('loading')} />
      </Centered>
    );
  }
  if (session.isError) {
    return (
      <Centered>
        <PageError error={session.error} onRetry={() => session.refetch()} />
      </Centered>
    );
  }

  const user = session.data;
  if (!signedIn) return user ? <Navigate to="/" replace /> : <Outlet />;
  if (!user) return <Navigate to="/sign-in" replace />;
  // Matches the API: a temporary password must be changed before anything else.
  if (user.mustChangePassword && pathname !== '/change-password') {
    return <Navigate to="/change-password" replace />;
  }
  return <Outlet />;
}

// Hides a page from people without the permission (the API refuses them too).
function RequirePermission({ any }: { any: readonly string[] }) {
  return can(useUser(), ...any) ? <Outlet /> : <Navigate to="/" replace />;
}

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<SessionGate signedIn={false} />}>
          <Route path="/sign-in" element={<SignInPage />} />
        </Route>
        <Route element={<SessionGate signedIn />}>
          <Route path="/change-password" element={<ChangePasswordPage />} />
          <Route element={<AppShell />}>
            <Route index element={<HomePage />} />
            <Route element={<RequirePermission any={['users.read']} />}>
              <Route path="/users" element={<UsersPage />} />
            </Route>
            <Route element={<RequirePermission any={['roles.manage']} />}>
              <Route path="/roles" element={<RolesPage />} />
              <Route path="/permissions" element={<PermissionsPage />} />
            </Route>
            <Route element={<RequirePermission any={ACTIVITY_PERMISSIONS} />}>
              <Route path="/activity" element={<ActivityPage />} />
            </Route>
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
