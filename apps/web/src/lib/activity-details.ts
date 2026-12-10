import type { MessageKey } from './i18n';

type T = (key: MessageKey, values?: Record<string, string | number>) => string;

export interface Snapshot {
  name: string;
  email: string;
  role: string;
}

// What the API stored with an entry (see AuditService.record). Everything is optional.
export interface AuditMetadata {
  actor?: Snapshot;
  target?: Snapshot;
  changes?: Record<string, { from: unknown; to: unknown }>;
  added?: string[];
  removed?: string[];
  reason?: string;
  until?: string;
  minutes?: number;
  role?: string;
  rank?: number;
}

export interface ActivityEntry {
  action: string;
  ip: string | null;
  metadata: AuditMetadata | null;
}

// Turns an entry's stored context into short plain sentences, so the log can be investigated
// later without the database: what changed (before and after), why, until when, and from where.
export function describeEntry(
  entry: ActivityEntry,
  t: T,
  label: (key: string) => string,
  formatDateTime: (iso: string) => string,
): string[] {
  const meta = entry.metadata ?? {};
  const shown = (value: unknown) =>
    value === null || value === undefined || value === '' ? t('emptyValue') : String(value);
  const lines: string[] = [];

  for (const [field, { from, to }] of Object.entries(meta.changes ?? {})) {
    lines.push(
      t('changeLine', { field: label(`change_${field}`), from: shown(from), to: shown(to) }),
    );
  }
  const list = (keys: string[]) => keys.map((k) => label(`perm_${k}`)).join(', ');
  if (meta.added?.length) lines.push(t('permAdded', { list: list(meta.added) }));
  if (meta.removed?.length) lines.push(t('permRemoved', { list: list(meta.removed) }));
  if (meta.reason) lines.push(label(`reason_${meta.reason}`));
  if (meta.until) {
    lines.push(t('lockedFor', { minutes: meta.minutes ?? 0, time: formatDateTime(meta.until) }));
  }
  if (entry.action === 'USER_CREATED' && meta.role) lines.push(t('createdAs', { role: meta.role }));
  if (/^ROLE_(CREATED|DEACTIVATED|REACTIVATED)$/.test(entry.action) && meta.rank !== undefined) {
    lines.push(t('rankLine', { rank: meta.rank }));
  }
  if (entry.ip) lines.push(t('fromIp', { ip: entry.ip }));
  return lines;
}
