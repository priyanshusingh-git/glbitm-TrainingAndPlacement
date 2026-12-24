"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ALL_PARENT_OCCUPATIONS, PARENT_OCCUPATION_GROUPS } from "@/data/programs";
import { cn } from "@/lib/utils";

interface OccupationSelectProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
}

const KNOWN_OCCUPATIONS = new Set(
  ALL_PARENT_OCCUPATIONS.filter((o) => o !== "Other").map((o) => o.toLowerCase())
);

export function OccupationSelect({
  value,
  onChange,
  disabled = false,
  placeholder = "Select Occupation",
  className,
}: OccupationSelectProps) {
  const [explicitOther, setExplicitOther] = useState(false);
  const isCustomValue = Boolean(
    value && value !== "Other" && !KNOWN_OCCUPATIONS.has(value.trim().toLowerCase())
  );
  const otherSelected = value === "Other" || isCustomValue || (explicitOther && !value);

  const selectValue = otherSelected
    ? "Other"
    : ALL_PARENT_OCCUPATIONS.find((o) => o.toLowerCase() === (value || "").trim().toLowerCase()) || "";

  return (
    <div className="space-y-2">
      <Select
        value={selectValue}
        onValueChange={(next) => {
          if (next === "Other") {
            setExplicitOther(true);
            onChange(isCustomValue ? value : "");
          } else {
            setExplicitOther(false);
            onChange(next);
          }
        }}
        disabled={disabled}
      >
        <SelectTrigger
          className={cn(
            "h-10 rounded-sm bg-card",
            disabled && "bg-muted/30",
            className
          )}
        >
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent className="max-h-72">
          {PARENT_OCCUPATION_GROUPS.map((group) => (
            <SelectGroup key={group.label}>
              <SelectLabel className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                {group.label}
              </SelectLabel>
              {group.options.map((option) => (
                <SelectItem key={option} value={option}>
                  {option}
                </SelectItem>
              ))}
            </SelectGroup>
          ))}
        </SelectContent>
      </Select>

      {otherSelected && (
        <Input
          value={value === "Other" ? "" : value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          placeholder="Specify profession / occupation..."
          className={cn(
            "h-9 rounded-sm bg-card text-xs",
            disabled && "bg-muted/30"
          )}
        />
      )}
    </div>
  );
}
