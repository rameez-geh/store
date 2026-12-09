import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { EllipsisIcon, PlusIcon, SearchIcon, UserXIcon } from 'lucide-react';
import { useId, useState } from 'react';
import { Controller, useForm, type Resolver } from 'react-hook-form';
import type { z } from 'zod';
import { FormInput } from '@/components/form-input';
import { PageError, PageHeader } from '@/components/page';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { toast } from '@/components/ui/toast';
import { api, ApiError, queryClient, type User } from '@/lib/api';
import { errorKey, useI18n, type MessageKey } from '@/lib/i18n';
import { newUserSchema, resetPasswordSchema, userSchema } from '@/lib/schemas';
import { canManage, managedRoles, useUser } from '@/lib/session';

const USERS_KEY = ['users'];
type NewUser = z.infer<typeof newUserSchema>;

type Dialogs =
  { kind: 'add' } | { kind: 'edit' | 'reset' | 'deactivate' | 'signOut'; user: User } | null;

// Runs a user action, then refreshes the list and confirms (or explains the failure) in a toast.
async function runAction(
  request: () => Promise<unknown>,
  done: string,
  t: (k: MessageKey) => string,
) {
  try {
    await request();
    toast.add({ title: done, type: 'success' });
    await queryClient.invalidateQueries({ queryKey: USERS_KEY });
    return true;
  } catch (error) {
    toast.add({ title: t(errorKey(error)), type: 'error' });
    return false;
  }
}

