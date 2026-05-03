import * as React from 'react';
import { Check, X, Loader2 } from 'lucide-react';
import { cn } from '@/src/lib/utils';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: boolean;
  success?: boolean;
  loading?: boolean;
  showCharCount?: boolean;
  maxLength?: number;
  label?: string;
  helperText?: string;
  required?: boolean;
  resize?: 'none' | 'vertical' | 'horizontal' | 'both';
}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  (
    {
      className,
      error,
      success,
      loading,
      showCharCount,
      maxLength,
      label,
      helperText,
      required,
      resize = 'vertical',
      value,
      onChange,
      ...props
    },
    ref
  ) => {
    const [charCount, setCharCount] = React.useState(0);
    const [isFocused, setIsFocused] = React.useState(false);
    const generatedId = React.useId();
    const textareaId = props.id || generatedId;

    const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      setCharCount(e.target.value.length);
      onChange?.(e);
    };

    React.useEffect(() => {
      if (value !== undefined) {
        setCharCount(typeof value === 'string' ? value.length : 0);
      }
    }, [value]);

    const isNearLimit = maxLength && charCount >= maxLength * 0.9;
    const isOverLimit = maxLength && charCount > maxLength;

    return (
      <div className='w-full'>
        {label && (
          <label
            htmlFor={textareaId}
            className='block text-sm font-medium text-gray-700 mb-2 transition-all duration-200'
          >
            {label}
            {required && <span className='text-red-500 ml-1'>*</span>}
          </label>
        )}

        <div className='relative group'>
          <textarea
            id={textareaId}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            className={cn(
              'flex min-h-30 w-full rounded-xl border bg-white px-3 py-2 text-sm',
              'ring-offset-white transition-all duration-200',
              'placeholder:text-gray-400',
              'focus:outline-none focus:ring-0 focus:ring-offset-0',
              'disabled:cursor-not-allowed disabled:opacity-50',
              // États
              isFocused && !error && 'border-blue-500',
              error && 'border-red-500 focus:border-red-500',
              success && 'border-green-500 focus:border-green-500',
              loading && 'border-blue-300',
              !error &&
                !success &&
                !loading &&
                !isFocused &&
                'border-gray-200 hover:border-blue-300',
              // Redimensionnement
              resize === 'none' && 'resize-none',
              resize === 'vertical' && 'resize-y',
              resize === 'horizontal' && 'resize-x',
              resize === 'both' && 'resize',
              // Padding
              'pr-12',
              className
            )}
            ref={ref}
            onChange={handleChange}
            maxLength={maxLength}
            aria-invalid={error}
            aria-describedby={helperText ? `${textareaId}-helper` : undefined}
            {...props}
          />

          {/* Icônes de statut */}
          <div className='absolute top-3 right-3 flex items-center gap-1'>
            {loading && (
              <Loader2 className='h-4 w-4 text-blue-500 animate-spin' />
            )}
            {success && !loading && (
              <Check className='h-4 w-4 text-green-500 animate-in zoom-in duration-200' />
            )}
            {error && !loading && !success && (
              <X className='h-4 w-4 text-red-500 animate-in zoom-in duration-200' />
            )}
          </div>
        </div>

        {/* Compteur de caractères et helper text */}
        <div className='mt-1.5 flex justify-between items-center'>
          {helperText && (
            <p
              id={`${textareaId}-helper`}
              className={cn(
                'text-xs transition-all duration-200',
                error && 'text-red-500',
                success && 'text-green-500',
                !error && !success && 'text-gray-500'
              )}
            >
              {helperText}
            </p>
          )}

          {showCharCount && maxLength && (
            <div
              className={cn(
                'text-xs ml-auto transition-all duration-200',
                isOverLimit && 'text-red-500 font-semibold animate-pulse',
                isNearLimit && !isOverLimit && 'text-orange-500',
                !isNearLimit && 'text-gray-400'
              )}
            >
              {charCount}/{maxLength}
            </div>
          )}
        </div>
      </div>
    );
  }
);
Textarea.displayName = 'Textarea';

export { Textarea };
