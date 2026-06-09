export default function Home() {
  return (
    <main className="flex min-h-[100dvh] flex-col items-center justify-center px-6 text-center">
      <span className="font-display text-2xl font-extrabold tracking-tight text-ink">
        danfo<span className="text-danfo">.</span>
        <span className="ml-2 align-middle text-sm font-semibold text-ink-faint">live</span>
      </span>
      <p className="mt-3 max-w-xs text-sm text-ink-soft">
        Live ride links open here. Open one a rider shared with you to follow their danfo in real
        time.
      </p>
    </main>
  )
}
