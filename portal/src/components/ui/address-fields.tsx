"use client";

import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AlertCircle, Loader2 } from "lucide-react";
import { INDIAN_STATES, DISTRICTS_BY_STATE } from "@/lib/indian-locations";
import { cn } from "@/lib/utils";

interface LgdOption {
  code: string;
  name: string;
}

export interface AddressValues {
  state: string;
  district: string;
  tehsil: string;
  block: string;
  city: string;
  locality: string;
  houseNo: string;
  pincode: string;
}

interface AddressFieldsProps {
  mode: "URBAN" | "RURAL";
  values: AddressValues;
  onChange: (patch: Partial<AddressValues>) => void;
  disabled?: boolean;
  errors?: {
    state?: string;
    district?: string;
    locality?: string;
    pincode?: string;
  };
  isPresent?: boolean;
}

function FieldLabel({ label, required, error, children }: { label: string; required?: boolean; error?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
        {label} {required && <span className="text-destructive">*</span>}
      </Label>
      {children}
      {error && (
        <div className="flex items-center gap-1 text-[11px] font-medium text-destructive px-0.5 pt-0.5">
          <AlertCircle className="h-3 w-3 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}

export function AddressFields({
  mode,
  values,
  onChange,
  disabled = false,
  errors,
  isPresent = false,
}: AddressFieldsProps) {
  const [fetchedKey, setFetchedKey] = useState("");
  const [tehsilsData, setTehsilsData] = useState<LgdOption[]>([]);
  const [blocksData, setBlocksData] = useState<LgdOption[]>([]);
  const [manualTehsil, setManualTehsil] = useState(false);
  const [manualBlock, setManualBlock] = useState(false);

  const requestKey = mode === "RURAL" && values.state && values.district ? `${values.state}::${values.district}` : "";

  // Fetch official Tehsils (sub-districts) and Blocks in Rural mode only
  useEffect(() => {
    if (!requestKey) return;
    let cancelled = false;
    Promise.all([
      fetch(`/api/locations?level=subdistricts&state=${encodeURIComponent(values.state)}&district=${encodeURIComponent(values.district)}`)
        .then((r) => r.json())
        .catch(() => ({ data: [] })),
      fetch(`/api/locations?level=blocks&state=${encodeURIComponent(values.state)}&district=${encodeURIComponent(values.district)}`)
        .then((r) => r.json())
        .catch(() => ({ data: [] })),
    ])
      .then(([subRes, blkRes]) => {
        if (cancelled) return;
        const subList: LgdOption[] = Array.isArray(subRes?.data) ? subRes.data : [];
        const blkList: LgdOption[] = Array.isArray(blkRes?.data) ? blkRes.data : [];
        setTehsilsData(subList);
        setBlocksData(blkList);
        setManualTehsil(subList.length === 0);
        setManualBlock(blkList.length === 0);
        setFetchedKey(requestKey);
      });
    return () => {
      cancelled = true;
    };
  }, [requestKey, values.state, values.district]);

  const tehsils = requestKey && fetchedKey === requestKey ? tehsilsData : [];
  const blocks = requestKey && fetchedKey === requestKey ? blocksData : [];
  const loadingTehsils = Boolean(requestKey && fetchedKey !== requestKey);
  const loadingBlocks = Boolean(requestKey && fetchedKey !== requestKey);

  const districts = DISTRICTS_BY_STATE[values.state as keyof typeof DISTRICTS_BY_STATE] || [];

  const tehsilKnown = tehsils.some((t) => t.name.toLowerCase() === (values.tehsil || "").trim().toLowerCase());
  const blockKnown = blocks.some((b) => b.name.toLowerCase() === (values.block || "").trim().toLowerCase());

  if (mode === "URBAN") {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <FieldLabel label="State" required error={errors?.state}>
          <Select
            value={values.state}
            onValueChange={(v) => onChange({ state: v, district: "" })}
            disabled={disabled}
          >
            <SelectTrigger className={cn("h-10 rounded-sm bg-card", errors?.state && "border-destructive", disabled && "bg-muted/30")}>
              <SelectValue placeholder="Select State" />
            </SelectTrigger>
            <SelectContent className="max-h-72">
              {INDIAN_STATES.map((s) => (
                <SelectItem key={s} value={s}>{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FieldLabel>

        <FieldLabel label="District" required error={errors?.district}>
          <Select
            value={values.district}
            onValueChange={(v) => onChange({ district: v })}
            disabled={disabled || !values.state}
          >
            <SelectTrigger className={cn("h-10 rounded-sm bg-card", errors?.district && "border-destructive", disabled && "bg-muted/30")}>
              <SelectValue placeholder={values.state ? "Select District" : "Select State first"} />
            </SelectTrigger>
            <SelectContent className="max-h-72">
              {districts.map((d) => (
                <SelectItem key={d} value={d}>{d}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FieldLabel>

        <FieldLabel label="City / Town">
          <Input
            value={values.city}
            onChange={(e) => onChange({ city: e.target.value })}
            disabled={disabled}
            placeholder={isPresent ? "e.g. Greater Noida" : "e.g. Lucknow"}
            className={cn("h-10 rounded-sm bg-card", disabled && "bg-muted/30")}
          />
        </FieldLabel>

        <FieldLabel label="Sector / Locality">
          <Input
            value={values.locality}
            onChange={(e) => onChange({ locality: e.target.value })}
            disabled={disabled}
            placeholder={isPresent ? "e.g. Alpha-1 / Knowledge Park III" : "e.g. Sector 18 / Civil Lines"}
            className={cn("h-10 rounded-sm bg-card", disabled && "bg-muted/30")}
          />
        </FieldLabel>

        <FieldLabel label="Block">
          <Input
            value={values.block}
            onChange={(e) => onChange({ block: e.target.value })}
            disabled={disabled}
            placeholder="e.g. Block B / Block 4"
            className={cn("h-10 rounded-sm bg-card", disabled && "bg-muted/30")}
          />
        </FieldLabel>

        <FieldLabel label="Landmark">
          <Input
            value={values.tehsil}
            onChange={(e) => onChange({ tehsil: e.target.value })}
            disabled={disabled}
            placeholder={isPresent ? "e.g. Near Pari Chowk" : "e.g. Near Railway Station"}
            className={cn("h-10 rounded-sm bg-card", disabled && "bg-muted/30")}
          />
        </FieldLabel>

        <FieldLabel label={isPresent ? "House / Flat / Hostel Room No." : "House / Flat No."}>
          <Input
            value={values.houseNo}
            onChange={(e) => onChange({ houseNo: e.target.value })}
            disabled={disabled}
            placeholder={isPresent ? "e.g. Room 204 / Flat 12" : "e.g. House 14B"}
            className={cn("h-10 rounded-sm bg-card", disabled && "bg-muted/30")}
          />
        </FieldLabel>

        <FieldLabel label="Pincode" required error={errors?.pincode}>
          <Input
            value={values.pincode}
            onChange={(e) => onChange({ pincode: e.target.value.replace(/\D/g, "").slice(0, 6) })}
            disabled={disabled}
            maxLength={6}
            placeholder="6-digit pincode"
            className={cn("h-10 rounded-sm bg-card font-mono", errors?.pincode && "border-destructive", disabled && "bg-muted/30")}
          />
        </FieldLabel>
      </div>
    );
  }

  // RURAL MODE: strict cascade State -> District -> Tehsil (dropdown) -> Block (dropdown) -> Village -> House/Ward -> Pincode
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      <FieldLabel label="State" required error={errors?.state}>
        <Select
          value={values.state}
          onValueChange={(v) => onChange({ state: v, district: "", tehsil: "", block: "", locality: "" })}
          disabled={disabled}
        >
          <SelectTrigger className={cn("h-10 rounded-sm bg-card", errors?.state && "border-destructive", disabled && "bg-muted/30")}>
            <SelectValue placeholder="Select State" />
          </SelectTrigger>
          <SelectContent className="max-h-72">
            {INDIAN_STATES.map((s) => (
              <SelectItem key={s} value={s}>{s}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FieldLabel>

      <FieldLabel label="District" required error={errors?.district}>
        <Select
          value={values.district}
          onValueChange={(v) => onChange({ district: v, tehsil: "", block: "", locality: "" })}
          disabled={disabled || !values.state}
        >
          <SelectTrigger className={cn("h-10 rounded-sm bg-card", errors?.district && "border-destructive", disabled && "bg-muted/30")}>
            <SelectValue placeholder={values.state ? "Select District" : "Select State first"} />
          </SelectTrigger>
          <SelectContent className="max-h-72">
            {districts.map((d) => (
              <SelectItem key={d} value={d}>{d}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FieldLabel>

      <FieldLabel label="Tehsil / Sub-District">
        {manualTehsil || (values.tehsil && tehsils.length > 0 && !tehsilKnown) ? (
          <div className="space-y-1.5">
            <Input
              value={values.tehsil}
              onChange={(e) => onChange({ tehsil: e.target.value, block: "", locality: "" })}
              disabled={disabled || !values.district}
              placeholder={values.district ? "Enter Tehsil" : "Select District first"}
              className={cn("h-10 rounded-sm bg-card", disabled && "bg-muted/30")}
            />
            {tehsils.length > 0 && !disabled && (
              <button
                type="button"
                onClick={() => setManualTehsil(false)}
                className="text-[10px] font-semibold text-brown-800 dark:text-amber-400 hover:underline cursor-pointer"
              >
                Choose from dropdown
              </button>
            )}
          </div>
        ) : (
          <Select
            value={tehsilKnown ? values.tehsil : ""}
            onValueChange={(v) => {
              if (v === "__OTHER__") {
                setManualTehsil(true);
                onChange({ tehsil: "", block: "", locality: "" });
              } else {
                onChange({ tehsil: v, block: "", locality: "" });
              }
            }}
            disabled={disabled || !values.district || loadingTehsils}
          >
            <SelectTrigger className={cn("h-10 rounded-sm bg-card", disabled && "bg-muted/30")}>
              <SelectValue
                placeholder={
                  !values.district
                    ? "Select District first"
                    : loadingTehsils
                      ? "Loading tehsils..."
                      : "Select Tehsil"
                }
              />
            </SelectTrigger>
            <SelectContent className="max-h-72">
              {loadingTehsils ? (
                <div className="flex items-center gap-2 px-3 py-2 text-xs text-muted-foreground">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading...
                </div>
              ) : (
                <>
                  {tehsils.map((t) => (
                    <SelectItem key={t.code} value={t.name}>{t.name}</SelectItem>
                  ))}
                  <SelectItem value="__OTHER__">Other (Type manually)</SelectItem>
                </>
              )}
            </SelectContent>
          </Select>
        )}
      </FieldLabel>

      <FieldLabel label="Block (Development Block)">
        {manualBlock || (values.block && blocks.length > 0 && !blockKnown) ? (
          <div className="space-y-1.5">
            <Input
              value={values.block}
              onChange={(e) => onChange({ block: e.target.value, locality: "" })}
              disabled={disabled || !values.tehsil}
              placeholder={values.tehsil ? "Enter Block" : "Select Tehsil first"}
              className={cn("h-10 rounded-sm bg-card", disabled && "bg-muted/30")}
            />
            {blocks.length > 0 && !disabled && (
              <button
                type="button"
                onClick={() => setManualBlock(false)}
                className="text-[10px] font-semibold text-brown-800 dark:text-amber-400 hover:underline cursor-pointer"
              >
                Choose from dropdown
              </button>
            )}
          </div>
        ) : (
          <Select
            value={blockKnown ? values.block : ""}
            onValueChange={(v) => {
              if (v === "__OTHER__") {
                setManualBlock(true);
                onChange({ block: "", locality: "" });
              } else {
                onChange({ block: v, locality: "" });
              }
            }}
            disabled={disabled || !values.tehsil || loadingBlocks}
          >
            <SelectTrigger className={cn("h-10 rounded-sm bg-card", disabled && "bg-muted/30")}>
              <SelectValue
                placeholder={
                  !values.tehsil
                    ? "Select Tehsil first"
                    : loadingBlocks
                      ? "Loading blocks..."
                      : "Select Block"
                }
              />
            </SelectTrigger>
            <SelectContent className="max-h-72">
              {loadingBlocks ? (
                <div className="flex items-center gap-2 px-3 py-2 text-xs text-muted-foreground">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading...
                </div>
              ) : (
                <>
                  {blocks.map((b) => (
                    <SelectItem key={b.code} value={b.name}>{b.name}</SelectItem>
                  ))}
                  <SelectItem value="__OTHER__">Other (Type manually)</SelectItem>
                </>
              )}
            </SelectContent>
          </Select>
        )}
      </FieldLabel>

      <FieldLabel label="Village" required error={errors?.locality}>
        <Input
          value={values.locality}
          onChange={(e) => onChange({ locality: e.target.value })}
          disabled={disabled || !values.block}
          placeholder={values.block ? "Enter Village name" : "Select Block first"}
          className={cn("h-10 rounded-sm bg-card", errors?.locality && "border-destructive", disabled && "bg-muted/30")}
        />
      </FieldLabel>

      <FieldLabel label="Gram Panchayat / Post Office">
        <Input
          value={values.city}
          onChange={(e) => onChange({ city: e.target.value })}
          disabled={disabled || !values.block}
          placeholder={values.block ? "e.g. Rampur GP / Dankaur PO" : "Select Block first"}
          className={cn("h-10 rounded-sm bg-card", disabled && "bg-muted/30")}
        />
      </FieldLabel>

      <FieldLabel label="House / Ward No.">
        <Input
          value={values.houseNo}
          onChange={(e) => onChange({ houseNo: e.target.value })}
          disabled={disabled}
          placeholder="e.g. Ward 4 / House 12"
          className={cn("h-10 rounded-sm bg-card", disabled && "bg-muted/30")}
        />
      </FieldLabel>

      <FieldLabel label="Pincode" required error={errors?.pincode}>
        <Input
          value={values.pincode}
          onChange={(e) => onChange({ pincode: e.target.value.replace(/\D/g, "").slice(0, 6) })}
          disabled={disabled}
          maxLength={6}
          placeholder="6-digit pincode"
          className={cn("h-10 rounded-sm bg-card font-mono", errors?.pincode && "border-destructive", disabled && "bg-muted/30")}
        />
      </FieldLabel>
    </div>
  );
}
