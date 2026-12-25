"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Heading } from "@/components/ui/heading"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Building2, Plus, MapPin, Users, IndianRupee, Calendar, Briefcase } from "lucide-react"
import Link from "next/link"

interface CompanySectionProps {
 companies?: any[];
}

const defaultCompanies = [
 {
 id: 1,
 name:"TechCorp India",
 industry:"Technology",
 location:"Bangalore",
 positions: 15,
 package:"12-18 LPA",
 driveDate:"Feb 10, 2026",
 status:"upcoming",
 },
 // ... Mock data usually here, simplified for brevity as fallback
];

export function CompanySection({ companies }: CompanySectionProps) {
 const displayCompanies = companies || []; // defaultCompanies;

 return (
 <Card className="overflow-hidden border-border/50 bg-card py-0 gap-0">
  <CardHeader className="flex flex-wrap items-center justify-between gap-3 border-b border-border/50 bg-muted/10 py-4">
   <CardTitle className="flex min-w-0 items-center gap-2 text-lg font-bold tracking-tight">
     <div className="shrink-0 rounded-sm border border-border/60 bg-primary/10 p-2 shadow-sm">
       <Building2 className="h-5 w-5 text-primary" />
     </div>
     <span className="truncate">Company Management</span>
   </CardTitle>
  <Button size="sm" asChild className="shrink-0 cursor-pointer">
    <Link href="/admin/companies?action=new">
      <Plus className="mr-2 h-4 w-4" />
      Add Company
    </Link>
  </Button>
  </CardHeader>
 <CardContent className="p-5">
 {displayCompanies.length === 0 ? (
 <div className="flex flex-col items-center justify-center rounded-md border border-dashed border-border/70 bg-muted/10 px-4 py-10 text-center">
   <Building2 className="h-8 w-8 text-muted-foreground/40 mb-2" />
   <p className="text-sm font-medium text-foreground">No corporate partners registered yet</p>
   <p className="text-xs text-muted-foreground mt-1 max-w-xs">
     Add recruiting companies to start scheduling campus placement drives.
   </p>
   <Button size="sm" asChild className="mt-4 cursor-pointer">
     <Link href="/admin/companies?action=new">
       <Plus className="mr-1.5 h-3.5 w-3.5" />
       Register Partner
     </Link>
   </Button>
 </div>
 ) : (
 <div className="grid gap-4 sm:grid-cols-2">
 {displayCompanies.map((company) => (
  <div
    key={company.id}
    className="premium-muted space-y-4 rounded-md border border-border/50 p-5 transition-all duration-300 hover:bg-card-hover hover:border-primary/30 hover:shadow-md"
  >
        <div className="flex items-start justify-between">
          <div>
            <Heading variant="card-title" as="h3">{company.name}</Heading>
            <p className="text-sm text-muted-foreground">
              {company.industry}
            </p>
          </div>
          <Badge
            variant={company.status === "upcoming" ? "default" : "secondary"}
            className={
              company.status === "upcoming"
                ? "bg-primary/10 text-primary border-primary/20"
                : "bg-success/10 text-success border-success/20"
            }
          >
            {company.status === "upcoming" ? "Upcoming" : "Completed"}
          </Badge>
        </div>

 <div className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
 <div className="flex items-center gap-1.5 text-muted-foreground">
 <MapPin className="h-3.5 w-3.5" />
 <span>{company.location}</span>
 </div>
  <div className="flex items-center gap-1.5 text-muted-foreground">
  <Briefcase className="h-3.5 w-3.5" />
  <span>{company.positions} {company.positions === 1 ? 'drive' : 'drives'}</span>
  </div>
 <div className="flex items-center gap-1.5 text-muted-foreground">
 <IndianRupee className="h-3.5 w-3.5" />
 <span>{company.package}</span>
 </div>
 <div className="flex items-center gap-1.5 text-muted-foreground">
 <Calendar className="h-3.5 w-3.5" />
 <span>{company.driveDate}</span>
 </div>
 </div>

 {company.status ==="completed" && company.hired && (
 <div className="border-t border-border/60 pt-2">
 <p className="text-sm">
 <span className="font-medium text-success">{company.hired}</span>
 <span className="text-muted-foreground">
 {""}
 students hired out of {company.positions} positions
 </span>
 </p>
 </div>
 )}

 <div className="flex flex-wrap gap-2 pt-2">
 <Button variant="outline" size="sm" asChild className="flex-1 bg-transparent cursor-pointer">
   <Link href="/admin/companies">View Details</Link>
 </Button>
 {company.status ==="upcoming" && (
 <Button size="sm" asChild className="flex-1 cursor-pointer">
   <Link href="/admin/placements">Manage Drive</Link>
 </Button>
 )}
 </div>
 </div>
 ))}
 </div>
 )}
 </CardContent>
 </Card>
 )
}
