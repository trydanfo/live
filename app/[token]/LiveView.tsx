"use client"

import { useEffect, useState } from "react"
import dynamic from "next/dynamic"
import { useQuery } from "@tanstack/react-query"

const RideMap = dynamic(() => import("./RideMap").then((module) => module.RideMap), { ssr: false })

const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080"

type TripInfo = { live: boolean; plate: string; code: string; startedAt: string }
type Position = { lat: number; lng: number }

export function LiveView({ token }: { token: string }) {
  const [position, setPosition] = useState<Position | null>(null)
  const [ended, setEnded] = useState(false)

  const info = useQuery({
    queryKey: ["live-info", token],
    queryFn: async () => {
      const response = await fetch(`${apiBase}/api/v1/live/trips/${token}/info`)
      if (!response.ok) throw new Error("not active")
      return (await response.json()) as TripInfo
    },
  })

  useEffect(() => {
    if (!info.isSuccess) return
    const source = new EventSource(`${apiBase}/api/v1/live/trips/${token}`)
    source.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data) as Position
        if (typeof data.lat === "number" && typeof data.lng === "number") {
          setPosition({ lat: data.lat, lng: data.lng })
        }
      } catch {
        // ignore malformed frames
      }
    }
    source.addEventListener("ended", () => {
      setEnded(true)
      source.close()
    })
    return () => source.close()
  }, [info.isSuccess, token])

  const notFound = info.isError

  return (
    <main className="relative h-[100dvh] w-full overflow-hidden">
      {position && !notFound ? <RideMap lat={position.lat} lng={position.lng} /> : <div className="h-full w-full bg-paper" />}

      <header className="pointer-events-none absolute inset-x-0 top-0 z-10 p-4">
        <div className="pointer-events-auto mx-auto flex max-w-md items-center justify-between rounded-[var(--radius)] border border-line bg-surface/90 px-4 py-3 shadow-sm backdrop-blur-md">
          <div>
            <div className="font-display text-base font-extrabold tracking-tight text-ink">
              danfo<span className="text-danfo">.</span>
            </div>
            {info.data && <div className="text-xs text-ink-faint">{info.data.plate}</div>}
          </div>
          {!notFound && !ended && (
            <span className="inline-flex items-center gap-1.5 rounded-sm border border-danfo/40 bg-danfo/10 px-2 py-0.5 text-[11px] font-bold uppercase tracking-[0.18em] text-danfo-deep">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-danfo opacity-70" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-danfo-deep" />
              </span>
              live
            </span>
          )}
        </div>
      </header>

      {notFound && <CenterCard title="Link not active" body="This live ride link isn’t active anymore." />}
      {!notFound && ended && (
        <CenterCard title="Ride ended" body="This danfo ride has ended. Thanks for following along." />
      )}
      {!notFound && !ended && !position && (
        <CenterCard title="Connecting…" body="Waiting for the bus to send its location." muted />
      )}
    </main>
  )
}

function CenterCard({ title, body, muted }: { title: string; body: string; muted?: boolean }) {
  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-paper/70 px-6 backdrop-blur-sm">
      <div className="max-w-xs rounded-[var(--radius)] border border-line bg-surface px-6 py-7 text-center shadow-sm">
        <p
          className={
            muted
              ? "font-display text-lg font-bold text-ink-soft"
              : "font-display text-xl font-extrabold tracking-tight text-ink"
          }
        >
          {title}
        </p>
        <p className="mt-1.5 text-sm text-ink-soft">{body}</p>
      </div>
    </div>
  )
}
