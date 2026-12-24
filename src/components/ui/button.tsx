import type { ComponentProps } from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-semibold transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*=size-])]:size-4',
  {
    variants: {
      variant: {
        default:
          'bg-primary text-primary-foreground shadow-[0_10px_30px_-12px_color-mix(in_oklab,var(--primary)_75%,transparent)] hover:-translate-y-0.5 hover:brightness-110 active:translate-y-0',
        secondary:
          'border border-border bg-card/70 text-foreground backdrop-blur hover:-translate-y-0.5 hover:border-primary/40 hover:bg-accent active:translate-y-0',
        outline:
          'border border-border bg-transparent text-foreground hover:border-primary/45 hover:bg-accent/70',
        ghost: 'text-foreground hover:bg-accent hover:text-accent-foreground',
        soft: 'bg-primary/10 text-primary-ink hover:bg-primary/15',
        destructive:
          'bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive/90',
        'destructive-outline':
          'border border-destructive/30 bg-transparent text-destructive hover:bg-destructive/10',
        link: 'h-auto rounded-none p-0 text-primary-ink underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-11 px-6',
        sm: 'h-9 px-4 text-xs',
        lg: 'h-13 px-7 text-[0.95rem]',
        icon: 'size-10 rounded-full',
        'icon-sm': 'size-8 rounded-full [&_svg:not([class*=size-])]:size-3.5',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

export interface ButtonProps
  extends ComponentProps<'button'>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

export function Button({ className, variant, size, asChild = false, ...props }: ButtonProps) {
  const Comp = asChild ? Slot : 'button'
  return <Comp className={cn(buttonVariants({ variant, size, className }))} {...props} />
}

export { buttonVariants }
