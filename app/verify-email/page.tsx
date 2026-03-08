"use client"

import Link from "next/link"
import { Building2, MailCheck, ArrowLeft } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

export default function VerifyEmailPage() {
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-4 relative overflow-hidden">
      {/* Grid */}
      <div
        className="pointer-events-none fixed inset-0 -z-10 opacity-[0.03]"
        style={{
          backgroundImage:
            "linear-gradient(currentColor 1px, transparent 1px), linear-gradient(90deg, currentColor 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />
      <div className="pointer-events-none fixed -top-40 left-1/2 -translate-x-1/2 h-80 w-80 rounded-full bg-primary/10 blur-3xl -z-10" />

      <Link href="/" className="flex items-center gap-2.5 mb-8 group">
        <div className="h-9 w-9 rounded-xl bg-primary flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
          <Building2 className="h-5 w-5 text-primary-foreground" />
        </div>
        <span className="font-bold text-lg tracking-tight">FeteOS</span>
      </Link>

      <Card className="w-full max-w-sm shadow-xl border-border/80 text-center">
        <CardHeader className="pb-4">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/10">
            <MailCheck className="h-7 w-7 text-emerald-500" />
          </div>
          <CardTitle className="text-xl font-bold">Check your inbox</CardTitle>
          <CardDescription className="text-sm leading-relaxed">
            We sent a confirmation link to your email address. Click it to activate your account and get started.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="rounded-md bg-muted/60 border border-border/60 px-4 py-3 text-xs text-muted-foreground leading-relaxed">
            Didn&apos;t receive it? Check your spam folder. The link expires in <strong>24 hours</strong>.
          </div>

          <Button asChild variant="outline" className="w-full gap-2">
            <Link href="/login">
              <ArrowLeft className="h-4 w-4" />
              Back to Sign In
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
