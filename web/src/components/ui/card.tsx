import * as React from 'react';
import { cn } from '@/src/lib/utils';

const Card = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & {
    variant?: 'default' | 'outline' | 'ghost' | 'gradient';
    hoverable?: boolean;
    animated?: boolean;
  }
>(
  (
    {
      className,
      variant = 'default',
      hoverable = false,
      animated = false,
      ...props
    },
    ref
  ) => (
    <div
      ref={ref}
      className={cn(
        'rounded-2xl bg-white transition-all duration-300',
        variant === 'default' && 'border border-gray-200 shadow-sm',
        variant === 'outline' && 'border-2 border-gray-200',
        variant === 'ghost' && 'border-0 shadow-none',
        variant === 'gradient' &&
          'bg-linear-to-br from-white to-blue-50/50 border border-blue-100',
        hoverable &&
          'hover:shadow-xl hover:-translate-y-1 hover:border-blue-200 cursor-pointer',
        animated && 'animate-in fade-in slide-in-from-bottom-4 duration-500',
        className
      )}
      {...props}
    />
  )
);
Card.displayName = 'Card';

const CardHeader = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn('flex flex-col space-y-1.5 p-6 pb-4', className)}
    {...props}
  />
));
CardHeader.displayName = 'CardHeader';

const CardTitle = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLHeadingElement> & {
    gradient?: boolean;
  }
>(({ className, gradient, children, ...props }, ref) => (
  <h3
    ref={ref}
    className={cn(
      'text-xl font-bold leading-none tracking-tight',
      gradient &&
        'bg-linear-to-r from-blue-600 to-blue-400 bg-clip-text text-transparent',
      className
    )}
    {...props}
  >
    {children}
  </h3>
));
CardTitle.displayName = 'CardTitle';

const CardDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => (
  <p ref={ref} className={cn('text-sm text-gray-500', className)} {...props} />
));
CardDescription.displayName = 'CardDescription';

const CardContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div ref={ref} className={cn('p-6 pt-0', className)} {...props} />
));
CardContent.displayName = 'CardContent';

const CardFooter = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn('flex items-center p-6 pt-0', className)}
    {...props}
  />
));
CardFooter.displayName = 'CardFooter';

// Composant Card supplémentaire : CardMetric
const CardMetric = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & {
    title: string;
    value: string | number;
    icon?: React.ReactNode;
    trend?: {
      value: number;
      label: string;
      positive?: boolean;
    };
    gradient?: boolean;
  }
>(({ title, value, icon, trend, gradient, className, ...props }, ref) => (
  <Card
    ref={ref}
    hoverable
    variant={gradient ? 'gradient' : 'default'}
    className={className}
    {...props}
  >
    <CardHeader className='flex flex-row items-center justify-between pb-2'>
      <CardTitle className='text-sm font-medium text-gray-500'>
        {title}
      </CardTitle>
      {icon && (
        <div className='h-9 w-9 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center'>
          {icon}
        </div>
      )}
    </CardHeader>
    <CardContent>
      <div
        className={cn(
          'text-2xl font-bold',
          gradient &&
            'bg-linear-to-r from-blue-600 to-blue-400 bg-clip-text text-transparent'
        )}
      >
        {value}
      </div>
      {trend && (
        <p className='mt-2 flex items-center gap-1 text-xs'>
          <span className={trend.positive ? 'text-green-600' : 'text-red-600'}>
            {trend.positive ? '↑' : '↓'} {Math.abs(trend.value)}%
          </span>
          <span className='text-gray-500'>{trend.label}</span>
        </p>
      )}
    </CardContent>
  </Card>
));
CardMetric.displayName = 'CardMetric';

export {
  Card,
  CardHeader,
  CardFooter,
  CardTitle,
  CardDescription,
  CardContent,
  CardMetric,
};
