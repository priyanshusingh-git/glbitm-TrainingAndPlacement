import { LoadingGrid } from "@/components/ui/loading-states"

export default function TrainerLoading() {
  return (
    <div className="space-y-6 animate-fade-up pb-12">
      <div className="h-10 w-56 animate-pulse rounded-md bg-muted/60" />
      <LoadingGrid items={6} />
    </div>
  )
}
