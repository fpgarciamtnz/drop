import * as v from "valibot"
import type { AppTabs } from "~/utils/app-tabs"

const STORED = "drop-app-tabs"
const StoredTabs = v.object({
  account: v.string(),
  tabs: v.pipe(v.array(v.object({ id: v.string(), path: v.string(), title: v.string() })), v.minLength(1)),
  active: v.string(),
  next: v.optional(v.object({ id: v.string(), path: v.string(), closing: v.optional(v.string()) })),
})

export function storedTabs(): AppTabs {
  try {
    const stored = v.safeParse(StoredTabs, JSON.parse(sessionStorage.getItem(STORED) ?? "null"))
    if (stored.success) return stored.output
  } catch (error) {
    reportClientError("app-tabs", error)
  }
  return { account: "", tabs: [], active: "" }
}

export const saveTabs = (tabs: AppTabs) => sessionStorage.setItem(STORED, JSON.stringify(tabs))
