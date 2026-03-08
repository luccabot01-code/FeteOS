import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"

export default async function HostDashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user?.email) {
    redirect("/login")
  }

  const { data: organizer } = await supabase
    .from("organizers")
    .select("company_name")
    .eq("email", user.email)
    .single()

  if (organizer?.company_name) {
    const slug = organizer.company_name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
    redirect(`/dashboard/${slug}`)
  }

  redirect("/login")
}
