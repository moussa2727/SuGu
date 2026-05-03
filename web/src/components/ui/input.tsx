import * as React from 'react';
import { Check, X, Loader2, Eye, EyeOff } from 'lucide-react';
import { cn } from '@/src/lib/utils';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  startIcon?: React.ReactNode;
  endIcon?: React.ReactNode;
  error?: boolean;
  success?: boolean;
  loading?: boolean;
  helperText?: string;
  label?: string;
  required?: boolean;
  animated?: boolean;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      type,
      startIcon,
      endIcon,
      error,
      success,
      loading,
      helperText,
      label,
      required,
      id,
      animated = true,
      ...props
    },
    ref
  ) => {
    const [showPassword, setShowPassword] = React.useState(false);
    const [isFocused, setIsFocused] = React.useState(false);
    const inputType = type === 'password' && showPassword ? 'text' : type;
    const generatedId = React.useId();
    const inputId = id || generatedId;

    return (
      <div className='w-full'>
        {label && (
          <label
            htmlFor={inputId}
            className='block text-sm font-medium text-gray-700 mb-2 transition-all duration-200'
          >
            {label}
            {required && <span className='text-red-500 ml-1'>*</span>}
          </label>
        )}

        <div className='relative group'>
          {startIcon && (
            <div
              className={cn(
                'absolute left-3 top-1/2 transform -translate-y-1/2 transition-all duration-200',
                isFocused ? 'text-blue-500' : 'text-gray-400',
                error && 'text-red-500',
                success && 'text-green-500'
              )}
            >
              {startIcon}
            </div>
          )}

          <input
            id={inputId}
            type={inputType}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            className={cn(
              'flex h-12 w-full rounded-xl border bg-white px-3 py-2 text-sm ring-offset-white transition-all duration-200',
              'file:border-0 file:bg-transparent file:text-sm file:font-medium',
              'placeholder:text-gray-400',
              'focus:outline-none focus:ring-0 focus:ring-offset-0',
              'disabled:cursor-not-allowed disabled:opacity-50',
              // Border au focus sans ring
              isFocused && !error && 'border-blue-500',
              // États
              error && 'border-red-500 focus:border-red-500',
              success && 'border-green-500 focus:border-green-500',
              loading && 'border-blue-300',
              !error &&
                !success &&
                !loading &&
                !isFocused &&
                'border-gray-200 hover:border-blue-300',
              // Padding
              startIcon && 'pl-10',
              (endIcon || type === 'password') && 'pr-10',
              animated && 'animate-in fade-in duration-200',
              className
            )}
            ref={ref}
            aria-invalid={error}
            aria-describedby={helperText ? `${inputId}-helper` : undefined}
            {...props}
          />

          {(endIcon || type === 'password' || error || success || loading) && (
            <div className='absolute right-3 top-1/2 transform -translate-y-1/2 flex items-center gap-1'>
              {loading && (
                <Loader2 className='h-4 w-4 text-blue-500 animate-spin' />
              )}
              {success && !loading && (
                <Check className='h-4 w-4 text-green-500 animate-in zoom-in duration-200' />
              )}
              {error && !loading && !success && (
                <X className='h-4 w-4 text-red-500 animate-in zoom-in duration-200' />
              )}
              {type === 'password' && !loading && (
                <button
                  type='button'
                  onClick={() => setShowPassword(!showPassword)}
                  className='text-gray-400 hover:text-gray-600 focus:outline-none transition-colors duration-200'
                >
                  {showPassword ? (
                    <EyeOff className='h-4 w-4' />
                  ) : (
                    <Eye className='h-4 w-4' />
                  )}
                </button>
              )}
              {endIcon &&
                !loading &&
                !error &&
                !success &&
                type !== 'password' &&
                endIcon}
            </div>
          )}
        </div>

        {helperText && (
          <p
            id={`${inputId}-helper`}
            className={cn(
              'mt-1.5 text-xs transition-all duration-200',
              error && 'text-red-500',
              success && 'text-green-500',
              !error && !success && 'text-gray-500',
              animated && 'animate-in slide-in-from-top-1 duration-200'
            )}
          >
            {helperText}
          </p>
        )}
      </div>
    );
  }
);
Input.displayName = 'Input';

export { Input };
