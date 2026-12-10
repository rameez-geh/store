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
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { describeEntry, type ActivityEntry } from '@/lib/activity-details';
import { api } from '@/lib/api';
import { can, useUser } from '@/lib/session';
import { useI18n, type MessageKey } from '@/lib/i18n';

const PAGE_SIZE = 50;
const CATEGORIES = ['security', 'users', 'system'] as const;

interface Person {
  id: string;
  name: string;
  email: string;
}

interface AuditEntry extends ActivityEntry {
  id: string;
  createdAt: string;
  actor: Person | null;
  targetUser: Person | null;
}
export function ActivityPage() {
  const { t, formatDateTime, label } = useI18n();
  const user = useUser();
  const [offset, setOffset] = useState(0);
  const [category, setCategory] = useState('all');
  const log = useQuery({
    queryKey: ['activity', offset, category],
    queryFn: () =>
      api<{ items: AuditEntry[]; total: number }>(
        `/audit-logs?limit=${PAGE_SIZE}&offset=${offset}${category === 'all' ? '' : `&category=${category}`}`,
      ),
    placeholderData: keepPreviousData,
  });

  const total = log.data?.total ?? 0;
  const categories = CATEGORIES.filter((c) => can(user, `activity.read.${c}`));
  // Name and email as they were when it happened (stored with the entry), not as they are now.
  const person = (entry: AuditEntry, who: 'actor' | 'target') =>
    entry.metadata?.[who] ?? (who === 'actor' ? entry.actor : entry.targetUser);
  // Entries without an actor were either a sign-in with an unknown email or the server CLI.
  const actorFor = (entry: AuditEntry) =>
    person(entry, 'actor') ?? {
      name: entry.action === 'LOGIN_FAILED' ? t('notSignedIn') : t('serverCommand'),
      email: '',
    };
  // Role events have no user; they name the role instead.
  const affectedFor = (entry: AuditEntry) =>
    person(entry, 'target') ??
    (entry.metadata?.role
      ? { name: t('roleAffected', { name: entry.metadata.role }), email: '' }
      : null);
  return (
    <>
      <PageHeader
        title={t('activityTitle')}
        description={t('activityDescription')}
        action={
          categories.length > 1 && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">{t('filterActivity')}</span>
              <Select
                items={[
                  { value: 'all', label: t('allActivity') },
                  ...categories.map((c) => ({ value: c, label: t(`category_${c}`) })),
                ]}
                value={category}
                onValueChange={(value) => {
                  setCategory(value ?? 'all');
                  setOffset(0);
                }}
              >
                <SelectTrigger aria-label={t('filterActivity')} className="min-w-52">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="all">{t('allActivity')}</SelectItem>
                    {categories.map((c) => (
                      <SelectItem key={c} value={c}>
                        {t(`category_${c}`)}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
          )
        }
      />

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
                  <TableHead>{t('details')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {log.isPending
                  ? Array.from({ length: 6 }, (_, i) => (
                      <TableRow key={i}>
                        <TableCell colSpan={5}>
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
                        <TableCell>
                          <Who person={actorFor(entry)} />
                        </TableCell>
                        <TableCell>
                          <Who person={affectedFor(entry)} />
                        </TableCell>
                        <TableCell>
                          <ul className="flex flex-col gap-1 text-sm">
                            {describeEntry(entry, t, label, formatDateTime).map((line) => (
                              <li key={line}>{line}</li>
                            ))}
                          </ul>
                        </TableCell>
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

// A name with the email under it, so two people with similar names can be told apart.
function Who({ person }: { person: { name: string; email: string } | null }) {
  if (!person) return <>—</>;
  return (
    <div className="flex flex-col">
      <span>{person.name}</span>
      {person.email && <span className="text-xs text-muted-foreground">{person.email}</span>}
    </div>
  );
}
