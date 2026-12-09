import {
  ChevronsUpDownIcon,
  ListChecksIcon,
  ShieldIcon,
  HistoryIcon,
  HouseIcon,
  KeyRoundIcon,
  LogOutIcon,
  MonitorSmartphoneIcon,
  UsersIcon,
} from 'lucide-react';
import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { Logo } from '@/components/logo';
import { useTheme, type Theme } from '@/components/theme-provider';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
} from '@/components/ui/sidebar';
import { useI18n, type Language, type MessageKey } from '@/lib/i18n';
import { ACTIVITY_PERMISSIONS, can, signOut, useUser } from '@/lib/session';

const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

export function AppShell() {
  const { t } = useI18n();
  const user = useUser();
  const { pathname } = useLocation();

  const nav: { to: string; label: MessageKey; icon: typeof HouseIcon; show: boolean }[] = [
    { to: '/', label: 'navHome', icon: HouseIcon, show: true },
    { to: '/users', label: 'navUsers', icon: UsersIcon, show: can(user, 'users.read') },
    { to: '/roles', label: 'navRoles', icon: ShieldIcon, show: can(user, 'roles.manage') },
    {
      to: '/permissions',
      label: 'navPermissions',
      icon: ListChecksIcon,
      show: can(user, 'roles.manage'),
    },
    {
      to: '/activity',
      label: 'navActivity',
      icon: HistoryIcon,
      show: can(user, ...ACTIVITY_PERMISSIONS),
    },
  ];

  return (
    <SidebarProvider>
      <Sidebar collapsible="none" className="sticky top-0 h-svh border-e">
        <SidebarHeader className="p-4">
          <Logo />
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupContent>
              <nav aria-label={t('mainMenu')}>
                <SidebarMenu>
                  {nav
                    .filter((item) => item.show)
                    .map(({ to, label, icon: Icon }) => (
                      <SidebarMenuItem key={to}>
                        <SidebarMenuButton
                          isActive={to === '/' ? pathname === '/' : pathname.startsWith(to)}
                          render={<NavLink to={to} end={to === '/'} />}
                        >
                          <Icon />
                          <span>{t(label)}</span>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    ))}
                </SidebarMenu>
              </nav>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter>
          <AccountMenu />
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-6 md:p-8">
          <Outlet />
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}

function AccountMenu() {
  const { t, language, setLanguage, roleLabel } = useI18n();
  const { theme, setTheme } = useTheme();
  const user = useUser();
  const navigate = useNavigate();
  const [confirmAll, setConfirmAll] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton size="lg" aria-label={t('accountMenu', { name: user.name })} />
            }
          >
            <Avatar>
              <AvatarFallback>{initials(user.name)}</AvatarFallback>
            </Avatar>
            <div className="flex min-w-0 flex-1 flex-col text-start">
              <span className="truncate font-medium">{user.name}</span>
              <span className="truncate text-xs text-muted-foreground">{roleLabel(user.role)}</span>
            </div>
            <ChevronsUpDownIcon />
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" className="min-w-60">
            <DropdownMenuGroup>
              <DropdownMenuLabel className="truncate">{user.email}</DropdownMenuLabel>
              <DropdownMenuItem onClick={() => navigate('/change-password')}>
                <KeyRoundIcon />
                {t('changePassword')}
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuLabel>{t('language')}</DropdownMenuLabel>
              <DropdownMenuRadioGroup
                value={language}
                onValueChange={(value) => setLanguage(value as Language)}
              >
                <DropdownMenuRadioItem value="en">English</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="ar" lang="ar">
                  العربية
                </DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuLabel>{t('appearance')}</DropdownMenuLabel>
              <DropdownMenuRadioGroup
                value={theme}
                onValueChange={(value) => setTheme(value as Theme)}
              >
                <DropdownMenuRadioItem value="light">{t('themeLight')}</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="dark">{t('themeDark')}</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="system">{t('themeSystem')}</DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem onClick={() => signOut()}>
                <LogOutIcon />
                {t('signOut')}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setConfirmAll(true)}>
                <MonitorSmartphoneIcon />
                {t('signOutEverywhere')}
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>

        <AlertDialog open={confirmAll} onOpenChange={setConfirmAll}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t('signOutEverywhereTitle')}</AlertDialogTitle>
              <AlertDialogDescription>{t('signOutEverywhereText')}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t('cancel')}</AlertDialogCancel>
              <Button
                disabled={signingOut}
                onClick={async () => {
                  setSigningOut(true);
                  await signOut(true);
                }}
              >
                {t('signOutEverywhere')}
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
