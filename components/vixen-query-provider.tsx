"use client"

import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { useRef } from "react"
import { Toaster } from "sonner"

export function FeteQueryProvider({ children }: { children: React.ReactNode }) {
  const clientRef = useRef<QueryClient | null>(null)
  if (!clientRef.current) {
    clientRef.current = new QueryClient({
      defaultOptions: {
        queries: {
          staleTime: 1000 * 30, // 30s — real-time handles freshness
          retry: 2,
        },
      },
    })
  }

  return (
    <QueryClientProvider client={clientRef.current}>
      {children}
      <Toaster
        position="bottom-right"
        toastOptions={{
          classNames: {
            toast:
              "bg-card border border-border text-foreground shadow-xl rounded-xl text-xs font-medium",
            description: "text-muted-foreground text-[11px]",
          },
        }}
      />
    </QueryClientProvider>
  )
}
