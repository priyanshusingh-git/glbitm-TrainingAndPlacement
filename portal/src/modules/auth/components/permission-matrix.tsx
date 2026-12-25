"use client"

import React from "react"
import { Checkbox } from "@/components/ui/checkbox"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import {
  ALL_STAFF_PERMISSIONS,
  CRUD_ACTIONS,
  applyCrudPreset,
  countEnabledModules,
  getModuleActions,
  setModuleAccess,
  setModuleAction,
  type StaffPermission,
} from "@/lib/staff-permissions"

interface PermissionMatrixProps {
  permissions: string[]
  onChange: (next: string[]) => void
}

const CATEGORIES: Array<"Placements" | "Training & CDC" | "Students & Comms" | "Administration"> = [
  "Placements",
  "Training & CDC",
  "Students & Comms",
  "Administration",
]

export function PermissionMatrix({ permissions, onChange }: PermissionMatrixProps) {
  const enabledCount = countEnabledModules(permissions)

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Label className="text-xs font-bold uppercase tracking-wider">
          Module &amp; Action Permissions ({enabledCount} of {ALL_STAFF_PERMISSIONS.length} modules)
        </Label>
        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onChange(applyCrudPreset(permissions, "full"))}
            className="h-6 px-2 text-[10px] font-semibold cursor-pointer"
          >
            Full CRUD
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onChange(applyCrudPreset(permissions, "no_delete"))}
            className="h-6 px-2 text-[10px] font-semibold cursor-pointer"
          >
            No Delete
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onChange(applyCrudPreset(permissions, "view_only"))}
            className="h-6 px-2 text-[10px] font-semibold cursor-pointer"
          >
            View Only
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onChange(applyCrudPreset(permissions, "clear"))}
            className="h-6 px-2 text-[10px] font-semibold text-muted-foreground hover:text-destructive cursor-pointer"
          >
            Clear
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-md border border-border/70 bg-muted/10">
        <div className="min-w-[360px]">
          <div className="grid grid-cols-[1fr_repeat(4,52px)] items-center gap-1 px-3 py-2 bg-muted/40 border-b border-border/60 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
          <span>Module</span>
          <span className="text-center">View</span>
          {CRUD_ACTIONS.map((a) => (
            <span key={a.id} className="text-center">{a.label}</span>
          ))}
        </div>

        <div className="divide-y divide-border/40 max-h-[300px] overflow-y-auto">
          {CATEGORIES.map((category) => {
            const mods = ALL_STAFF_PERMISSIONS.filter((m) => m.category === category)
            return (
              <div key={category}>
                <div className="px-3 py-1 bg-muted/20 text-[9px] font-bold uppercase tracking-widest text-muted-foreground">
                  {category}
                </div>
                <div className="divide-y divide-border/30">
                  {mods.map((perm) => {
                    const actions = getModuleActions(permissions, perm.id)
                    return (
                      <div
                        key={perm.id}
                        className="grid grid-cols-[1fr_repeat(4,52px)] items-center gap-1 px-3 py-2 text-xs hover:bg-muted/20 transition-colors"
                      >
                        <span className="font-medium text-foreground truncate pr-2">
                          {perm.label}
                        </span>
                        <div className="flex justify-center">
                          <Checkbox
                            checked={actions.view}
                            onCheckedChange={(checked) =>
                              onChange(setModuleAccess(permissions, perm.id as StaffPermission, Boolean(checked)))
                            }
                            aria-label={`View ${perm.label}`}
                          />
                        </div>
                        {CRUD_ACTIONS.map((a) =>
                          perm.supportsCrud ? (
                            <div key={a.id} className="flex justify-center">
                              <Checkbox
                                checked={actions[a.id]}
                                onCheckedChange={(checked) =>
                                  onChange(setModuleAction(permissions, perm.id as StaffPermission, a.id, Boolean(checked)))
                                }
                                aria-label={`${a.label} ${perm.label}`}
                              />
                            </div>
                          ) : (
                            <div key={a.id} className="text-center text-[10px] text-muted-foreground/40">
                              —
                            </div>
                          )
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
        </div>
      </div>
      <p className="text-[11px] text-muted-foreground">
        Unchecking <strong>Delete</strong> lets staff view, add, and edit records safely without permanent removal. Checking Add/Modify/Delete automatically enables View.
      </p>
    </div>
  )
}
