# GL Bajaj T&P / CDC Portal Guidelines

See `AI_CONTEXT.md` for complete architecture and non-negotiable rules.
See `.agents/rules/form-style.md` for form design system rules.

## Core Rules:
1. **Never hardcode colors**: Use `bg-brown-800`, `text-amber-500`, `var(--primary)`, etc.
2. **All static content lives in `/src/data/`**.
3. **Form Design Rule**: All forms and dialogs must use the Prestige Form Pattern (icon badge header `p-6 pb-4 bg-muted/20`, uppercase bold tracking-wider labels, quick category tiles & preset suggestion chips, sub-cards for nested groups, and fixed footer with Loader2 spinner).
