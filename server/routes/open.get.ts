import { defineHandler } from "vite-hub/server"
import { appLinkTarget } from "#shared/app-link"

export default defineHandler((event) => {
  const target = appLinkTarget(event.url.searchParams.get("link"), event.url.host)
  return new Response(null, { status: 302, headers: { Location: target?.path ?? "/drops" } })
})
