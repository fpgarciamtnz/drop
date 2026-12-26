import type { AppKey } from "#shared/frame-messages"
import { saveTabs, storedTabs } from "../lib/app-tabs-storage.client"

export const useAppTabs = createGlobalState(() => {
  const router = useRouter()
  const state = shallowRef(storedTabs())
  watch(state, saveTabs, { flush: "sync" })
  const tabs = computed(() => state.value.tabs)
  const active = computed(() => state.value.active)
  const account = shallowRef<string>()
  const shown = computed(() =>
    account.value === state.value.account ? tabs.value : tabs.value.filter((tab) => tab.id === active.value),
  )

  const claimEntry = () => history.replaceState({ ...history.state, appTab: active.value }, "")
  function rename(id: string, change: { path?: string; title?: string }) {
    state.value = { ...state.value, tabs: tabs.value.map((tab) => (tab.id === id ? { ...tab, ...change } : tab)) }
  }
  function visit(path: string) {
    state.value = visitPage(state.value, path, history.state?.appTab)
    claimEntry()
  }

  async function select(id: string, closing?: string) {
    const tab = tabs.value.find((item) => item.id === id)
    if (!tab || id === active.value) return
    rename(active.value, { path: location.pathname + location.search + location.hash })
    state.value = { ...state.value, next: { id, path: tab.path, closing } }
    if (tab.path === router.currentRoute.value.fullPath) {
      const title = tabs.value.find((item) => item.id === active.value)?.title
      state.value = visitPage(state.value, tab.path)
      if (title) rename(id, { title })
      return claimEntry()
    }
    await navigateTo(tab.path, { external: !router.resolve(tab.path).matched.length })
  }
  function open(path = HOME_TAB, { title, background = false }: { title?: string; background?: boolean } = {}) {
    const tab = createTab(path, title)
    state.value = { ...state.value, tabs: [...tabs.value, tab] }
    if (!background) void select(tab.id)
  }
  function close(id: string) {
    if (tabs.value.length < 2) return
    if (id === active.value) void select(tabAfterClosing(state.value, id)!.id, id)
    else state.value = removeTab(state.value, id)
  }

  const { shown: barShown, keys, onPress } = useAppBar()
  const fits = useMediaQuery(APP_TABS_WINDOW)
  const several = computed(() => shown.value.length > 1)
  watch(
    [fits, several],
    ([bar, more]) => {
      barShown.value = bar
      if (!bar) keys.value = []
      else keys.value = more ? ["new_tab", "close_tab", "next_tab", "previous_tab"] : ["new_tab"]
    },
    { immediate: true, flush: "sync" },
  )
  function press(key: AppKey) {
    if (!keys.value.includes(key)) return false
    if (key === "new_tab") open()
    else if (key === "close_tab") close(active.value)
    else void select(tabBeside(state.value, key === "next_tab" ? 1 : -1)!.id)
    return true
  }
  onPress((key) => void press(key))

  function followAccount() {
    const { data: me, status } = useMe()
    watch(
      [() => me.value?.id ?? "", status],
      ([id, now]) => {
        if (now !== "success" && (now !== "idle" || account.value === undefined)) return
        account.value = id
        state.value = claimTabs(state.value, id)
      },
      { immediate: true, flush: "sync" },
    )
  }

  function start() {
    const before = state.value
    router.afterEach((to, _, failure) => {
      if (!failure) visit(to.fullPath)
    })
    visit(router.currentRoute.value.fullPath)
    const title = useTitle(null, { observe: true })
    watch(
      title,
      (now) => {
        if (now) rename(active.value, { title: now.replace(/ · Drop$/, "") })
      },
      { immediate: true },
    )
    followAccount()
    return function launched() {
      if (!before.tabs.length || before.account !== state.value.account) return
      state.value = launchPage(before, router.currentRoute.value.fullPath)
      rename(active.value, { title: title.value?.replace(/ · Drop$/, "") || "Drop" })
      claimEntry()
    }
  }

  return { tabs: shown, active, select, open, close, press, start }
})
