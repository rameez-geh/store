import { describe, expect, it } from 'vitest';
import { describeEntry } from './activity-details';
import { translate, type MessageKey } from './i18n';

const t = (key: MessageKey, values?: Record<string, string | number>) =>
  translate('en', key, values);
// Same fallback as the app: an unknown key is shown as it is.
const label = (key: string) => {
  try {
    return translate('en', key as MessageKey);
  } catch {
    return key;
  }
};
const time = (iso: string) => `at ${iso}`;
const describe_ = (entry: Parameters<typeof describeEntry>[0]) =>
  describeEntry(entry, t, label, time);

describe('describeEntry', () => {
  it('says what changed, from what and to what, and where it came from', () => {
    expect(
      describe_({
        action: 'USER_UPDATED',
        ip: '10.0.0.5',
        metadata: {
          changes: {
            email: { from: 'a@x.test', to: 'b@x.test' },
            role: { from: 'Technician', to: 'Manager' },
          },
        },
      }),
    ).toEqual([
      'Email changed from a@x.test to b@x.test',
      'Role changed from Technician to Manager',
      'From IP address 10.0.0.5',
    ]);
  });

  it('shows an empty value as "(empty)"', () => {
    expect(
      describe_({
        action: 'ROLE_UPDATED',
        ip: null,
        metadata: { changes: { nameAr: { from: null, to: 'مدقق' } } },
      }),
    ).toEqual(['Arabic name changed from (empty) to مدقق']);
  });

  it('lists permissions that were allowed and removed in plain words', () => {
    expect(
      describe_({
        action: 'PERMISSIONS_CHANGED',
        ip: null,
        metadata: { added: ['users.create'], removed: ['activity.read.users', 'users.fly'] },
      }),
    ).toEqual([
      'Allowed: Add users',
      // An unknown permission key is shown as it is rather than hidden.
      'No longer allowed: See changes to users and roles, perm_users.fly',
    ]);
  });

  it('explains failed sign-ins and lockouts', () => {
    expect(
      describe_({ action: 'LOGIN_FAILED', ip: null, metadata: { reason: 'bad_password' } }),
    ).toEqual(['Reason: wrong password']);
    expect(
      describe_({
        action: 'ACCOUNT_LOCKED',
        ip: null,
        metadata: { until: '2026-12-09T10:00:00Z', minutes: 15 },
      }),
    ).toEqual(['Locked for 15 minutes, until at 2026-12-09T10:00:00Z']);
  });

  it('has nothing to say for an entry with no context', () => {
    expect(describe_({ action: 'LOGOUT', ip: null, metadata: null })).toEqual([]);
  });
});
