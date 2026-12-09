import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { EllipsisIcon, PlusIcon } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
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
import { FieldGroup } from '@/components/ui/field';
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
import { api, queryClient, type Role } from '@/lib/api';
import { errorKey, useI18n, type MessageKey } from '@/lib/i18n';
import { runAction as run } from '@/lib/run-action';
import { roleSchema } from '@/lib/schemas';

export const ROLES_KEY = ['roles'];
type RoleRow = Role & { activeUsers: number };
type Dialogs = { kind: 'add' } | { kind: 'edit' | 'deactivate'; role: RoleRow } | null;

// Roles, the matrix, and the user list all show role names, so refresh them together.
const refreshRoleData = () =>
  Promise.all(
    [ROLES_KEY, ['matrix'], ['users']].map((queryKey) =>
      queryClient.invalidateQueries({ queryKey }),
    ),
  );

export function RolesPage() {
  const { t, roleLabel } = useI18n();
  const [dialog, setDialog] = useState<Dialogs>(null);
  const roles = useQuery({ queryKey: ROLES_KEY, queryFn: () => api<RoleRow[]>('/roles') });
  const close = () => setDialog(null);

  const reactivate = async (role: RoleRow) => {
    const ok = await run(
      () => api(`/roles/${role.id}/reactivate`, { method: 'PATCH' }),
      t('roleReactivated', { name: roleLabel(role) }),
      t,
      ROLES_KEY,
    );
    if (ok) await refreshRoleData();
  };

  return (
    <>
      <PageHeader
        title={t('rolesTitle')}
        description={t('rolesDescription')}
        action={
          <Button onClick={() => setDialog({ kind: 'add' })}>
            <PlusIcon data-icon="inline-start" />
            {t('addRole')}
          </Button>
        }
      />

      {roles.isError ? (
        <PageError error={roles.error} onRetry={() => roles.refetch()} />
      ) : (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('rank')}</TableHead>
                <TableHead>{t('roleName')}</TableHead>
                <TableHead>{t('roleNameAr')}</TableHead>
                <TableHead>{t('activeUsers')}</TableHead>
                <TableHead>{t('status')}</TableHead>
                <TableHead className="w-0">
                  <span className="sr-only">{t('actions')}</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {roles.isPending
                ? Array.from({ length: 4 }, (_, i) => (
                    <TableRow key={i}>
                      <TableCell colSpan={6}>
                        <Skeleton className="h-5 w-full" />
                      </TableCell>
                    </TableRow>
                  ))
                : roles.data.map((role) => (
                    <TableRow key={role.id}>
                      <TableCell className="tabular-nums">{role.rank}</TableCell>
                      <TableCell className="font-medium">{role.name}</TableCell>
                      <TableCell lang="ar" className="text-muted-foreground">
                        {role.nameAr ?? '—'}
                      </TableCell>
                      <TableCell className="tabular-nums">{role.activeUsers}</TableCell>
                      <TableCell>
                        {role.isSystem ? (
                          <Badge variant="outline">{t('roleFixed')}</Badge>
                        ) : role.isActive ? (
                          <Badge variant="outline">{t('statusActive')}</Badge>
                        ) : (
                          <Badge variant="secondary">{t('statusDeactivated')}</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        {!role.isSystem && (
                          <DropdownMenu>
                            <DropdownMenuTrigger
                              render={
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  aria-label={t('actionsFor', { name: roleLabel(role) })}
                                />
                              }
                            >
                              <EllipsisIcon />
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="min-w-48">
                              <DropdownMenuGroup>
                                <DropdownMenuItem onClick={() => setDialog({ kind: 'edit', role })}>
                                  {t('editDetails')}
                                </DropdownMenuItem>
                              </DropdownMenuGroup>
                              <DropdownMenuSeparator />
                              <DropdownMenuGroup>
                                {role.isActive ? (
                                  <DropdownMenuItem
                                    variant="destructive"
                                    onClick={() => setDialog({ kind: 'deactivate', role })}
                                  >
                                    {t('deactivate')}
                                  </DropdownMenuItem>
                                ) : (
                                  <DropdownMenuItem onClick={() => reactivate(role)}>
                                    {t('reactivate')}
                                  </DropdownMenuItem>
                                )}
                              </DropdownMenuGroup>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
            </TableBody>
          </Table>
        </div>
      )}

      {dialog?.kind === 'add' && <RoleFormDialog onClose={close} />}
      {dialog?.kind === 'edit' && <RoleFormDialog role={dialog.role} onClose={close} />}
      {dialog?.kind === 'deactivate' && (
        <ConfirmDialog
          title={t('deactivateRoleTitle', { name: roleLabel(dialog.role) })}
          text={t('deactivateRoleText')}
          confirm={t('deactivate')}
          destructive
          onClose={close}
          onConfirm={async () => {
            const ok = await run(
              () => api(`/roles/${dialog.role.id}/deactivate`, { method: 'PATCH' }),
              t('roleDeactivated', { name: roleLabel(dialog.role) }),
              t,
              ROLES_KEY,
            );
            if (ok) await refreshRoleData();
            return ok;
          }}
        />
      )}
    </>
  );
}

function RoleFormDialog({ role, onClose }: { role?: RoleRow; onClose: () => void }) {
  const { t } = useI18n();
  const [failure, setFailure] = useState<MessageKey | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof roleSchema>>({
    resolver: zodResolver(roleSchema),
    defaultValues: role
      ? { name: role.name, nameAr: role.nameAr ?? '', rank: role.rank }
      : { name: '', nameAr: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFailure(null);
    try {
      if (role) {
        await api(`/roles/${role.id}`, { method: 'PATCH', body: values });
      } else {
        await api('/roles', { method: 'POST', body: values });
      }
      toast.add({
        title: role ? t('changesSaved') : t('roleAdded', { name: values.name }),
        type: 'success',
      });
      await refreshRoleData();
      onClose();
    } catch (error) {
      if (errorKey(error) === 'errorRoleExists') {
        setError('rank', { message: 'errorRoleExists' });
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
            <DialogTitle>{role ? t('editRole', { name: role.name }) : t('addRole')}</DialogTitle>
          </DialogHeader>
          <FieldGroup>
            {failure && (
              <Alert variant="destructive" aria-live="polite">
                <AlertDescription>{t(failure)}</AlertDescription>
              </Alert>
            )}
            <FormInput
              label={t('roleName')}
              autoComplete="off"
              autoFocus
              error={errors.name}
              {...register('name')}
            />
            <FormInput
              label={t('roleNameAr')}
              description={t('roleNameArHint')}
              lang="ar"
              dir="rtl"
              autoComplete="off"
              error={errors.nameAr}
              {...register('nameAr')}
            />
            <FormInput
              label={t('rank')}
              description={t('rankHint')}
              type="number"
              inputMode="numeric"
              error={errors.rank}
              {...register('rank', { valueAsNumber: true })}
            />
          </FieldGroup>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>{t('cancel')}</DialogClose>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Spinner data-icon="inline-start" />}
              {role ? t('saveChanges') : t('addRole')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
