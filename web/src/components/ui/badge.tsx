import * as React from 'react';
import { cn } from '@/src/lib/utils';
import { cva, type VariantProps } from 'class-variance-authority';

const badgeVariants = cva(
  'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-all duration-200 focus:outline-none focus:ring-0 focus:ring-offset-0',
  {
    variants: {
      variant: {
        default:
          'border-transparent bg-gradient-to-r from-blue-600 to-blue-500 text-white shadow-sm hover:shadow-md hover:scale-105',
        secondary:
          'border-transparent bg-gray-100 text-gray-700 hover:bg-gray-200',
        destructive:
          'border-transparent bg-gradient-to-r from-red-600 to-red-500 text-white shadow-sm hover:shadow-md',
        outline:
          'border-2 border-blue-200 bg-transparent text-blue-700 hover:bg-blue-50',
        success:
          'border-transparent bg-gradient-to-r from-green-600 to-green-500 text-white shadow-sm',
        warning:
          'border-transparent bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-sm',
        info: 'border-transparent bg-gradient-to-r from-cyan-600 to-blue-500 text-white shadow-sm',
      },
      size: {
        default: 'px-2.5 py-0.5 text-xs',
        sm: 'px-2 py-0.5 text-[10px]',
        lg: 'px-3 py-1 text-sm',
      },
      rounded: {
        default: 'rounded-full',
        sm: 'rounded-md',
        lg: 'rounded-lg',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
      rounded: 'default',
    },
  }
);

export interface BadgeProps
  extends
    React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {
  animated?: boolean;
}

function Badge({
  className,
  variant,
  size,
  rounded,
  animated,
  ...props
}: BadgeProps) {
  return (
    <div
      className={cn(
        badgeVariants({ variant, size, rounded }),
        animated && 'animate-pulse',
        className
      )}
      {...props}
    />
  );
}

export { Badge, badgeVariants };
