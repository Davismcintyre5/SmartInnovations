import { cn } from '@/utils/cn';
import {
  STATUS_COLORS,
  INNOVATION_STATUS_LABELS,
  IDEA_STATUS_LABELS,
  USER_STATUS_LABELS,
} from '@/utils/constants';

type Status = string;

const LABEL_MAP: Record<string, string> = {
  ...USER_STATUS_LABELS,
  ...INNOVATION_STATUS_LABELS,
  ...IDEA_STATUS_LABELS,
  accepted: 'Accepted',
  declined: 'Declined',
  completed: 'Completed',
  failed: 'Failed',
  running: 'Running',
};

export function StatusBadge({ status, className }: { status: Status; className?: string }) {
  const color = STATUS_COLORS[status] ?? STATUS_COLORS.inactive;
  const label = LABEL_MAP[status] ?? status;
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium capitalize',
        color,
        className
      )}
    >
      {label}
    </span>
  );
}