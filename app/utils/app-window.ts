export const APP_WINDOW = "(display-mode: standalone)"
export const APP_TABS_WINDOW = `${APP_WINDOW} and (min-width: 48rem)`

export const opensAppLinks = () => "launchQueue" in window
