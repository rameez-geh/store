import { cn } from '@/lib/utils';
import { useI18n } from '@/lib/i18n';

// shortcut: text placeholder, swap for the GEH logo file when a web-ready version (SVG/PNG) exists.
export function Logo({ className }: { className?: string }) {
  const { t } = useI18n();
  return (
    <div className={cn('flex items-center gap-3', className)}>
      <div
        aria-hidden="true"
        className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary text-xs font-bold text-primary-foreground"
      >
        GEH
      </div>
      <div className="flex min-w-0 flex-col">
        <span className="truncate font-semibold">{t('appName')}</span>
        <span className="truncate text-xs text-muted-foreground">{t('companyName')}</span>
      </div>
    </div>
  );
}
