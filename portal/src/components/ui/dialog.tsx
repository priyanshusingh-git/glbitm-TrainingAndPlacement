'use client'

import * as React from 'react'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import { XIcon } from 'lucide-react'

import { cn } from '@/lib/utils'

function Dialog({
 ...props
}: React.ComponentProps<typeof DialogPrimitive.Root>) {
 return <DialogPrimitive.Root data-slot="dialog" {...props} />
}

function DialogTrigger({
 ...props
}: React.ComponentProps<typeof DialogPrimitive.Trigger>) {
 return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />
}

function DialogPortal({
 ...props
}: React.ComponentProps<typeof DialogPrimitive.Portal>) {
 return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />
}

function DialogClose({
 ...props
}: React.ComponentProps<typeof DialogPrimitive.Close>) {
 return <DialogPrimitive.Close data-slot="dialog-close" {...props} />
}

const DialogOverlay = React.forwardRef<
 React.ElementRef<typeof DialogPrimitive.Overlay>,
 React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className, ...props }, ref) => (
 <DialogPrimitive.Overlay
 ref={ref}
 data-slot="dialog-overlay"
 className={cn(
 'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-50 bg-black/50',
 className,
 )}
 {...props}
 />
))
DialogOverlay.displayName = DialogPrimitive.Overlay.displayName

const DialogContent = React.forwardRef<
 React.ElementRef<typeof DialogPrimitive.Content>,
 React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> & {
 showCloseButton?: boolean
 }
>(({ className, children, showCloseButton = true, ...props }, ref) => (
 <DialogPortal data-slot="dialog-portal">
 <DialogOverlay />
 <DialogPrimitive.Content
 ref={ref}
 data-slot="dialog-content"
 className={cn(
 'bg-background data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 fixed top-[50%] left-[50%] z-50 grid w-full max-w-[calc(100%-2rem)] translate-x-[-50%] translate-y-[-50%] gap-4 rounded-md border p-6 shadow-lg duration-200 sm:max-w-lg',
 className,
 )}
 {...props}
 >
 {children}
 {showCloseButton && (
 <DialogPrimitive.Close
 data-slot="dialog-close"
 className="ring-offset-background focus:ring-ring data-[state=open]:bg-accent data-[state=open]:text-muted-foreground absolute top-4 right-4 rounded-xs opacity-70 transition-opacity hover:opacity-100 focus:ring-2 focus:ring-offset-2 focus:outline-hidden disabled:pointer-events-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4"
 >
 <XIcon />
 <span className="sr-only">Close</span>
 </DialogPrimitive.Close>
 )}
 </DialogPrimitive.Content>
 </DialogPortal>
))
DialogContent.displayName = DialogPrimitive.Content.displayName

function DialogHeader({ className, ...props }: React.ComponentProps<'div'>) {
 return (
 <div
 data-slot="dialog-header"
 className={cn('flex flex-col gap-2 text-center sm:text-left', className)}
 {...props}
 />
 )
}

function DialogFooter({ className, ...props }: React.ComponentProps<'div'>) {
 return (
 <div
 data-slot="dialog-footer"
 className={cn(
 'flex flex-col-reverse gap-2 sm:flex-row sm:justify-end',
 className,
 )}
 {...props}
 />
 )
}

const DialogTitle = React.forwardRef<
 React.ElementRef<typeof DialogPrimitive.Title>,
 React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
 <DialogPrimitive.Title
 ref={ref}
 data-slot="dialog-title"
 className={cn('text-lg leading-none font-semibold', className)}
 {...props}
 />
))
DialogTitle.displayName = DialogPrimitive.Title.displayName

const DialogDescription = React.forwardRef<
 React.ElementRef<typeof DialogPrimitive.Description>,
 React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
 <DialogPrimitive.Description
 ref={ref}
 data-slot="dialog-description"
 className={cn('text-muted-foreground text-sm', className)}
 {...props}
 />
))
DialogDescription.displayName = DialogPrimitive.Description.displayName

interface PrestigeDialogHeaderProps {
 icon?: React.ReactNode
 title: React.ReactNode
 description?: React.ReactNode
 className?: string
}

/**
 * Standardized Prestige Institutional dialog header with icon badge and serif title.
 */
function PrestigeDialogHeader({
 icon,
 title,
 description,
 className,
}: PrestigeDialogHeaderProps) {
 return (
 <DialogHeader className={cn('p-6 pb-4 border-b border-border/50 bg-muted/20', className)}>
 <div className="flex items-center gap-3 text-left">
 {icon && (
 <div className="flex h-10 w-10 items-center justify-center rounded-sm bg-brown-800/10 text-brown-800 dark:bg-amber-400/10 dark:text-amber-400 border border-brown-800/20 dark:border-amber-400/20 shrink-0">
 {icon}
 </div>
 )}
 <div>
 <DialogTitle className="text-xl font-bold font-display text-foreground">
 {title}
 </DialogTitle>
 {description && (
 <DialogDescription className="text-xs text-muted-foreground mt-0.5">
 {description}
 </DialogDescription>
 )}
 </div>
 </div>
 </DialogHeader>
 )
}

export {
 Dialog,
 DialogClose,
 DialogContent,
 DialogDescription,
 DialogFooter,
 DialogHeader,
 DialogOverlay,
 DialogPortal,
 DialogTitle,
 DialogTrigger,
 PrestigeDialogHeader,
}
