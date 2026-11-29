import { Avatar } from './Avatar';

interface AvatarUser {
  id: string;
  fullName: string;
  avatarUrl?: string;
}

interface AvatarGroupProps {
  users: AvatarUser[];
  max?: number;
  size?: 'xs' | 'sm' | 'md' | 'lg';
}

export function AvatarGroup({ users, max = 3, size = 'sm' }: AvatarGroupProps) {
  const shown = users.slice(0, max);
  const extra = users.length - shown.length;

  return (
    <div className="flex items-center -space-x-2">
      {shown.map((u) => (
        <Avatar key={u.id} src={u.avatarUrl} name={u.fullName} size={size} className="ring-2 ring-white dark:ring-gray-900" />
      ))}
      {extra > 0 && (
        <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-gray-200 text-xs font-medium text-gray-700 ring-2 ring-white dark:bg-gray-700 dark:text-gray-200 dark:ring-gray-900">
          +{extra}
        </span>
      )}
    </div>
  );
}