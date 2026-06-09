import type { Metadata } from "next"
import { LiveView } from "./LiveView"

const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080"

type TripInfo = { live: boolean; plate: string; code: string; startedAt: string }

async function fetchInfo(token: string): Promise<TripInfo | null> {
  try {
    const response = await fetch(`${apiBase}/api/v1/live/trips/${token}/info`, { cache: "no-store" })
    if (!response.ok) return null
    return (await response.json()) as TripInfo
  } catch {
    return null
  }
}

// dynamic OG: the social preview shows the actual danfo being tracked
export async function generateMetadata({
  params,
}: {
  params: Promise<{ token: string }>
}): Promise<Metadata> {
  const { token } = await params
  const info = await fetchInfo(token)

  if (!info) {
    return {
      title: "danfo · live",
      description: "This live ride link isn’t active.",
    }
  }

  const title = `${info.plate} · live on danfo`
  const description = "Follow this danfo ride across Lagos, live."
  return {
    title,
    description,
    openGraph: { title, description, siteName: "danfo", type: "website" },
    twitter: { card: "summary", title, description },
  }
}

export default async function LiveTripPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  return <LiveView token={token} />
}
