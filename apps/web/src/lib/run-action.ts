import { toast } from '@/components/ui/toast';
import { queryClient } from './api';
import { errorKey, type MessageKey } from './i18n';

export type Translate = (key: MessageKey) => string;

// Runs an admin action, then refreshes the list and confirms (or explains the failure) in a toast.
export async function runAction(
  request: () => Promise<unknown>,
  done: string,
  t: Translate,
  queryKey: readonly unknown[],
): Promise<boolean> {
  try {
    await request();
    toast.add({ title: done, type: 'success' });
    await queryClient.invalidateQueries({ queryKey });
    return true;
  } catch (error) {
    toast.add({ title: t(errorKey(error)), type: 'error' });
    return false;
  }
}
