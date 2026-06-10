"use client"

import { useEffect, useState } from "react"
import dynamic from "next/dynamic"
import { useQuery } from "@tanstack/react-query"

const RideMap = dynamic(() => import("./RideMap").then((module) => module.RideMap), { ssr: false })

const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080"
const appBase = process.env.NEXT_PUBLIC_APP_BASE_URL ?? "https://app.danfo.ng"

type TripInfo = {
  live: boolean
  plate: string
  code: string
  startedAt: string
  rider: string
  riderAvatar: string
}
type Position = { lat: number; lng: number }

function useElapsed(startedAt: string | undefined) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])
  if (!startedAt) return null
  const seconds = Math.max(0, Math.floor((now - new Date(startedAt).getTime()) / 1000))
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)
  if (hours > 0) return `${hours}h ${minutes % 60}m`
  return `${minutes}m ${seconds % 60}s`
}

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
  const elapsed = useElapsed(info.data?.startedAt)

  return (
    <main className="relative h-[100dvh] w-full overflow-hidden">
      <div className="absolute inset-0 z-0">
        {position && !notFound ? <RideMap lat={position.lat} lng={position.lng} /> : <div className="h-full w-full bg-paper" />}
      </div>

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

      {info.data && !notFound && !ended && (
        <footer className="pointer-events-none absolute inset-x-0 bottom-0 z-10 p-4">
          <div className="pointer-events-auto mx-auto max-w-md rounded-[var(--radius)] border border-line bg-surface/90 px-4 py-3.5 shadow-lg backdrop-blur-md">
            <div className="flex items-center gap-3">
              <RiderAvatar name={info.data.rider} src={info.data.riderAvatar} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-ink">
                  {info.data.rider ? `${info.data.rider} is on the move` : "Someone’s on the move"}
                </p>
                <p className="truncate text-xs text-ink-faint">
                  riding danfo {info.data.code} ·{" "}
                  <a
                    href={`${appBase}/v/${info.data.code}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-ink-soft underline decoration-line underline-offset-2 transition-colors hover:text-danfo-deep"
                  >
                    {info.data.plate}
                  </a>
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="font-display text-base font-extrabold tabular-nums tracking-tight text-ink">
                  {elapsed ?? "—"}
                </p>
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-ink-faint">elapsed</p>
              </div>
            </div>
          </div>
        </footer>
      )}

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

function RiderAvatar({ name, src }: { name: string; src: string }) {
  const [failed, setFailed] = useState(false)
  const initial = (name || "?").trim().charAt(0).toUpperCase()
  if (src && !failed) {
    // eslint-disable-next-line @next/next/no-img-element
    return (
      <img
        src={src}
        alt={name || "rider"}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="h-10 w-10 shrink-0 rounded-full border border-line object-cover"
      />
    )
  }
  return (
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line bg-danfo/15 font-display text-sm font-extrabold text-danfo-deep">
      {initial}
    </div>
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
