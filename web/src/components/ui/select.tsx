import * as React from 'react';
import * as SelectPrimitive from '@radix-ui/react-select';
import { Check, ChevronDown, ChevronUp, X } from 'lucide-react';
import { cn } from '@/src/lib/utils';

const Select = SelectPrimitive.Root;
const SelectGroup = SelectPrimitive.Group;
const SelectValue = SelectPrimitive.Value;

const SelectTrigger = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Trigger> & {
    placeholder?: string;
    leftIcon?: React.ReactNode;
    error?: boolean;
    success?: boolean;
  }
>(
  (
    { className, children, placeholder, leftIcon, error, success, ...props },
    ref
  ) => {
    const [isOpen, setIsOpen] = React.useState(false);

    return (
      <SelectPrimitive.Trigger
        ref={ref}
        onPointerDown={() => setIsOpen(!isOpen)}
        className={cn(
          'flex h-12 w-full items-center justify-between rounded-xl border bg-white px-3 py-2 text-sm',
          'ring-offset-white transition-all duration-200',
          'placeholder:text-gray-400',
          'focus:outline-none focus:ring-0 focus:ring-offset-0 focus:border-blue-500',
          'disabled:cursor-not-allowed disabled:opacity-50',
          'hover:border-blue-300',
          // États
          error && 'border-red-500 focus:border-red-500',
          success && 'border-green-500 focus:border-green-500',
          !error && !success && 'border-gray-200',
          leftIcon && 'pl-10',
          isOpen && 'border-blue-500',
          className
        )}
        {...props}
      >
        {leftIcon && (
          <div
            className={cn(
              'absolute left-3 transition-colors duration-200',
              isOpen ? 'text-blue-500' : 'text-gray-400',
              error && 'text-red-500',
              success && 'text-green-500'
            )}
          >
            {leftIcon}
          </div>
        )}

        <SelectPrimitive.Value placeholder={placeholder} />

        <div className='flex items-center gap-1'>
          {error && <X className='h-4 w-4 text-red-500' />}
          {success && <Check className='h-4 w-4 text-green-500' />}
          <ChevronDown
            className={cn(
              'h-4 w-4 opacity-50 transition-all duration-200',
              isOpen && 'rotate-180'
            )}
          />
        </div>
      </SelectPrimitive.Trigger>
    );
  }
);
SelectTrigger.displayName = SelectPrimitive.Trigger.displayName;

const SelectContent = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Content>
>(({ className, children, position = 'popper', ...props }, ref) => (
  <SelectPrimitive.Portal>
    <SelectPrimitive.Content
      ref={ref}
      className={cn(
        'relative z-50 min-w-32 overflow-hidden rounded-xl border border-gray-200 bg-white text-gray-950 shadow-lg',
        'data-[state=open]:animate-in data-[state=closed]:animate-out',
        'data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
        'data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95',
        'data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2',
        'data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2',
        position === 'popper' &&
          'data-[side=bottom]:translate-y-1 data-[side=left]:-translate-x-1',
        className
      )}
      position={position}
      {...props}
    >
      <SelectPrimitive.ScrollUpButton className='flex items-center justify-center h-8 cursor-default hover:bg-gray-50 rounded-t-lg'>
        <ChevronUp className='h-4 w-4' />
      </SelectPrimitive.ScrollUpButton>
      <SelectPrimitive.Viewport className='p-1.5'>
        {children}
      </SelectPrimitive.Viewport>
      <SelectPrimitive.ScrollDownButton className='flex items-center justify-center h-8 cursor-default hover:bg-gray-50 rounded-b-lg'>
        <ChevronDown className='h-4 w-4' />
      </SelectPrimitive.ScrollDownButton>
    </SelectPrimitive.Content>
  </SelectPrimitive.Portal>
));
SelectContent.displayName = SelectPrimitive.Content.displayName;

const SelectLabel = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Label>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Label>
>(({ className, ...props }, ref) => (
  <SelectPrimitive.Label
    ref={ref}
    className={cn(
      'py-1.5 pl-8 pr-2 text-sm font-semibold text-gray-700',
      className
    )}
    {...props}
  />
));
SelectLabel.displayName = SelectPrimitive.Label.displayName;

const SelectItem = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Item>
>(({ className, children, ...props }, ref) => (
  <SelectPrimitive.Item
    ref={ref}
    className={cn(
      'relative flex w-full cursor-default select-none items-center rounded-lg py-2 pl-8 pr-2 text-sm outline-none',
      'transition-all duration-150',
      'focus:bg-linear-to-r focus:from-blue-50 focus:to-blue-50/50 focus:text-blue-700',
      'data-disabled:pointer-events-none data-disabled:opacity-50',
      'hover:bg-blue-50',
      className
    )}
    {...props}
  >
    <span className='absolute left-2 flex h-3.5 w-3.5 items-center justify-center'>
      <SelectPrimitive.ItemIndicator>
        <Check className='h-4 w-4 text-blue-600 animate-in zoom-in duration-150' />
      </SelectPrimitive.ItemIndicator>
    </span>

    <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
  </SelectPrimitive.Item>
));
SelectItem.displayName = SelectPrimitive.Item.displayName;

const SelectSeparator = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Separator>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Separator>
>(({ className, ...props }, ref) => (
  <SelectPrimitive.Separator
    ref={ref}
    className={cn(
      '-mx-1 my-1 h-px bg-linear-to-r from-transparent via-gray-200 to-transparent',
      className
    )}
    {...props}
  />
));
SelectSeparator.displayName = SelectPrimitive.Separator.displayName;

export {
  Select,
  SelectGroup,
  SelectValue,
  SelectTrigger,
  SelectContent,
  SelectLabel,
  SelectItem,
  SelectSeparator,
};
