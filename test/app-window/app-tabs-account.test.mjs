import assert from "node:assert/strict"
import { afterEach, beforeEach, test, vi } from "vite-plus/test"
import { computed, nextTick, ref, shallowRef, watch } from "vue"
import { keys } from "../../app/utils/keys.ts"
import * as appTabs from "../../app/utils/app-tabs.ts"

// useAppTabs as one page load of the app's window: sessionStorage outlives it, and useMe answers when the test says.
const KEY = "drop-app-tabs"
const saved = new Map()
let me
let status
let title
let visited
let appBar
for (const [name, value] of Object.entries({
  ...appTabs,
  computed,
  shallowRef,
  watch,
  keys,
  APP_TABS_WINDOW: "",
  createGlobalState: (create) => create,
  useMediaQuery: () => ref(true),
  useAppBar: () => (appBar = { shown: shallowRef(false), keys: shallowRef([]), onPress: () => {} }),
  useMe: () => ({ data: me, status }),
  useTitle: () => title,
  useRouter: () => ({
    currentRoute: ref({ fullPath: location.pathname }),
    afterEach: (visit) => (visited = visit),
    resolve: () => ({ matched: [{}] }),
  }),
  navigateTo: async (path) => {
    location.pathname = path
    visited({ fullPath: path })
  },
  history: { state: null, replaceState: (state) => (history.state = state) },
  location: { pathname: "/drops", search: "", hash: "" },
  sessionStorage: { getItem: (key) => saved.get(key) ?? null, setItem: (key, value) => void saved.set(key, value) },
  reportClientError: (_scope, error) => assert.fail(error),
}))
  vi.stubGlobal(name, value)
const { useAppTabs } = await import("../../app/composables/useAppTabs.ts")

function load({ account, state = "success", path = "/drops", name = "Drops" } = {}) {
  me = ref(account ? { id: account } : null)
  status = ref(state)
  title = ref(`${name} · Drop`)
  history.state = null
  location.pathname = path
  const tabs = useAppTabs()
  return { ...tabs, launched: tabs.start(), titles: () => tabs.tabs.value.map((tab) => tab.title) }
}
const stored = () => JSON.parse(saved.get(KEY)).tabs.map((tab) => tab.title)

beforeEach(() => {
  saved.clear()
  load({ account: "ada" }).open("/d/secret/plan", { title: "Secret plan", background: true })
})
afterEach(() => saved.clear())

test("the same account finds its tabs after a reload", () => {
  assert.deepEqual(load({ account: "ada" }).titles(), ["Drops", "Secret plan"])
})

test("signing out forgets the other tabs, on screen and in storage", async () => {
  const app = load({ account: "ada" })
  // What clearNuxtData does to useMe.
  me.value = null
  status.value = "idle"
  await nextTick()
  assert.deepEqual(app.titles(), ["Drops"])
  assert.deepEqual(stored(), ["Drops"])
  assert.deepEqual(appBar.keys.value, ["new_tab"])
  assert.deepEqual(load({ account: "ada" }).titles(), ["Drops"])
})

test("a reload as another account, or signed out, starts from the page on screen", () => {
  for (const account of ["bob", undefined]) {
    const before = saved.get(KEY)
    const app = load({ account, name: "Home", path: "/home" })
    assert.deepEqual(app.titles(), ["Home"])
    assert.deepEqual(stored(), ["Home"])
    app.launched()
    assert.deepEqual(app.titles(), ["Home"], "a launch doesn't bring them back")
    saved.set(KEY, before)
  }
})

test("until Drop knows the account, only the page on screen has a tab", () => {
  const app = load({ state: "pending" })
  assert.deepEqual(app.titles(), ["Drops"])
  assert.deepEqual(stored(), ["Drops", "Secret plan"])
  me.value = { id: "ada" }
  status.value = "success"
  assert.deepEqual(app.titles(), ["Drops", "Secret plan"])
})

test("a failed account check keeps the tabs", () => {
  const app = load({ account: "ada" })
  // Nuxt empties the data of a failed request before it says so.
  status.value = "pending"
  me.value = null
  status.value = "error"
  assert.deepEqual(app.titles(), ["Drops", "Secret plan"])
})
