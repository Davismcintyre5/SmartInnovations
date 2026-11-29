import { Link } from 'react-router-dom';
import { useSite } from '@/context/SiteContext';
import { cn } from '@/utils/cn';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  href?: string | null;
  showText?: boolean;
  className?: string;
}

const SIZE_MAP = {
  sm: { full: 'h-7', compact: 'h-6', text: 'text-sm' },
  md: { full: 'h-9', compact: 'h-8', text: 'text-base' },
  lg: { full: 'h-12', compact: 'h-10', text: 'text-lg' },
};

export function Logo({ size = 'md', href = '/', showText = true, className }: LogoProps) {
  const { settings } = useSite();
  const siteName = settings?.siteName || 'Site';

  const img = (
    <img
      src="/favicon.svg"
      alt=""
      className={cn(showText ? SIZE_MAP[size].full : SIZE_MAP[size].compact, 'w-auto', className)}
    />
  );
  const content = (
    <span className="inline-flex items-center gap-2">
      {img}
      {showText && (
        <span className={cn('font-semibold text-gray-900 dark:text-gray-100', SIZE_MAP[size].text)}>
          {siteName}
        </span>
      )}
    </span>
  );

  if (!href) return content;
  return <Link to={href} className="inline-flex items-center" aria-label={siteName}>{content}</Link>;
}