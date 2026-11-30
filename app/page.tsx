import { ChatPanel } from "@/components/chat/chat-panel"

export default function HomePage() {
  return (
    <main className="relative flex min-h-screen flex-col overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top_left,_rgba(37,99,235,0.18),_transparent_42%),radial-gradient(circle_at_80%_20%,_rgba(14,165,233,0.16),_transparent_36%),linear-gradient(180deg,#f8fafc_0%,#eef4ff_48%,#f8fafc_100%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 opacity-[0.35] [background-image:linear-gradient(rgba(15,23,42,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(15,23,42,0.04)_1px,transparent_1px)] [background-size:28px_28px]"
      />
      <div className="mx-auto flex min-h-screen w-full max-w-7xl flex-1 flex-col px-0 py-0 sm:px-4 sm:py-6 lg:px-6">
        <div className="flex min-h-[100svh] flex-1 flex-col overflow-hidden border-neutral-alpha-16 bg-white/55 shadow-sm backdrop-blur-xl sm:min-h-[calc(100svh-3rem)] sm:rounded-3xl sm:border">
          <ChatPanel />
        </div>
      </div>
    </main>
  )
}
