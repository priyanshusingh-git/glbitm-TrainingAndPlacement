"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2, MoveRight } from "lucide-react";
import { useAuth } from "@/contexts/auth-context";
import { api } from "@/lib/api";
import { getAuthErrorMessage } from "@/lib/auth-ui-messages";
import { validateStrongPassword } from "@/lib/validators";
import { AuthBrandPanel } from "@/components/layout/auth-brand-panel";
import { MobileAuthHeader } from "@/components/layout/mobile-auth-header";
import { changePasswordBrandContent } from "@/data/auth";
import { Heading } from "@/components/ui/heading";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { PasswordInput, type PasswordBreachStatus } from "@/components/ui/password-input";
import { cn } from "@/lib/utils";

function Feedback({ message, success = false }: { message: string; success?: boolean }) {
  return (
    <div
      className={cn(
        "flex items-start gap-3 rounded-md border p-4 text-[14px] leading-snug animate-fade-in shadow-sm",
        success
          ? "border-success/30 bg-success/10 text-success"
          : "border-destructive/30 bg-destructive/10 text-destructive"
      )}
    >
      {success ? (
        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
      ) : (
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
      )}
      <div className="flex-1 font-medium">{message}</div>
    </div>
  );
}

function FieldError({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <p className="mt-1 text-[12px] font-medium text-destructive animate-in fade-in slide-in-from-top-1 duration-200">
      {message}
    </p>
  );
}

