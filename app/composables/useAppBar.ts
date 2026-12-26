import type { AppKey } from "#shared/frame-messages"

export const useAppBar = createGlobalState(() => {
  const shown = shallowRef(false)
  const keys = shallowRef<AppKey[]>([])
  const pressed = createEventHook<AppKey>()
  function relay(key: AppKey) {
    if (import.meta.client && navigator.userActivation.isActive) void pressed.trigger(key)
  }
  return { shown, keys, relay, onPress: pressed.on }
})
