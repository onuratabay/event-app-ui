import { useEffect, useRef } from "react"
import { AppState, Platform } from "react-native"
import { usePathname } from "expo-router"
import { getTrackingStatus, prepareAds } from "./ads"

/**
 * Triggers UMP + iOS App Tracking Transparency consent once the splash route finishes and the app is
 * interactive and active—completely independent of Discover feed event count or ad availability.
 *
 * If iOS ATT remains "undetermined" (for instance, the user switched apps while launching), it retries
 * cleanly when the app returns to the foreground active state. Never blocks navigation or usage.
 */
export default function AdConsentBootstrap() {
  const pathname = usePathname()
  const startedRef = useRef(false)

  useEffect(() => {
    // Wait until we leave the animated splash screen ("/") so the first interactive UI is visible
    // and no splash transition collides with the iOS ATT system alert.
    if (!pathname || pathname === "/") return

    if (!startedRef.current) {
      startedRef.current = true
      void prepareAds()
    }

    if (Platform.OS !== "ios") return
    const subscription = AppState.addEventListener("change", state => {
      if (state === "active" && getTrackingStatus() === "undetermined") {
        void prepareAds()
      }
    })
    return () => subscription.remove()
  }, [pathname])

  return null
}
