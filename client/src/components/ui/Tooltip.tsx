import { ReactNode, useState } from 'react';
import { cn } from '@/utils/cn';

interface TooltipProps {
  content: string;
  side?: 'top' | 'bottom' | 'left' | 'right';
  children: ReactNode;
}

export function Tooltip({ content, side = 'top', children }: TooltipProps) {
  const [show, setShow] = useState(false);

  return (
    <span
      className="relative inline-flex"
      onMouseEnter={() => setShow(true)}
      onMouseLeave={() => setShow(false)}
      onFocus={() => setShow(true)}
      onBlur={() => setShow(false)}
    >
      {children}
      {show && (
        <span
          className={cn(
            'absolute z-50 whitespace-nowrap rounded bg-gray-900 px-2 py-1 text-xs text-white shadow-lg dark:bg-gray-700',
            side === 'top' && 'bottom-full left-1/2 mb-1 -translate-x-1/2',
            side === 'bottom' && 'top-full left-1/2 mt-1 -translate-x-1/2',
            side === 'left' && 'right-full top-1/2 mr-1 -translate-y-1/2',
            side === 'right' && 'left-full top-1/2 ml-1 -translate-y-1/2'
          )}
        >
          {content}
        </span>
      )}
    </span>
  );
}