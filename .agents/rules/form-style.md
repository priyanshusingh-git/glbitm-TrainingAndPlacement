# Rule: Prestige Form Design System & Dialog Guidelines

## Context & Standard
All forms, dialog modals, sheet editors, and input workflows across all dashboards (Student, Admin, CDC Trainer, Recruiter) must strictly follow the **Prestige Institutional Form Design Pattern** pioneered in Student Coding Profiles and Certifications.

## 1. Modal & Dialog Shell Architecture
```tsx
<DialogContent className="sm:max-w-lg md:max-w-[560px] p-0 gap-0 border-border/80 shadow-xl overflow-hidden">
  {/* Header with Themed Icon Badge */}
  <DialogHeader className="p-6 pb-4 border-b border-border/50 bg-muted/20">
    <div className="flex items-center gap-3">
      <div className="flex h-10 w-10 items-center justify-center rounded-sm bg-brown-800/10 text-brown-800 dark:bg-amber-400/10 dark:text-amber-400 border border-brown-800/20 dark:border-amber-400/20 shrink-0">
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <DialogTitle className="text-xl font-bold font-display text-foreground">
          {title}
        </DialogTitle>
        <DialogDescription className="text-xs text-muted-foreground mt-0.5">
          {description}
        </DialogDescription>
      </div>
    </div>
  </DialogHeader>

  {/* Form Body */}
  <form onSubmit={handleSubmit} className="p-6 space-y-5">
    {/* Form Fields */}
    
    {/* Sticky/Fixed Footer */}
    <DialogFooter className="pt-4 border-t border-border/50 flex items-center justify-end gap-2">
      <Button
        type="button"
        variant="outline"
        onClick={onClose}
        disabled={isSubmitting}
        className="cursor-pointer"
      >
        Cancel
      </Button>
      <Button
        type="submit"
        disabled={isSubmitting || !isValid}
        className="min-w-[140px] font-semibold cursor-pointer"
      >
        {isSubmitting ? (
          <span className="flex items-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin" /> Saving...
          </span>
        ) : (
          submitLabel || "Save Changes"
        )}
      </Button>
    </DialogFooter>
  </form>
</DialogContent>
```

## 2. Field Labels & Typography Rules
- **Label Text**: High-contrast, bold, uppercase tracking:
  `className="text-xs font-bold uppercase tracking-wider text-foreground"`
- **Required Fields**: Include `<span className="text-destructive">*</span>`
- **Optional Fields**: Include `<span className="text-[11px] font-normal text-muted-foreground">Optional</span>`

## 3. Input & Select Controls
- **Inputs**: `className="h-10 rounded-sm bg-card border-border/80 text-sm"`
- **Technical Handles/IDs/URLs/Emails**: Add `font-mono text-sm` (or `text-xs font-mono`).
- **Meaningful Placeholders**: Always provide clean examples (e.g. `placeholder="e.g. tour_de_code"`).

## 4. Visual Category Tiles (for platforms, types, modes)
When choosing among 3–6 core options:
```tsx
<div className="grid grid-cols-3 gap-2">
  {options.map((opt) => (
    <button
      key={opt.id}
      type="button"
      onClick={() => setSelected(opt.id)}
      className={cn(
        "flex flex-col items-center justify-center gap-1.5 rounded-sm border p-3 text-xs font-semibold transition-all cursor-pointer",
        selected === opt.id
          ? "border-brown-800 bg-brown-800/10 text-brown-900 shadow-xs ring-1 ring-brown-800 dark:text-amber-400 dark:ring-amber-500"
          : "border-border/70 bg-card text-muted-foreground hover:bg-muted/40 hover:text-foreground"
      )}
    >
      <PlatformIcon platform={opt.id} className="h-5 w-5 shrink-0" />
      <span className="truncate">{opt.name}</span>
    </button>
  ))}
</div>
```

## 5. Preset Suggestion Pills & Chips
When common presets or popular issuers/tags exist:
```tsx
<div className="flex flex-wrap items-center gap-1.5 pt-1">
  <span className="text-[11px] font-semibold text-muted-foreground mr-1 uppercase tracking-wider">
    Popular:
  </span>
  {presets.map((preset) => (
    <button
      key={preset}
      type="button"
      onClick={() => setValue(preset)}
      className="inline-flex items-center gap-1 rounded-sm border border-border/70 bg-muted/40 px-2 py-0.5 text-xs font-medium text-muted-foreground hover:border-amber-500/50 hover:bg-amber-500/10 hover:text-brown-800 transition-all cursor-pointer"
    >
      {preset}
    </button>
  ))}
</div>
```

## 6. Embedded Sub-Cards
For sub-forms, tag lists, or grouped metadata:
`className="space-y-2 rounded-md border border-border/60 bg-muted/20 p-4"`
