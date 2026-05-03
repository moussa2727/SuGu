import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { Loader2 } from 'lucide-react';
import { cn } from '@/src/lib/utils';
import { cva, type VariantProps } from 'class-variance-authority';

const buttonVariants = cva(
  'inline-flex items-center justify-center whitespace-nowrap rounded-xl text-sm font-medium ring-offset-background transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.97] relative overflow-hidden group',
  {
    variants: {
      variant: {
        default:
          'bg-gradient-to-r from-blue-600 to-blue-500 text-white shadow-md hover:shadow-lg hover:from-blue-700 hover:to-blue-600',
        destructive:
          'bg-gradient-to-r from-red-600 to-red-500 text-white shadow-md hover:shadow-lg hover:from-red-700 hover:to-red-600',
        outline:
          'border-2 border-blue-600 bg-transparent text-blue-600 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-700',
        secondary:
          'bg-gray-100 text-gray-900 shadow-sm hover:bg-gray-200 hover:shadow-md',
        ghost: 'hover:bg-blue-50 hover:text-blue-600 text-gray-600',
        link: 'text-blue-600 underline-offset-4 hover:underline',
        glass:
          'bg-white/20 backdrop-blur-md border border-white/30 text-white shadow-lg hover:bg-white/30',
      },
      size: {
        default: 'h-11 px-5 py-2',
        sm: 'h-9 rounded-lg px-4 text-xs',
        lg: 'h-13 rounded-xl px-8 text-base',
        xl: 'h-15 rounded-2xl px-10 text-lg',
        icon: 'h-11 w-11 rounded-xl',
        'icon-sm': 'h-9 w-9 rounded-lg',
        'icon-lg': 'h-13 w-13 rounded-xl',
      },
      fullWidth: {
        true: 'w-full',
      },
      glow: {
        true: 'shadow-lg shadow-blue-500/30',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  glow?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant,
      size,
      fullWidth,
      asChild = false,
      loading,
      leftIcon,
      rightIcon,
      glow,
      children,
      ...props
    },
    ref
  ) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        className={cn(
          buttonVariants({ variant, size, fullWidth, glow, className })
        )}
        ref={ref}
        disabled={loading || props.disabled}
        {...props}
      >
        {/* Ripple effect on click */}
        <span className='absolute inset-0 overflow-hidden rounded-xl'>
          <span className='absolute inset-0 -translate-x-full group-active:translate-x-0 bg-white/20 transition-transform duration-500 ease-out' />
        </span>

        {loading ? (
          <>
            <Loader2
              className={cn('h-4 w-4 animate-spin', children && 'mr-2')}
            />
            {children}
          </>
        ) : (
          <>
            {leftIcon && (
              <span
                className={cn(
                  'mr-2 transition-transform duration-200 group-hover:scale-110',
                  size === 'icon' && 'mr-0'
                )}
              >
                {leftIcon}
              </span>
            )}
            {children}
            {rightIcon && (
              <span
                className={cn(
                  'ml-2 transition-transform duration-200 group-hover:translate-x-0.5',
                  size === 'icon' && 'ml-0'
                )}
              >
                {rightIcon}
              </span>
            )}
          </>
        )}
      </Comp>
    );
  }
);
Button.displayName = 'Button';

export { Button, buttonVariants };
