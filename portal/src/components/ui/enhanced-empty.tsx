import { LucideIcon } from "lucide-react"
import { EmptyState } from "@/components/ui/empty-state"

interface EnhancedEmptyProps {
  icon?: LucideIcon
  title: string
  description: string
  action?: {
    label: string
    onClick: () => void
  }
  className?: string
  variant?: "default" | "minimal" | "illustrated"
}

/**
 * Unified wrapper around EmptyState so all empty views share one Prestige design.
 */
export function EnhancedEmpty({
  variant = "default",
  ...props
}: EnhancedEmptyProps) {
  return (
    <EmptyState
      variant={variant === "illustrated" ? "card" : variant}
      {...props}
    />
  )
}
