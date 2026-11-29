import { forwardRef, TextareaHTMLAttributes } from 'react';
import { cn } from '@/utils/cn';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: boolean;
  showCount?: boolean;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ error, showCount, maxLength, className, value, ...rest }, ref) => (
    <div className="w-full">
      <textarea
        ref={ref}
        maxLength={maxLength}
        value={value}
        className={cn(
          'w-full rounded-md border bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-500 dark:bg-gray-900 dark:text-gray-100',
          error ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 dark:border-gray-700',
          className
        )}
        {...rest}
      />
      {showCount && maxLength && (
        <div className="mt-1 text-xs text-right text-gray-500 dark:text-gray-400">
          {String(value ?? '').length}/{maxLength}
        </div>
      )}
    </div>
  )
);
Textarea.displayName = 'Textarea';