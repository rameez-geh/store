import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { EllipsisIcon, PlusIcon, SearchIcon, UserXIcon } from 'lucide-react';
import { useId, useState } from 'react';
import { Controller, useForm, type Resolver } from 'react-hook-form';
import type { z } from 'zod';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { FormInput } from '@/components/form-input';
import { PageError, PageHeader } from '@/components/page';
import { Alert, AlertDescription } from '@/components/ui/alert';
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
import { api, queryClient, type Role, type User } from '@/lib/api';
import { runAction as runUserAction, type Translate } from '@/lib/run-action';
import { errorKey, useI18n, type MessageKey } from '@/lib/i18n';
import { newUserSchema, resetPasswordSchema, userSchema } from '@/lib/schemas';
import { assignableRoles, can, outranks, useUser } from '@/lib/session';

const USERS_KEY = ['users'];
const ROLES_KEY = ['roles'];
type NewUser = z.infer<typeof newUserSchema>;

type Dialogs =
  { kind: 'add' } | { kind: 'edit' | 'reset' | 'deactivate' | 'signOut'; user: User } | null;

// Runs a user action, then refreshes the list and confirms (or explains the failure) in a toast.
const runAction = (request: () => Promise<unknown>, done: string, t: Translate) =>
  runUserAction(request, done, t, USERS_KEY);

export function UsersPage() {
  const { t, roleLabel } = useI18n();
  const me = useUser();
  const [search, setSearch] = useState('');
  const [dialog, setDialog] = useState<Dialogs>(null);
  const users = useQuery({ queryKey: USERS_KEY, queryFn: () => api<User[]>('/users') });
  const canAdd = can(me, 'users.create');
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
                      <TableCell>{roleLabel(user.role)}</TableCell>
                      <TableCell>
                        <UserStatus user={user} />
                      </TableCell>
                      <TableCell>
                        {user.id !== me.id && outranks(me, user) && (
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
  const me = useUser();
  const locked = user.lockedUntil && new Date(user.lockedUntil) > new Date();
  // Each action needs its own permission from the matrix; the API checks them again.
  const allow = {
    edit: can(me, 'users.update'),
    reset: can(me, 'users.reset_password'),
    unlock: can(me, 'users.reset_password') && locked,
    signOut: can(me, 'users.revoke_sessions') && user.isActive,
    deactivate: can(me, 'users.deactivate'),
  };
  if (!Object.values(allow).some(Boolean)) return null;

  const post = (path: string, done: string, method = 'POST') =>
    runAction(() => api(`/users/${user.id}${path}`, { method }), done, t);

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
          {allow.edit && (
            <DropdownMenuItem onClick={() => onOpen({ kind: 'edit', user })}>
              {t('editDetails')}
            </DropdownMenuItem>
          )}
          {allow.reset && (
            <DropdownMenuItem onClick={() => onOpen({ kind: 'reset', user })}>
              {t('resetPassword')}
            </DropdownMenuItem>
          )}
          {allow.unlock && (
            <DropdownMenuItem
              onClick={() => post('/unlock', t('userUnlocked', { name: user.name }))}
            >
              {t('unlockAccount')}
            </DropdownMenuItem>
          )}
          {allow.signOut && (
            <DropdownMenuItem onClick={() => onOpen({ kind: 'signOut', user })}>
              {t('signOutUser')}
            </DropdownMenuItem>
          )}
        </DropdownMenuGroup>
        {allow.deactivate && (
          <>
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
                    post('/reactivate', t('userReactivated', { name: user.name }), 'PATCH')
                  }
                >
                  {t('reactivate')}
                </DropdownMenuItem>
              )}
            </DropdownMenuGroup>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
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
  const { t, roleLabel } = useI18n();
  const me = useUser();
  const roleFieldId = useId();
  const allRoles = useQuery({ queryKey: ROLES_KEY, queryFn: () => api<Role[]>('/roles') });
  // Only roles below the person's own rank can be handed out (the API checks this too).
  const roles = assignableRoles(me, allRoles.data ?? []);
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
      ? { name: user.name, email: user.email, roleId: user.role.id }
      : { name: '', email: '', roleId: '', password: '' },
  });

  const onSubmit = handleSubmit(async ({ name, email, roleId, password }) => {
    setFailure(null);
    try {
      if (user) {
        await api(`/users/${user.id}`, { method: 'PATCH', body: { name, email, roleId } });
      } else {
        await api('/users', { method: 'POST', body: { name, email, roleId, password } });
      }
      toast.add({
        title: user ? t('changesSaved') : t('userAdded', { name }),
        type: 'success',
      });
      await queryClient.invalidateQueries({ queryKey: USERS_KEY });
      onClose();
    } catch (error) {
      if (errorKey(error) === 'errorEmailInUse') {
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
              name="roleId"
              control={control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.error ? true : undefined}>
                  <FieldLabel htmlFor={roleFieldId}>{t('role')}</FieldLabel>
                  <Select
                    items={roles.map((role) => ({ value: role.id, label: roleLabel(role) }))}
                    value={field.value ?? null}
                    onValueChange={field.onChange}
                  >
                    <SelectTrigger
                      id={roleFieldId}
                      className="w-full"
                      aria-invalid={fieldState.error ? true : undefined}
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {roles.map((role) => (
                          <SelectItem key={role.id} value={role.id}>
                            {roleLabel(role)}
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
