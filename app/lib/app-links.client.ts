import { appLink, appLinkTarget, isDropLink } from "#shared/app-link"

const FIND_MS = 1000
const OPEN_MS = 3000

declare global {
  interface Window {
    launchQueue?: { setConsumer: (consumer: (params: { targetURL?: string }) => void) => void }
  }
}

type AppMessage = { type: "find" } | { type: "here" } | { type: "opened"; href: string }

function appChannel(receive: (message: AppMessage) => void) {
  const channel = new BroadcastChannel("drop-app")
  channel.addEventListener("message", (event: MessageEvent<AppMessage>) => receive(event.data))
  return {
    // oxlint-disable-next-line unicorn/require-post-message-target-origin -- a channel only reaches its own origin
    send: (message: AppMessage) => channel.postMessage(message),
    close: () => channel.close(),
  }
}

export function useAppLaunches() {
  const launched = useAppTabs().start()
  const channel = appChannel((message) => {
    if (message.type === "find") channel.send({ type: "here" })
  })
  let first = true
  window.launchQueue?.setConsumer(({ targetURL }) => {
    if (first) launched()
    first = false
    const link = targetURL ? new URL(targetURL).searchParams.get("link") : null
    const target = appLinkTarget(link, location.host)
    if (target) channel.send({ type: "opened", href: target.href })
  })
}

export function useAppLinkOffer(href: string) {
  const [load] = performance.getEntriesByType("navigation")
  const fromOutside =
    !window.opener && window.top === window && load instanceof PerformanceNavigationTiming && load.type === "navigate"
  if (location.href !== href || !fromOutside || !isDropLink(location.pathname)) return
  if (!opensAppLinks() || !useOpenLinksInApp().value) return
  const nuxtApp = useNuxtApp()
  const toast = useToast()
  const router = useRouter()
  let cancelled = false
  const current = () => !cancelled && location.href === href
  const openInApp = () => {
    if (current()) location.assign(appLink(href))
  }
  let found = false
  let timer: ReturnType<typeof setTimeout>
  function cancel() {
    cancelled = true
    clearTimeout(timer)
    window.removeEventListener("focus", offer)
    toast.remove("app-link")
    channel.close()
    stop()
  }
  function offer() {
    if (!current()) return
    toast.add({
      id: "app-link",
      title: "Drop is open as an app",
      duration: 0,
      actions: [{ label: "Open it there", onClick: openInApp }],
    })
  }
  const channel = appChannel((message) => {
    if (!current()) return cancel()
    if (message.type === "here" && !found) {
      found = true
      clearTimeout(timer)
      openInApp()
      timer = setTimeout(() => {
        if (document.hasFocus()) offer()
        else window.addEventListener("focus", offer, { once: true })
      }, OPEN_MS)
    }
    if (message.type === "opened" && message.href === href) {
      cancel()
      window.close()
      setTimeout(() => nuxtApp.runWithContext(() => useNotify().done("Opened in the Drop app")), 500)
    }
  })
  const stop = router.afterEach(() => {
    if (!current()) cancel()
  })
  channel.send({ type: "find" })
  timer = setTimeout(() => found || cancel(), FIND_MS)
}
