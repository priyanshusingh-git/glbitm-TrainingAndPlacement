"use client"

import * as React from"react"
import { Eye, EyeOff, Check, X, ShieldAlert, ShieldCheck, Loader2, AlertCircle } from"lucide-react"
import { Input } from"@/components/ui/input"
import { api } from"@/lib/api"
import { getAuthErrorMessage } from"@/lib/auth-ui-messages"
import { cn } from"@/lib/utils"
import { checkPasswordStrength, validateStrongPassword } from"@/lib/validators"

export type PasswordBreachStatus = "idle" | "checking" | "safe" | "breached" | "unavailable"

export interface PasswordInputProps
 extends React.InputHTMLAttributes<HTMLInputElement> {
 showStrength?: boolean
 showBreachCheck?: boolean
 onBreachStatusChange?: (status: PasswordBreachStatus) => void
}

export const PasswordInput = React.forwardRef<HTMLInputElement, PasswordInputProps>(
 ({ className, showStrength = false, showBreachCheck = false, onBreachStatusChange, onChange, value, ...props }, ref) => {
 const [showPassword, setShowPassword] = React.useState(false)
 const [strength, setStrength] = React.useState(0)
 const [requirements, setRequirements] = React.useState({
 length: false,
 uppercase: false,
 lowercase: false,
 number: false,
 special: false,
 })
 const [breachStatus, setBreachStatus] = React.useState<PasswordBreachStatus>("idle")
 const [breachMessage, setBreachMessage] = React.useState("")
 const onBreachStatusChangeRef = React.useRef(onBreachStatusChange)

 React.useEffect(() => {
 onBreachStatusChangeRef.current = onBreachStatusChange
 }, [onBreachStatusChange])

 const updateBreachState = React.useCallback((status: PasswordBreachStatus, message = "") => {
 setBreachStatus(status)
 setBreachMessage(message)
 onBreachStatusChangeRef.current?.(status)
 }, [])

 const calculateStrength = (value: string) => {
 const { score, requirements: newRequirements } = checkPasswordStrength(value)
 setRequirements(newRequirements)
 setStrength(score)
 }

 React.useEffect(() => {
 const rawValue = typeof value === "string" ? value : ""

 if (!showBreachCheck) {
 updateBreachState("idle", "")
 return
 }

 if (validateStrongPassword(rawValue) !== null) {
 updateBreachState("idle", "")
 return
 }

 let active = true
 updateBreachState("checking", "Checking breached-password database...")

 const timer = window.setTimeout(async () => {
 try {
 const response = await api.post("/auth/password-check", { password: rawValue }, { skipRedirect: true })
 if (!active) return

 updateBreachState(response.breached ? "breached" : "safe", response.message)
 } catch (error: any) {
 if (!active) return

 const message = getAuthErrorMessage(error, { flow: "change-password" })
 updateBreachState("unavailable", message)
 }
 }, 700)

 return () => {
 active = false
 window.clearTimeout(timer)
 }
 }, [showBreachCheck, value, updateBreachState])

 const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
 if (showStrength) {
 calculateStrength(e.target.value)
 }
 if (onChange) {
 onChange(e)
 }
 }

 const getStrengthColor = (score: number) => {
 if (score <= 20) return"bg-destructive"
 if (score <= 40) return"bg-warning"
 if (score <= 60) return"bg-amber-500"
 if (score <= 80) return"bg-brown-600"
 return"bg-success"
 }

 const getStrengthLabel = (score: number) => {
 if (score <= 20) return"Very Weak"
 if (score <= 40) return"Weak"
 if (score <= 60) return"Fair"
 if (score <= 80) return"Good"
 return"Strong"
 }

 return (
 <div className="space-y-2">
 <div className="relative">
 <Input
 type={showPassword ?"text" :"password"}
 className={cn("pr-12", className)}
 ref={ref}
 value={value}
 onChange={handleChange}
 {...props}
 />
	 <button
	 type="button"
	 disabled={props.disabled}
	 className="absolute right-0 top-0 flex h-full w-11 items-center justify-center rounded-r-lg border-0 bg-transparent text-brown-500 shadow-none transition-colors hover:bg-transparent hover:text-brown-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600 focus-visible:ring-inset disabled:pointer-events-none disabled:opacity-50"
	 onClick={() => setShowPassword(!showPassword)}
	 aria-label={showPassword ? "Hide password" : "Show password"}
	 aria-pressed={showPassword}
 >
 {showPassword ? (
 <EyeOff className="h-4 w-4" />
 ) : (
 <Eye className="h-4 w-4" />
 )}
	 </button>
 </div>

 {showStrength && (
 <div className="space-y-2 animate-in fade-in slide-in-from-top-1">
 <div className="flex justify-between items-center mb-1">
 <span className="text-xs font-medium text-muted-foreground">
 Password Strength
 </span>
 <span className={cn("text-xs font-semibold",
 strength <= 20 ?"text-destructive" :
 strength <= 40 ?"text-warning" :
 strength <= 60 ?"text-amber-700" :
 strength <= 80 ?"text-brown-600" :"text-success"
 )}>
 {getStrengthLabel(strength)}
 </span>
 </div>

 <progress
 className={cn("password-strength-progress h-1.5 w-full overflow-hidden rounded-full bg-muted", getStrengthColor(strength))}
 max={100}
 value={strength}
 />

 <div className="grid grid-cols-2 gap-1.5 mt-2">
 <RequirementItem label="Min 8 chars" met={requirements.length} />
 <RequirementItem label="Uppercase" met={requirements.uppercase} />
 <RequirementItem label="Lowercase" met={requirements.lowercase} />
 <RequirementItem label="Number" met={requirements.number} />
 <RequirementItem label="Symbol" met={requirements.special} />
 </div>

 {showBreachCheck && breachStatus !== "idle" && (
 <div
 className={cn(
 "mt-2 flex items-start gap-2 rounded-md border px-3 py-2 text-xs",
 breachStatus === "checking" && "border-brown-200 bg-brown-50 text-brown-700",
 breachStatus === "safe" && "border-emerald-200 bg-emerald-50 text-emerald-700",
 breachStatus === "breached" && "border-red-200 bg-red-50 text-red-700",
 breachStatus === "unavailable" && "border-amber-200 bg-amber-50 text-amber-700"
 )}
 >
 {breachStatus === "checking" && <Loader2 className="mt-0.5 h-3.5 w-3.5 shrink-0 animate-spin" />}
 {breachStatus === "safe" && <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />}
 {breachStatus === "breached" && <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />}
 {breachStatus === "unavailable" && <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />}
 <span>{breachMessage}</span>
 </div>
 )}
 </div>
 )}
 </div>
 )
 }
)
PasswordInput.displayName ="PasswordInput"

const RequirementItem = ({ label, met }: { label: string; met: boolean }) => (
 <div className="flex items-center gap-1.5">
 {met ? (
 <Check className="h-3 w-3 text-success shrink-0" />
 ) : (
 <X className="h-3 w-3 text-muted-foreground/40 shrink-0" />
 )}
 <span className={cn("text-[10px]", met ?"text-success font-medium" :"text-muted-foreground")}>
 {label}
 </span>
 </div>
)
