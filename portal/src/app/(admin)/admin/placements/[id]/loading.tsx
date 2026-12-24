import { LoadingGrid, LoadingTable } from "@/components/ui/loading-states"

export default function PlacementDriveLoading() {
  return (
    <div className="space-y-6 animate-fade-up pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/50 pb-4">
        <div className="space-y-2">
          <div className="h-7 w-64 animate-pulse rounded-md bg-muted/70" />
          <div className="h-4 w-48 animate-pulse rounded-md bg-muted/50" />
        </div>
        <div className="flex gap-2">
          <div className="h-9 w-28 animate-pulse rounded-md bg-muted/60" />
          <div className="h-9 w-36 animate-pulse rounded-md bg-muted/60" />
        </div>
      </div>
      <LoadingGrid items={4} className="grid-cols-2 lg:grid-cols-4" />
      <LoadingTable rows={6} cols={5} />
    </div>
  )
}
