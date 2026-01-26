import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 active:scale-[0.98]",
  {
    variants: {
      variant: {
        // Primary - bold amber, confident
        default: "bg-primary text-primary-foreground hover:bg-primary/90 font-semibold",
        
        // Destructive - clear warning
        destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
        
        // Secondary - quiet, subtle background
        outline: "bg-secondary hover:bg-secondary/80 text-foreground border-0",
        
        // Secondary with border - for emphasis
        secondary: "bg-transparent border border-border hover:bg-secondary/50 text-foreground",
        
        // Ghost - minimal, text only
        ghost: "hover:bg-secondary/50 text-muted-foreground hover:text-foreground",
        
        // Link - underline style
        link: "text-primary underline-offset-4 hover:underline p-0 h-auto",
        
        // Hero - larger CTA with subtle shadow
        hero: "bg-primary text-primary-foreground hover:bg-primary/90 font-semibold shadow-md hover:shadow-lg",
        
        // Hero outline - secondary CTA
        heroOutline: "bg-transparent border border-border text-foreground hover:bg-secondary/50 font-medium",
      },
      size: {
        default: "h-10 px-5 py-2 rounded-lg text-sm",
        sm: "h-8 px-3 rounded-md text-xs",
        lg: "h-11 px-6 rounded-lg text-sm",
        xl: "h-12 px-8 rounded-lg text-base",
        icon: "h-9 w-9 rounded-lg",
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
