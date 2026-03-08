"use server"

import { redirect } from "next/navigation"
import { revalidatePath } from "next/cache"
import { createClient } from "@/lib/supabase/server"
import { createAdminClient } from "@/lib/supabase/admin"

// Maps raw Supabase/Auth error messages → clean English UI messages
function mapAuthError(message: string): string {
  const m = message.toLowerCase()

  if (m.includes("user already registered") || m.includes("already been registered"))
    return "An account with this email already exists. Please sign in."
  if (m.includes("invalid login credentials") || m.includes("invalid credentials"))
    return "Incorrect email or password. Please try again."
  if (m.includes("email not confirmed"))
    return "Please verify your email address before signing in."
  if (m.includes("too many requests") || m.includes("rate limit"))
    return "Too many attempts. Please wait a moment and try again."
  if (m.includes("password should be at least"))
    return "Password must be at least 8 characters."
  if (m.includes("unable to validate email address"))
    return "Please enter a valid email address."
  if (m.includes("signup is disabled"))
    return "New registrations are currently disabled. Please contact support."
  if (m.includes("network") || m.includes("fetch"))
    return "Network error. Please check your connection and try again."

  return "Something went wrong. Please try again."
}

function toSlug(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
}

export async function signUp(
  formData: FormData
): Promise<{ error: string } | { success: true; redirectTo: string } | { verify: true }> {
  const supabase = await createClient()

  const email       = (formData.get("email")        as string | null)?.trim() ?? ""
  const password    = (formData.get("password")     as string | null) ?? ""
  const companyName = (formData.get("company_name") as string | null)?.trim() ?? ""

  if (!email || !password || !companyName) return { error: "All fields are required." }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Please enter a valid email address." }
  if (password.length < 8) return { error: "Password must be at least 8 characters." }
  if (companyName.length < 2) return { error: "Company name must be at least 2 characters." }

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { company_name: companyName } },
  })

  if (error) return { error: mapAuthError(error.message) }

  const slug = toSlug(companyName)

  // Session exists → email confirmation is off, user is logged in immediately
  if (data.session && data.user?.id) {
    const admin = createAdminClient()
    await admin.from("organizers").upsert(
      {
        email: data.user.email,
        company_name: companyName,
        slug,
        auth_user_id: data.user.id,
        subscription_plan: "free_trial",
      },
      { onConflict: "email", ignoreDuplicates: false }
    )
    return { success: true, redirectTo: `/dashboard/${slug}` }
  }

  // No session → email confirmation is on, user must verify
  return { verify: true }
}

export async function signIn(
  formData: FormData
): Promise<{ error: string } | { success: true; redirectTo: string }> {
  const supabase = await createClient()

  const email    = (formData.get("email")    as string | null)?.trim() ?? ""
  const password = (formData.get("password") as string | null) ?? ""

  if (!email || !password) return { error: "Email and password are required." }

  const { data, error } = await supabase.auth.signInWithPassword({ email, password })

  if (error) return { error: mapAuthError(error.message) }

  // Look up the organizer's slug
  const admin = createAdminClient()
  const { data: organizer } = await admin
    .from("organizers")
    .select("slug, company_name, auth_user_id")
    .eq("email", email.toLowerCase())
    .single()

  // If auth_user_id not yet stored, backfill it
  if (organizer && !organizer.auth_user_id && data.user?.id) {
    const slug = organizer.slug ?? toSlug(organizer.company_name)
    await admin
      .from("organizers")
      .update({ auth_user_id: data.user.id, slug })
      .eq("email", email.toLowerCase())
  }

  const slug =
    organizer?.slug ??
    (organizer?.company_name ? toSlug(organizer.company_name) : null)

  return { success: true, redirectTo: slug ? `/dashboard/${slug}` : "/dashboard" }
}

export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  revalidatePath("/", "layout")
  redirect("/login")
}
