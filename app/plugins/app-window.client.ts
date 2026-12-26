const appLinks = () => import("../lib/app-links.client")
const failed = (error: unknown) => reportClientError("app-window", error)

export default defineNuxtPlugin((nuxtApp) => {
  const appWindow = window.matchMedia(APP_WINDOW)
  const { href, pathname } = location
  let started = false
  async function followLaunches() {
    if (started || !appWindow.matches) return
    started = true
    const { useAppLaunches } = await appLinks()
    void nuxtApp.runWithContext(useAppLaunches)
  }
  async function offerLink() {
    const { useAppLinkOffer } = await appLinks()
    void nuxtApp.runWithContext(() => useAppLinkOffer(href))
  }

  nuxtApp.hook("app:mounted", () => void followLaunches().catch(failed))
  appWindow.addEventListener("change", () => nuxtApp.isHydrating || void followLaunches().catch(failed))
  if (!appWindow.matches && history.length === 1 && !document.referrer && pathname.startsWith("/d"))
    void offerLink().catch(failed)
})
