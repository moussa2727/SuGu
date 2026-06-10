import * as React from "react";
import * as LabelPrimitive from "@radix-ui/react-label";
import { cn } from "@/src/lib/utils";
import { cva, type VariantProps } from "class-variance-authority";

const labelVariants = cva(
  "text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 transition-all duration-200",
  {
    variants: {
      variant: {
        default: "text-gray-700",
        secondary: "text-gray-500",
        destructive: "text-red-600",
        success: "text-green-600",
        info: "text-blue-600",
      },
      size: {
        sm: "text-xs",
        default: "text-sm",
        lg: "text-base font-semibold",
      },
      animated: {
        true: "animate-in slide-in-from-top-1 duration-200",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

const Label = React.forwardRef<
  React.ElementRef<typeof LabelPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof LabelPrimitive.Root> &
    VariantProps<typeof labelVariants>
>(({ className, variant, size, animated, ...props }, ref) => (
  <LabelPrimitive.Root
    ref={ref}
    className={cn(labelVariants({ variant, size, animated }), className)}
    {...props}
  />
));
Label.displayName = LabelPrimitive.Root.displayName;

export { Label };
