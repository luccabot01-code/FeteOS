"use server"

import { createClient } from "@supabase/supabase-js"
import { randomBytes } from "crypto"

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export async function createHostToken(
  email: string
): Promise<{ success: boolean; token?: string; error?: string }> {
  const token = randomBytes(24).toString("hex")

  const { error } = await supabase
    .from("host_tokens")
    .insert({ email, token })

  if (error) {
    return { success: false, error: error.message }
  }

  return { success: true, token }
}

export async function markTokenAsSent(
  hostId: string
): Promise<{ success: boolean; error?: string }> {
  const { error } = await supabase
    .from("host_tokens")
    .update({ sent_via_etsy: true })
    .eq("id", hostId)

  if (error) {
    return { success: false, error: error.message }
  }

  return { success: true }
}

export async function getHostTokens(): Promise<
  {
    id: string
    email: string
    token: string
    token_used: boolean
    sent_via_etsy: boolean
    created_at: string
  }[]
> {
  const { data, error } = await supabase
    .from("host_tokens")
    .select("*")
    .order("created_at", { ascending: false })

  if (error) {
    console.error("Failed to fetch host tokens:", error.message)
    return []
  }

  return data ?? []
}

export async function deleteHostToken(
  hostId: string
): Promise<{ success: boolean; error?: string }> {
  const { error } = await supabase
    .from("host_tokens")
    .delete()
    .eq("id", hostId)

  if (error) {
    return { success: false, error: error.message }
  }

  return { success: true }
}
