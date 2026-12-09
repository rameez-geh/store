import { useQuery } from '@tanstack/react-query';
import { Fragment, useState } from 'react';
import { PageError, PageHeader } from '@/components/page';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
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
import { errorKey, useI18n } from '@/lib/i18n';

interface Matrix {
  permissions: { key: string; group: string; locked: boolean }[];
  roles: (Role & { permissions: string[] })[];
}

const MATRIX_KEY = ['matrix'];
const sameSet = (a: string[], b: string[]) =>
  a.length === b.length && a.every((k) => b.includes(k));

export function PermissionsPage() {
  const { t, roleLabel, label } = useI18n();
  const matrix = useQuery({ queryKey: MATRIX_KEY, queryFn: () => api<Matrix>('/roles/matrix') });
  // Unsaved edits, by role id. A role missing here shows what the server has.
  const [draft, setDraft] = useState<Record<string, string[]>>({});
  const [saving, setSaving] = useState(false);

  const roles = matrix.data?.roles ?? [];
  const held = (role: Matrix['roles'][number]) => draft[role.id] ?? role.permissions;
  const changed = roles.filter((r) => !r.isSystem && !sameSet(held(r), r.permissions));

  const toggle = (role: Matrix['roles'][number], key: string, on: boolean) =>
    setDraft((d) => ({
      ...d,
      [role.id]: on ? [...held(role), key] : held(role).filter((k) => k !== key),
    }));

  const save = async () => {
    setSaving(true);
    try {
      await Promise.all(
        changed.map((role) =>
          api(`/roles/${role.id}/permissions`, {
            method: 'PUT',
            body: { permissions: held(role) },
          }),
        ),
      );
      toast.add({ title: t('permissionsSaved'), type: 'success' });
      setDraft({});
      await queryClient.invalidateQueries({ queryKey: MATRIX_KEY });
    } catch (error) {
      toast.add({ title: t(errorKey(error)), type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader
        title={t('permissionsTitle')}
        description={t('permissionsDescription')}
        action={
          <div className="flex items-center gap-3">
            {changed.length > 0 && (
              <span className="text-sm text-muted-foreground">{t('unsavedChanges')}</span>
            )}
            <Button
              variant="outline"
              disabled={changed.length === 0 || saving}
              onClick={() => setDraft({})}
            >
              {t('discardChanges')}
            </Button>
            <Button disabled={changed.length === 0 || saving} onClick={save}>
              {saving && <Spinner data-icon="inline-start" />}
              {t('saveChanges')}
            </Button>
          </div>
        }
      />

      {matrix.isError ? (
        <PageError error={matrix.error} onRetry={() => matrix.refetch()} />
      ) : (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('whatPeopleCanDo')}</TableHead>
                {roles.map((role) => (
                  <TableHead key={role.id} className="text-center">
                    <div>{roleLabel(role)}</div>
                    <div className="text-xs font-normal text-muted-foreground tabular-nums">
                      {role.rank}
                    </div>
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {matrix.isPending
                ? Array.from({ length: 6 }, (_, i) => (
                    <TableRow key={i}>
                      <TableCell colSpan={6}>
                        <Skeleton className="h-5 w-full" />
                      </TableCell>
                    </TableRow>
                  ))
                : matrix.data.permissions.map((permission, i, all) => (
                    <Fragment key={permission.key}>
                      {permission.group !== all[i - 1]?.group && (
                        <TableRow className="bg-muted/50 hover:bg-muted/50">
                          <TableCell colSpan={roles.length + 1} className="font-medium">
                            {label(`group_${permission.group}`)}
                          </TableCell>
                        </TableRow>
                      )}
                      <TableRow>
                        <TableCell>
                          {label(`perm_${permission.key}`)}
                          {permission.locked && (
                            <span className="ms-2 text-xs text-muted-foreground">
                              ({t('onlySuperAdmin')})
                            </span>
                          )}
                        </TableCell>
                        {roles.map((role) => (
                          <TableCell key={role.id} className="text-center">
                            <Checkbox
                              aria-label={t('canDoFor', {
                                permission: label(`perm_${permission.key}`),
                                role: roleLabel(role),
                              })}
                              checked={role.isSystem || held(role).includes(permission.key)}
                              // The Super admin always holds everything, and locked items are never granted.
                              disabled={role.isSystem || permission.locked || saving}
                              onCheckedChange={(on) => toggle(role, permission.key, on)}
                            />
                          </TableCell>
                        ))}
                      </TableRow>
                    </Fragment>
                  ))}
            </TableBody>
          </Table>
        </div>
      )}
    </>
  );
}
