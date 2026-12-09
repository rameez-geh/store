import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { HistoryIcon } from 'lucide-react';
import { useState } from 'react';
import { PageError, PageHeader } from '@/components/page';
import { Button } from '@/components/ui/button';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { api } from '@/lib/api';
import { useI18n, type MessageKey } from '@/lib/i18n';

const PAGE_SIZE = 50;

interface Person {
  id: string;
  name: string;
  email: string;
}

interface AuditEntry {
  id: string;
  createdAt: string;
  action: string;
  actor: Person | null;
  targetUser: Person | null;
}

export function ActivityPage() {
  const { t, formatDateTime } = useI18n();
  const [offset, setOffset] = useState(0);
  const log = useQuery({
    queryKey: ['activity', offset],
    queryFn: () =>
      api<{ items: AuditEntry[]; total: number }>(
        `/audit-logs?limit=${PAGE_SIZE}&offset=${offset}`,
      ),
    placeholderData: keepPreviousData,
  });

  const total = log.data?.total ?? 0;
  // Entries without an actor were either a sign-in with an unknown email or the server CLI.
  const actorName = (entry: AuditEntry) =>
    entry.actor?.name ?? (entry.action === 'LOGIN_FAILED' ? t('notSignedIn') : t('serverCommand'));

  return (
    <>
      <PageHeader title={t('activityTitle')} description={t('activityDescription')} />

      {log.isError ? (
        <PageError error={log.error} onRetry={() => log.refetch()} />
      ) : log.isSuccess && total === 0 ? (
        <Empty className="rounded-md border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <HistoryIcon />
            </EmptyMedia>
            <EmptyTitle>{t('noActivity')}</EmptyTitle>
            <EmptyDescription>{t('noActivityHint')}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('dateTime')}</TableHead>
                  <TableHead>{t('whatHappened')}</TableHead>
                  <TableHead>{t('doneBy')}</TableHead>
                  <TableHead>{t('userAffected')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {log.isPending
                  ? Array.from({ length: 6 }, (_, i) => (
                      <TableRow key={i}>
                        <TableCell colSpan={4}>
                          <Skeleton className="h-5 w-full" />
                        </TableCell>
                      </TableRow>
                    ))
                  : log.data?.items.map((entry) => (
                      <TableRow key={entry.id}>
                        <TableCell className="whitespace-nowrap tabular-nums">
                          {formatDateTime(entry.createdAt)}
                        </TableCell>
                        <TableCell>{t(`action_${entry.action}` as MessageKey)}</TableCell>
                        <TableCell>{actorName(entry)}</TableCell>
                        <TableCell>{entry.targetUser?.name ?? '—'}</TableCell>
                      </TableRow>
                    ))}
              </TableBody>
            </Table>
          </div>

          {log.isSuccess && (
            <nav className="flex items-center justify-between gap-4">
              <p className="text-sm text-muted-foreground tabular-nums">
                {t('showing', {
                  from: offset + 1,
                  to: Math.min(offset + PAGE_SIZE, total),
                  total,
                })}
              </p>
              {total > PAGE_SIZE && (
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    disabled={offset === 0}
                    onClick={() => setOffset(offset - PAGE_SIZE)}
                  >
                    {t('previous')}
                  </Button>
                  <Button
                    variant="outline"
                    disabled={offset + PAGE_SIZE >= total}
                    onClick={() => setOffset(offset + PAGE_SIZE)}
                  >
                    {t('next')}
                  </Button>
                </div>
              )}
            </nav>
          )}
        </>
      )}
    </>
  );
}
