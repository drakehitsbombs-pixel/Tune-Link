import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        // Primary - solid accent fill, editorial
        default: "bg-primary text-primary-foreground hover:bg-primary/85",
        
        // Destructive - clear warning
        destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/85",
        
        // Outline - simple border, no fill
        outline: "bg-transparent border border-border text-foreground hover:bg-muted/50",
        
        // Secondary - subtle background
        secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/70",
        
        // Ghost - minimal, text only
        ghost: "text-muted-foreground hover:text-foreground hover:bg-transparent",
        
        // Link - underline style
        link: "text-foreground underline-offset-4 hover:underline p-0 h-auto",
        
        // Hero - primary with slightly larger presence
        hero: "bg-primary text-primary-foreground hover:bg-primary/85",
        
        // Hero outline - secondary CTA
        heroOutline: "bg-transparent border border-border text-foreground hover:bg-muted/50",
      },
      size: {
        default: "h-10 px-5 py-2 rounded-md text-sm",
        sm: "h-8 px-3 rounded-md text-xs",
        lg: "h-11 px-6 rounded-md text-sm",
        xl: "h-12 px-8 rounded-md text-base",
        icon: "h-9 w-9 rounded-md",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
