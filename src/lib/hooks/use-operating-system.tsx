import { useSyncExternalStore } from "react"

type OperatingSystem = "Windows" | "MacOS" | "Linux" | "Android" | "iOS" | "Unknown"

const detectOS = (): OperatingSystem => {
  if (typeof window === "undefined") {
    return "Unknown"
  }
  const userAgent = window.navigator.userAgent
  if (userAgent.indexOf("Win") !== -1) return "Windows"
  if (userAgent.indexOf("Mac") !== -1) return "MacOS"
  if (userAgent.indexOf("Linux") !== -1) return "Linux"
  if (userAgent.indexOf("Android") !== -1) return "Android"
  if (userAgent.indexOf("like Mac") !== -1) return "iOS"
  return "Unknown"
}

const subscribe = () => () => {}
const getServerSnapshot = (): OperatingSystem => "Unknown"

export function useOperatingSystem() {
  // Use a server snapshot during SSR/hydration so the first client render
  // matches the server HTML; React then re-renders with the detected OS.
  const os = useSyncExternalStore(subscribe, detectOS, getServerSnapshot)

  return {
    os,
    isWindows: os === "Windows",
    isMacOS: os === "MacOS",
    isLinux: os === "Linux",
    isAndroid: os === "Android",
    isIOS: os === "iOS",
  }
}
