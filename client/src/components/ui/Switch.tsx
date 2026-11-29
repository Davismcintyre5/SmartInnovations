import { forwardRef, InputHTMLAttributes } from 'react';

export interface SwitchProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: string;
  description?: string;
}

export const Switch = forwardRef<HTMLInputElement, SwitchProps>(
  ({ label, description, className, id, ...rest }, ref) => {
    const inputId = id ?? rest.name;
    return (
      <label htmlFor={inputId} className="flex items-start gap-3 cursor-pointer">
        <span className="relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors">
          <input
            ref={ref}
            id={inputId}
            type="checkbox"
            role="switch"
            className="peer sr-only"
            {...rest}
          />
          <span className="absolute inset-0 rounded-full bg-gray-300 peer-checked:bg-brand-500 transition-colors dark:bg-gray-700" />
          <span className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
        </span>
        {(label || description) && (
          <span className="flex flex-col">
            {label && <span className="text-sm font-medium text-gray-900 dark:text-gray-100">{label}</span>}
            {description && <span className="text-xs text-gray-500 dark:text-gray-400">{description}</span>}
          </span>
        )}
      </label>
    );
  }
);
Switch.displayName = 'Switch';