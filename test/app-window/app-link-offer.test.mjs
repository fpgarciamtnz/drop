import assert from "node:assert/strict"
import { afterEach, beforeEach, test, vi } from "vite-plus/test"
import { useAppLinkOffer } from "../../app/lib/app-links.client.ts"

// The browser tab a link from another program lands in, with the app's answers and Chrome's launches left to the test.
const LINK = "https://drop.example/d/abc123/doc"
let page
class Navigation {
  type = "navigate"
}
class Channel {
  addEventListener(_type, listener) {
    page.receive = (data) => page.closed || listener({ data })
  }
  postMessage() {}
  close() {
    page.closed = true
  }
}

function land() {
  const window = Object.assign(new EventTarget(), { opener: null, close: vi.fn() })
  window.top = window
  page = { window, launches: [], toasts: [], closed: false }
  const globals = {
    window,
    document: { hasFocus: () => true },
    location: { href: LINK, pathname: new URL(LINK).pathname, assign: (href) => page.launches.push(href) },
    PerformanceNavigationTiming: Navigation,
    performance: { getEntriesByType: () => [new Navigation()] },
    opensAppLinks: () => true,
    useOpenLinksInApp: () => ({ value: true }),
    BroadcastChannel: Channel,
    useNuxtApp: () => ({ runWithContext: (run) => run() }),
    useRouter: () => ({ afterEach: (visit) => ((page.visit = visit), () => (page.visit = () => {})) }),
    useToast: () => ({
      add: (toast) => page.toasts.push(toast),
      remove: (id) => (page.toasts = page.toasts.filter((toast) => toast.id !== id)),
    }),
    useNotify: () => ({ done: () => {} }),
  }
  for (const [name, value] of Object.entries(globals)) vi.stubGlobal(name, value)
  useAppLinkOffer(LINK)
}
function go(path) {
  location.href = new URL(path, LINK).href
  page.visit()
}

beforeEach(() => {
  vi.useFakeTimers()
  land()
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

test("a held link is offered, and its tab closes once the app has it", () => {
  page.receive({ type: "here" })
  assert.deepEqual(page.launches, [`web+drop:${LINK}`])
  vi.advanceTimersByTime(3000)
  assert.equal(page.toasts.length, 1)
  page.receive({ type: "opened", href: LINK })
  assert.equal(page.window.close.mock.calls.length, 1)
  assert.equal(page.toasts.length, 0)
})

test("going to another drop withdraws the offer, and the tab stays open", () => {
  page.receive({ type: "here" })
  vi.advanceTimersByTime(3000)
  go("/d/other9/doc")
  assert.equal(page.toasts.length, 0)
  page.receive({ type: "opened", href: LINK })
  assert.equal(page.window.close.mock.calls.length, 0)
})

test("leaving before the app answers, or before the offer shows, cancels both", () => {
  go("/drops")
  page.receive({ type: "here" })
  assert.deepEqual(page.launches, [])
  land()
  page.receive({ type: "here" })
  go("/drops")
  vi.advanceTimersByTime(3000)
  assert.equal(page.toasts.length, 0)
})
