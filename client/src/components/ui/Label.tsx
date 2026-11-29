import { LabelHTMLAttributes } from 'react';
import { cn } from '@/utils/cn';

export interface LabelProps extends LabelHTMLAttributes<HTMLLabelElement> {
  required?: boolean;
}

export function Label({ required, className, children, ...rest }: LabelProps) {
  return (
    <label className={cn('text-sm font-medium text-gray-700 dark:text-gray-300', className)} {...rest}>
      {children}
      {required && <span className="text-red-500 ml-0.5">*</span>}
    </label>
  );
}