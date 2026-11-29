import { ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Info, XCircle, X } from 'lucide-react';
import { cn } from '@/utils/cn';

type Variant = 'info' | 'success' | 'warning' | 'danger';

interface AlertProps {
  variant?: Variant;
  title?: string;
  children: ReactNode;
  onClose?: () => void;
}

const variantMap = {
  info: { class: 'bg-blue-50 border-blue-200 text-blue-900 dark:bg-blue-950/40 dark:border-blue-900 dark:text-blue-200', Icon: Info },
  success: { class: 'bg-emerald-50 border-emerald-200 text-emerald-900 dark:bg-emerald-950/40 dark:border-emerald-900 dark:text-emerald-200', Icon: CheckCircle2 },
  warning: { class: 'bg-amber-50 border-amber-200 text-amber-900 dark:bg-amber-950/40 dark:border-amber-900 dark:text-amber-200', Icon: AlertCircle },
  danger: { class: 'bg-red-50 border-red-200 text-red-900 dark:bg-red-950/40 dark:border-red-900 dark:text-red-200', Icon: XCircle },
};

export function Alert({ variant = 'info', title, children, onClose }: AlertProps) {
  const { class: cls, Icon } = variantMap[variant];
  return (
    <div className={cn('flex gap-3 rounded-md border p-3 text-sm', cls)}>
      <Icon size={18} className="mt-0.5 shrink-0" />
      <div className="flex-1">
        {title && <div className="font-semibold">{title}</div>}
        <div>{children}</div>
      </div>
      {onClose && (
        <button onClick={onClose} className="shrink-0"><X size={16} /></button>
      )}
    </div>
  );
}