export function UsersPage() {
  const { t } = useI18n();
  const me = useUser();
  const [search, setSearch] = useState('');
  const [dialog, setDialog] = useState<Dialogs>(null);
  const users = useQuery({ queryKey: USERS_KEY, queryFn: () => api<User[]>('/users') });
  const canAdd = managedRoles(me.role).length > 0;
  const close = () => setDialog(null);

  const query = search.trim().toLowerCase();
  const shown = (users.data ?? []).filter(
    (u) => u.name.toLowerCase().includes(query) || u.email.includes(query),
  );

  return (
    <>
      <PageHeader
        title={t('usersTitle')}
        description={canAdd ? t('manageUsersText') : t('viewUsersText')}
        action={
          canAdd && (
            <Button onClick={() => setDialog({ kind: 'add' })}>
              <PlusIcon data-icon="inline-start" />
              {t('addUser')}
            </Button>
          )
        }
      />

      <div className="relative max-w-sm">
        <SearchIcon
          aria-hidden="true"
          className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          type="search"
          aria-label={t('searchUsers')}
          placeholder={t('searchUsers')}
          className="ps-8"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {users.isError ? (
        <PageError error={users.error} onRetry={() => users.refetch()} />
      ) : (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('fullName')}</TableHead>
                <TableHead>{t('email')}</TableHead>
                <TableHead>{t('role')}</TableHead>
                <TableHead>{t('status')}</TableHead>
                <TableHead className="w-0">
                  <span className="sr-only">{t('actions')}</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.isPending
                ? Array.from({ length: 4 }, (_, i) => (
                    <TableRow key={i}>
                      <TableCell colSpan={5}>
                        <Skeleton className="h-5 w-full" />
                      </TableCell>
                    </TableRow>
                  ))
                : shown.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell className="font-medium">
                        {user.name}
                        {user.id === me.id && (
                          <Badge variant="outline" className="ms-2">
                            {t('you')}
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>{user.email}</TableCell>
                      <TableCell>{t(`role_${user.role}`)}</TableCell>
                      <TableCell>
                        <UserStatus user={user} />
                      </TableCell>
                      <TableCell>
                        {user.id !== me.id && canManage(me.role, user.role) && (
                          <UserActions user={user} onOpen={setDialog} />
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
            </TableBody>
          </Table>
          {users.isSuccess && shown.length === 0 && (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <UserXIcon />
                </EmptyMedia>
                <EmptyTitle>{t('noUsersMatch', { query: search.trim() })}</EmptyTitle>
                <EmptyDescription>{t('noUsersMatchHint')}</EmptyDescription>
              </EmptyHeader>
            </Empty>
          )}
        </div>
      )}

      {dialog?.kind === 'add' && <UserFormDialog onClose={close} />}
      {dialog?.kind === 'edit' && <UserFormDialog user={dialog.user} onClose={close} />}
      {dialog?.kind === 'reset' && <ResetPasswordDialog user={dialog.user} onClose={close} />}
      {dialog?.kind === 'deactivate' && (
        <ConfirmDialog
          title={t('deactivateTitle', { name: dialog.user.name })}
          text={t('deactivateText')}
          confirm={t('deactivate')}
          destructive
          onClose={close}
          onConfirm={() =>
            runAction(
              () => api(`/users/${dialog.user.id}/deactivate`, { method: 'PATCH' }),
              t('userDeactivated', { name: dialog.user.name }),
              t,
            )
          }
        />
      )}
      {dialog?.kind === 'signOut' && (
        <ConfirmDialog
          title={t('signOutUserTitle', { name: dialog.user.name })}
          text={t('signOutUserText')}
          confirm={t('signOutUser')}
          onClose={close}
          onConfirm={() =>
            runAction(
              () => api(`/users/${dialog.user.id}/revoke-sessions`, { method: 'POST' }),
              t('userSignedOut', { name: dialog.user.name }),
              t,
            )
          }
        />
      )}
    </>
  );
}

function UserStatus({ user }: { user: User }) {
  const { t, formatDateTime } = useI18n();
  if (!user.isActive) return <Badge variant="secondary">{t('statusDeactivated')}</Badge>;
  const locked = user.lockedUntil && new Date(user.lockedUntil) > new Date();
  return (
    <div className="flex flex-wrap gap-1">
      {locked ? (
        <Badge variant="destructive">
          {t('statusLocked', { time: formatDateTime(user.lockedUntil!) })}
        </Badge>
      ) : (
        <Badge variant="outline">{t('statusActive')}</Badge>
      )}
      {user.mustChangePassword && <Badge variant="outline">{t('statusTemporaryPassword')}</Badge>}
    </div>
  );
}

function UserActions({ user, onOpen }: { user: User; onOpen: (dialog: Dialogs) => void }) {
  const { t } = useI18n();
  const locked = user.lockedUntil && new Date(user.lockedUntil) > new Date();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button variant="ghost" size="icon" aria-label={t('actionsFor', { name: user.name })} />
        }
      >
        <EllipsisIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-56">
        <DropdownMenuGroup>
          <DropdownMenuItem onClick={() => onOpen({ kind: 'edit', user })}>
            {t('editDetails')}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => onOpen({ kind: 'reset', user })}>
            {t('resetPassword')}
          </DropdownMenuItem>
          {locked && (
            <DropdownMenuItem
              onClick={() =>
                runAction(
                  () => api(`/users/${user.id}/unlock`, { method: 'POST' }),
                  t('userUnlocked', { name: user.name }),
                  t,
                )
              }
            >
              {t('unlockAccount')}
            </DropdownMenuItem>
          )}
          {user.isActive && (
            <DropdownMenuItem onClick={() => onOpen({ kind: 'signOut', user })}>
              {t('signOutUser')}
            </DropdownMenuItem>
          )}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          {user.isActive ? (
            <DropdownMenuItem
              variant="destructive"
              onClick={() => onOpen({ kind: 'deactivate', user })}
            >
              {t('deactivate')}
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem
              onClick={() =>
                runAction(
                  () => api(`/users/${user.id}/reactivate`, { method: 'PATCH' }),
                  t('userReactivated', { name: user.name }),
                  t,
                )
              }
            >
              {t('reactivate')}
            </DropdownMenuItem>
          )}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function ConfirmDialog({
  title,
  text,
  confirm,
  destructive = false,
  onConfirm,
  onClose,
}: {
  title: string;
  text: string;
  confirm: string;
  destructive?: boolean;
  onConfirm: () => Promise<boolean>;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  return (
    <AlertDialog open onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{text}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('cancel')}</AlertDialogCancel>
          <Button
            variant={destructive ? 'destructive' : 'default'}
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              if (await onConfirm()) onClose();
              setBusy(false);
            }}
          >
            {busy && <Spinner data-icon="inline-start" />}
            {confirm}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

// Shown inside a dialog: unexpected failures stay next to the form the user is filling in.
function FormFailure({ failure }: { failure: MessageKey | null }) {
  const { t } = useI18n();
  return (
    failure && (
      <Alert variant="destructive" aria-live="polite">
        <AlertDescription>{t(failure)}</AlertDescription>
      </Alert>
    )
  );
}

function UserFormDialog({ user, onClose }: { user?: User; onClose: () => void }) {
  const { t } = useI18n();
  const me = useUser();
  const roleId = useId();
  const roles = managedRoles(me.role);
  const [failure, setFailure] = useState<MessageKey | null>(null);
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof newUserSchema>>({
    // Editing never sends a password, so the edit schema simply has no password field.
    resolver: zodResolver(user ? userSchema : newUserSchema) as unknown as Resolver<NewUser>,
    defaultValues: user
      ? { name: user.name, email: user.email, role: user.role }
      : { name: '', email: '', role: roles.length === 1 ? roles[0] : undefined, password: '' },
  });

  const onSubmit = handleSubmit(async ({ name, email, role, password }) => {
    setFailure(null);
    try {
      if (user) {
        await api(`/users/${user.id}`, { method: 'PATCH', body: { name, email, role } });
      } else {
        await api('/users', { method: 'POST', body: { name, email, role, password } });
      }
      toast.add({
        title: user ? t('changesSaved') : t('userAdded', { name }),
        type: 'success',
      });
      await queryClient.invalidateQueries({ queryKey: USERS_KEY });
      onClose();
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setError('email', { message: 'errorEmailInUse' });
      } else {
        setFailure(errorKey(error));
      }
    }
  });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
          <DialogHeader>
            <DialogTitle>
              {user ? t('editUserTitle', { name: user.name }) : t('addUser')}
            </DialogTitle>
            {!user && <DialogDescription>{t('addUserDescription')}</DialogDescription>}
          </DialogHeader>
          <FieldGroup>
            <FormFailure failure={failure} />
            <FormInput
              label={t('fullName')}
              autoComplete="off"
              autoFocus
              error={errors.name}
              {...register('name')}
            />
            <FormInput
              label={t('email')}
              type="email"
              autoComplete="off"
              spellCheck={false}
              error={errors.email}
              {...register('email')}
            />
            <Controller
              name="role"
              control={control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.error ? true : undefined}>
                  <FieldLabel htmlFor={roleId}>{t('role')}</FieldLabel>
                  <Select
                    items={roles.map((role) => ({ value: role, label: t(`role_${role}`) }))}
                    value={field.value ?? null}
                    onValueChange={field.onChange}
                  >
                    <SelectTrigger
                      id={roleId}
                      className="w-full"
                      aria-invalid={fieldState.error ? true : undefined}
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {roles.map((role) => (
                          <SelectItem key={role} value={role}>
                            {t(`role_${role}`)}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                  {fieldState.error && <FieldError>{t('required')}</FieldError>}
                </Field>
              )}
            />
            {!user && (
              <FormInput
                label={t('temporaryPassword')}
                type="text"
                autoComplete="off"
                spellCheck={false}
                description={t('temporaryPasswordHint')}
                error={errors.password}
                {...register('password')}
              />
            )}
          </FieldGroup>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>{t('cancel')}</DialogClose>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Spinner data-icon="inline-start" />}
              {user ? t('saveChanges') : t('addUser')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ResetPasswordDialog({ user, onClose }: { user: User; onClose: () => void }) {
  const { t } = useI18n();
  const [failure, setFailure] = useState<MessageKey | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof resetPasswordSchema>>({
    resolver: zodResolver(resetPasswordSchema),
  });

  const onSubmit = handleSubmit(async ({ password }) => {
    setFailure(null);
    try {
      await api(`/users/${user.id}/reset-password`, { method: 'POST', body: { password } });
      toast.add({ title: t('passwordReset', { name: user.name }), type: 'success' });
      await queryClient.invalidateQueries({ queryKey: USERS_KEY });
      onClose();
    } catch (error) {
      setFailure(errorKey(error));
    }
  });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
          <DialogHeader>
            <DialogTitle>{t('resetPasswordTitle', { name: user.name })}</DialogTitle>
            <DialogDescription>{t('resetPasswordDescription')}</DialogDescription>
          </DialogHeader>
          <FieldGroup>
            <FormFailure failure={failure} />
            <FormInput
              label={t('temporaryPassword')}
              type="text"
              autoComplete="off"
              spellCheck={false}
              autoFocus
              description={t('temporaryPasswordHint')}
              error={errors.password}
              {...register('password')}
            />
          </FieldGroup>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>{t('cancel')}</DialogClose>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Spinner data-icon="inline-start" />}
              {t('resetPassword')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