export default function ChangePasswordPage() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [breachStatus, setBreachStatus] = useState<PasswordBreachStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { user, logout, updateUser } = useAuth();
  const router = useRouter();
  const confirmRef = useRef<HTMLInputElement>(null);
  const redirectTimerRef = useRef<number | null>(null);

  const requiresCurrentPassword = Boolean(user && !user.mustChangePassword);

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current !== null) {
        window.clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  // Field-level validation
  const [touched, setTouched] = useState({ current: false, new: false, confirm: false });
  const [fieldErrors, setFieldErrors] = useState<{ current?: string; new?: string; confirm?: string }>({});

  const isNewPasswordValid = validateStrongPassword(newPassword) === null;
  const isBreachCleared = breachStatus === "safe" || breachStatus === "unavailable";
  const canConfirmPassword = isNewPasswordValid && isBreachCleared;
  const isFormValid =
    (!requiresCurrentPassword || currentPassword.length > 0) &&
    canConfirmPassword &&
    confirmPassword.length > 0 &&
    newPassword === confirmPassword &&
    (!requiresCurrentPassword || newPassword !== currentPassword);

  const validateCurrentPw = (value: string) => {
    if (requiresCurrentPassword && !value) return "Current password is required.";
    return undefined;
  };

  const validateNewPw = (value: string) => {
    if (!value) return "New password is required.";
    const strongErr = validateStrongPassword(value);
    if (strongErr) return strongErr;
    if (requiresCurrentPassword && currentPassword && value === currentPassword) {
      return "New password cannot be the same as your current password.";
    }
    return undefined;
  };

  const validateConfirmPw = (pw: string, confirm: string) => {
    if (!confirm) return "Please confirm your password.";
    if (pw !== confirm) return "Passwords do not match.";
    return undefined;
  };

  const handleNewPwBlur = () => {
    if (newPassword.length > 0) {
      setTouched((p) => ({ ...p, new: true }));
      setFieldErrors((p) => ({ ...p, new: validateNewPw(newPassword) }));
    }
  };

  const handleConfirmBlur = () => {
    if (confirmPassword.length > 0) {
      setTouched((p) => ({ ...p, confirm: true }));
      setFieldErrors((p) => ({ ...p, confirm: validateConfirmPw(newPassword, confirmPassword) }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || success) return;

    const currentErr = validateCurrentPw(currentPassword);
    const newErr = validateNewPw(newPassword);
    const confirmErr = validateConfirmPw(newPassword, confirmPassword);
    setTouched({ current: true, new: true, confirm: true });
    setFieldErrors({ current: currentErr, new: newErr, confirm: confirmErr });
    if (currentErr || newErr) return;

    if (!isBreachCleared) {
      setFieldErrors((p) => ({
        ...p,
        new:
          breachStatus === "breached"
            ? "This password has appeared in a known data breach. Please choose a different one."
            : "Please wait for the password breach check to complete.",
      }));
      return;
    }

    if (confirmErr) return;

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      await api.post("/auth/change-password", {
        ...(requiresCurrentPassword ? { currentPassword } : {}),
        newPassword,
        confirmPassword,
      });
      updateUser({ mustChangePassword: false });
      setSuccess("Password changed successfully. Redirecting…");

      redirectTimerRef.current = window.setTimeout(() => {
        if (user?.role === "STUDENT") router.push("/student");
        else if (user?.role === "ADMIN") router.push("/admin");
        else if (user?.role === "TRAINER") router.push("/trainer");
        else if (user?.role === "RECRUITER") router.push("/recruiter");
        else router.push("/");
      }, 1200);
    } catch (err: any) {
      setError(getAuthErrorMessage(err, { flow: "change-password" }));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[100svh] overflow-x-hidden bg-brown-50 text-foreground lg:grid lg:h-screen lg:min-h-0 lg:grid-cols-[1fr_1fr] lg:overflow-hidden">
      <AuthBrandPanel {...changePasswordBrandContent} />

      <main className="relative flex min-h-[100svh] items-center justify-center p-6 md:p-12 lg:h-full lg:min-h-0">
        <div className="w-full max-w-[400px]">
          <MobileAuthHeader />

          {/* Header */}
          <div className="mb-6 animate-fade-up stagger-1 lg:mt-0">
            <Heading variant="display-section" className="mb-2">
              Change your <span className="text-amber-700 italic">password</span>
            </Heading>
            <p className="text-[15px] font-medium text-muted-foreground/80 leading-relaxed">
              {requiresCurrentPassword
                ? "Verify your current password and choose a new strong credential."
                : "Set a new strong password to continue into the platform."}
            </p>
          </div>

          {/* Feedback/Notifications */}
          <div className={cn("overflow-hidden transition-all duration-300", error || success ? "mb-6 opacity-100" : "h-0 mb-0 opacity-0")}>
            {error && <Feedback message={error} />}
            {success && <Feedback message={success} success />}
          </div>

          <form onSubmit={handleSubmit} className="space-y-5 animate-fade-up stagger-2" noValidate>
            {requiresCurrentPassword && (
              <div className="space-y-1.5">
                <Label htmlFor="current" className="auth-label text-[13px] font-semibold text-brown-800/80">
                  CURRENT PASSWORD
                </Label>
                <PasswordInput
                  id="current"
                  value={currentPassword}
                  autoComplete="current-password"
                  onChange={(e) => {
                    setCurrentPassword(e.target.value);
                    if (touched.current) setFieldErrors((p) => ({ ...p, current: validateCurrentPw(e.target.value) }));
                  }}
                  onBlur={() => {
                    setTouched((p) => ({ ...p, current: true }));
                    setFieldErrors((p) => ({ ...p, current: validateCurrentPw(currentPassword) }));
                  }}
                  className={cn("auth-input", touched.current && fieldErrors.current && "input-error")}
                  aria-invalid={touched.current && !!fieldErrors.current}
                />
                <FieldError message={touched.current ? fieldErrors.current : null} />
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="new" className="auth-label text-[13px] font-semibold text-brown-800/80">
                NEW PASSWORD
              </Label>
              <PasswordInput
                id="new"
                value={newPassword}
                autoComplete="new-password"
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  if (touched.new) setFieldErrors((p) => ({ ...p, new: validateNewPw(e.target.value) }));
                }}
                onBlur={handleNewPwBlur}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    if (canConfirmPassword) {
                      confirmRef.current?.focus();
                    }
                  }
                }}
                showStrength
                showBreachCheck
                onBreachStatusChange={setBreachStatus}
                className={cn("auth-input", touched.new && fieldErrors.new && "input-error")}
                aria-invalid={touched.new && !!fieldErrors.new}
              />
              <FieldError message={touched.new ? fieldErrors.new : null} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="confirm" className="auth-label text-[13px] font-semibold text-brown-800/80">
                CONFIRM PASSWORD
              </Label>
              <PasswordInput
                id="confirm"
                ref={confirmRef}
                value={confirmPassword}
                autoComplete="new-password"
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (touched.confirm) setFieldErrors((p) => ({ ...p, confirm: validateConfirmPw(newPassword, e.target.value) }));
                }}
                onBlur={handleConfirmBlur}
                disabled={!canConfirmPassword || loading || !!success}
                className={cn("auth-input", touched.confirm && fieldErrors.confirm && "input-error")}
                aria-invalid={touched.confirm && !!fieldErrors.confirm}
              />
              <FieldError message={touched.confirm ? fieldErrors.confirm : null} />
            </div>

            <div className="space-y-1.5 pt-3">
              <Button
                type="submit"
                size="lg"
                className={cn(
                  "group relative w-full h-[54px] rounded-md overflow-hidden font-bold transition-all duration-300 active:scale-[0.98]",
                  success
                    ? "bg-success text-success-foreground shadow-lg"
                    : isFormValid
                      ? "bg-brown-800 text-white hover:bg-brown-900 shadow-xl shadow-amber-900/10 hover:-translate-y-0.5 cursor-pointer"
                      : "bg-brown-50 text-brown-300 border border-brown-100 cursor-not-allowed shadow-none"
                )}
                disabled={loading || !!success || !isFormValid}
              >
                {success ? (
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5" />
                    <span>Updated</span>
                  </div>
                ) : loading ? (
                  <div className="flex items-center gap-2">
                    <Loader2 className="h-5 w-5 animate-spin" />
                    <span>Updating…</span>
                  </div>
                ) : (
                  <>
                    <span>{requiresCurrentPassword ? "Update Password" : "Complete Setup & Sign In"}</span>
                    <MoveRight className="h-4.5 w-4.5 transition-transform duration-300 group-hover:translate-x-1" />
                  </>
                )}
              </Button>

              <Button
                variant="ghost"
                type="button"
                className="w-full h-[48px] rounded-md border border-transparent text-brown-500 hover:bg-brown-100/40 hover:text-brown-900 transition-all font-bold active:scale-[0.98] cursor-pointer"
                onClick={logout}
              >
                Cancel and sign out
              </Button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
