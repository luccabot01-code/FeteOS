"use client"

import { useTransition, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Building2, Zap, Eye, EyeOff, Loader2, CheckCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { signUp } from "@/app/actions/auth"

const PERKS = [
  "Full access to all platform features",
  "Live RSVP & guest CRM included",
  "Live Kitchen Display System (KDS)",
]

export default function RegisterPage() {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [showPassword, setShowPassword] = useState(false)

  function validate(formData: FormData): string | null {
    const company = (formData.get("company_name") as string).trim()
    const email   = (formData.get("email")        as string).trim()
    const password = formData.get("password") as string

    if (!company) return "Company name is required."
    if (company.length < 2) return "Company name must be at least 2 characters."
    if (!email) return "Email is required."
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "Please enter a valid email address."
    if (!password) return "Password is required."
    if (password.length < 8) return "Password must be at least 8 characters."
    return null
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)
    const clientError = validate(formData)
    if (clientError) { setError(clientError); return }
    setError(null)

    startTransition(async () => {
      const result = await signUp(formData)
      if ("error" in result) {
        setError(result.error)
      } else if ("verify" in result) {
        router.push("/login?verify=1")
      } else if ("success" in result) {
        router.push(result.redirectTo)
      }
    })
  }

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-4 relative overflow-hidden">
      {/* Subtle grid background */}
      <div
        className="pointer-events-none fixed inset-0 -z-10 opacity-[0.03]"
        style={{
          backgroundImage:
            "linear-gradient(currentColor 1px, transparent 1px), linear-gradient(90deg, currentColor 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />

      {/* Glow */}
      <div className="pointer-events-none fixed -top-40 left-1/2 -translate-x-1/2 h-80 w-80 rounded-full bg-primary/10 blur-3xl -z-10" />

      {/* Logo link */}
      <Link href="/" className="flex items-center gap-2.5 mb-8 group">
        <div className="h-9 w-9 rounded-xl bg-primary flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
          <Building2 className="h-5 w-5 text-primary-foreground" />
        </div>
        <span className="font-bold text-lg tracking-tight">FeteOS</span>
      </Link>

      <Card className="w-full max-w-sm shadow-xl border-border/80">
        <CardHeader className="pb-4">
          <CardTitle className="text-xl font-bold">Create your account</CardTitle>
          <CardDescription>Set up your agency workspace in 2 minutes</CardDescription>
        </CardHeader>

        <CardContent>
          {/* Perks */}
          <ul className="mb-5 space-y-1.5">
            {PERKS.map((perk) => (
              <li key={perk} className="flex items-center gap-2 text-xs text-muted-foreground">
                <CheckCircle className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                {perk}
              </li>
            ))}
          </ul>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="company_name">Company / Agency name</Label>
              <Input
                id="company_name"
                name="company_name"
                type="text"
                placeholder="Bella Events Agency"
                required
                autoComplete="organization"
                disabled={isPending}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="email">Work email</Label>
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="you@company.com"
                required
                autoComplete="email"
                disabled={isPending}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Min. 8 characters"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  disabled={isPending}
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="rounded-md bg-destructive/10 border border-destructive/20 px-3 py-2.5">
                <p className="text-xs text-destructive font-medium">{error}</p>
              </div>
            )}

            <Button type="submit" className="w-full gap-2" disabled={isPending}>
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Creating account…
                </>
              ) : (
                <>
                    <Zap className="h-4 w-4" />
                    Create Account
                </>
              )}
            </Button>
          </form>

          <p className="mt-5 text-center text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link href="/login" className="font-medium text-foreground hover:underline underline-offset-4">
              Sign in
            </Link>
          </p>
        </CardContent>
      </Card>

      <p className="mt-6 text-xs text-muted-foreground text-center max-w-xs">
        By creating an account, you agree to our{" "}
        <Link href="#" className="underline underline-offset-2 hover:text-foreground">Terms</Link>
        {" "}and{" "}
        <Link href="#" className="underline underline-offset-2 hover:text-foreground">Privacy Policy</Link>.
      </p>
    </div>
  )
}
