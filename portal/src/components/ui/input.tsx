import * as React from 'react'

import { cn } from '@/lib/utils'

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<'input'>>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        ref={ref}
        data-slot="input"
        className={cn(
          'file:text-foreground placeholder:text-muted-foreground/60 selection:bg-amber-500/30 selection:text-brown-900 h-9.5 w-full min-w-0 rounded-md border border-input bg-background px-3 py-1.5 text-sm text-foreground shadow-xs outline-none transition-all duration-200 file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-xs file:font-semibold disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50',
          'hover:border-foreground/40 focus-visible:border-brown-800 focus-visible:ring-2 focus-visible:ring-brown-800/15 dark:focus-visible:border-amber-400 dark:focus-visible:ring-amber-400/25',
          'aria-invalid:border-destructive aria-invalid:ring-destructive/15',
          className,
        )}
        {...props}
      />
    )
  }
)
Input.displayName = 'Input'

export { Input }
