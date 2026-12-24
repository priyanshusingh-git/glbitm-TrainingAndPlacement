import { LoadingGrid, LoadingTable } from "@/components/ui/loading-states"

export default function CompanyHubLoading() {
  return (
    <div className="space-y-6 animate-fade-up pb-12">
      <div className="h-32 w-full animate-pulse rounded-md bg-muted/60" />
      <LoadingGrid items={4} className="grid-cols-2 lg:grid-cols-4" />
      <LoadingTable rows={5} cols={4} />
    </div>
  )
}
