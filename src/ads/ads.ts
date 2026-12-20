import Constants from "expo-constants"
import { AppState, Platform, TurboModuleRegistry, type AppStateStatus } from "react-native"

type Ads = typeof import("react-native-google-mobile-ads")
type TrackingModule = typeof import("expo-tracking-transparency")

export type TrackingStatus = "granted" | "denied" | "restricted" | "undetermined" | "unavailable"

/** First ad after this many events, then one after every AD_EVERY events (5th, 13th, 21st… place). */
export const AD_FIRST_AFTER = 4
export const AD_EVERY = 8

export type AdSlot = { id: string; ad: true }
/** The feed with ad slots: after AD_FIRST_AFTER items, then every AD_EVERY, and only where an item follows. */
export function withAdSlots<T extends { id: string }>(items: T[], enabled: boolean): Array<T | AdSlot> {
  if (!enabled) return items
  const out: Array<T | AdSlot> = []
  items.forEach((item, i) => {
    out.push(item)
    const shown = i + 1
    if (shown < items.length && shown >= AD_FIRST_AFTER && (shown - AD_FIRST_AFTER) % AD_EVERY === 0) out.push({ id: `ad-${shown}`, ad: true })
  })
  return out
}

// Google's sample native unit (shows "Test Ad"); used ONLY in development / explicit test builds.
const TEST_NATIVE_IOS = "ca-app-pub-3940256099942544/3986624511"
const TEST_NATIVE_ANDROID = "ca-app-pub-3940256099942544/2247696110"
const TEST_PUBLISHER_PREFIX = "ca-app-pub-3940256099942544/"

/**
 * The native ad unit for this platform.
 * - Development (__DEV__) and explicit test builds (EXPO_PUBLIC_ADS_TEST=1) always use Google's test unit
 *   so clicking ads during QA never puts the AdMob account at risk.
 * - Production builds require a real AdMob unit ID; test IDs or missing values return null (no ads shown).
 */
export function nativeUnitId(): string | null {
  const testUnit = Platform.OS === "ios" ? TEST_NATIVE_IOS : TEST_NATIVE_ANDROID
  if (__DEV__ || process.env.EXPO_PUBLIC_ADS_TEST === "1") return testUnit
  const realNative = Platform.OS === "ios"
    ? process.env.EXPO_PUBLIC_ADMOB_NATIVE_IOS
    : process.env.EXPO_PUBLIC_ADMOB_NATIVE_ANDROID
  const trimmed = realNative?.trim()
  if (!trimmed || trimmed.startsWith(TEST_PUBLISHER_PREFIX)) return null
  return trimmed
}

/** Native modules the ads package loads on import. */
const NATIVE_MODULES = ["RNAppModule", "RNGoogleMobileAdsModule", "RNGoogleMobileAdsConsentModule", "RNGoogleMobileAdsNativeModule"]
let sdk: Ads | null | undefined
let trackingSdk: TrackingModule | null | undefined

/**
 * The ads SDK, or null where it cannot run: Expo Go and builds made without the ads module have no native side,
 * and tests mock nothing unless injected. Native modules are checked first without throwing so development
 * builds without the native module never raise a red screen.
 */
export function adsModule(): Ads | null {
  if (sdk !== undefined) return sdk
  if (Constants.executionEnvironment === "storeClient") return (sdk = null)
  try {
    if (!TurboModuleRegistry || typeof TurboModuleRegistry.get !== "function") return (sdk = null)
    if (NATIVE_MODULES.some(name => !TurboModuleRegistry.get(name))) return (sdk = null)
  } catch {
    return (sdk = null)
  }
  try { sdk = require("react-native-google-mobile-ads") as Ads }
  catch { sdk = null }
  return sdk
}

function trackingModule(): TrackingModule | null {
  if (trackingSdk !== undefined) return trackingSdk
  if (Platform.OS !== "ios") return (trackingSdk = null)
  if (Constants.executionEnvironment === "storeClient") return (trackingSdk = null)
  try { trackingSdk = require("expo-tracking-transparency") as TrackingModule }
  catch { trackingSdk = null }
  return trackingSdk
}

let trackingStatus: TrackingStatus = Platform.OS === "ios" ? "undetermined" : "unavailable"
let umpCanRequestAds = true
let umpPrivacyOptionsRequired = false
let sdkInitialized = false
let inFlightPrepare: Promise<boolean> | null = null
let activeSettleMs = 600
let appStateAdapter: { currentState: AppStateStatus; addEventListener: typeof AppState.addEventListener } | null = null

const getAppState = () => appStateAdapter ?? AppState

function normalizeTrackingStatus(raw: string | undefined): TrackingStatus {
  if (raw === "granted" || raw === "denied" || raw === "restricted" || raw === "undetermined") return raw
  return "unavailable"
}

/** Current resolved iOS ATT status (or "unavailable" on Android / Expo Go). */
export function getTrackingStatus(): TrackingStatus {
  return trackingStatus
}

/**
 * True when ad requests must strictly disable personalization (IDFA/tracking denied, restricted,
 * undetermined, or unavailable on iOS). Ensures zero personalized tracking unless explicitly granted.
 */
export function shouldRequestNonPersonalizedAds(): boolean {
  if (Platform.OS === "ios") return trackingStatus !== "granted"
  return false
}

/** True when Google UMP requires a privacy options entry point in Settings (e.g. EEA / UK). */
export function canShowAdPrivacyOptions(): boolean {
  return umpPrivacyOptionsRequired
}

/** Opens the Google UMP privacy options form from Settings when required. */
export async function openAdPrivacyOptions(): Promise<boolean> {
  const ads = adsModule()
  if (!ads) return false
  try {
    const info = await ads.AdsConsent.showPrivacyOptionsForm()
    umpCanRequestAds = info.canRequestAds !== false
    umpPrivacyOptionsRequired = info.privacyOptionsRequirementStatus === "REQUIRED"
    return true
  } catch (error) {
    if (__DEV__) console.debug("[ADS] privacy options form error:", error instanceof Error ? error.message : String(error))
    return false
  }
}

/**
 * Waits until the app is genuinely in UIApplicationStateActive (`AppState.currentState === "active"`)
 * plus a brief settle window so iOS never silently suppresses the ATT system dialog during launch
 * transitions or modal dismissals.
 */
function waitForActiveApp(settleMs = activeSettleMs): Promise<void> {
  return new Promise(resolve => {
    let settled = false
    let timer: ReturnType<typeof setTimeout> | undefined
    let subscription: { remove(): void } | undefined

    const finish = () => {
      if (settled) return
      settled = true
      if (timer) clearTimeout(timer)
      subscription?.remove()
      resolve()
    }

    const scheduleCheck = () => {
      if (timer) clearTimeout(timer)
      if (getAppState().currentState !== "active") return
      if (settleMs <= 0) {
        finish()
        return
      }
      timer = setTimeout(() => {
        if (getAppState().currentState === "active") finish()
      }, settleMs)
    }

    subscription = getAppState().addEventListener("change", (nextState: AppStateStatus) => {
      if (nextState === "active") scheduleCheck()
      else if (timer) { clearTimeout(timer); timer = undefined }
    })

    if (getAppState().currentState === "active") scheduleCheck()
  })
}

/**
 * Requests iOS App Tracking Transparency authorization safely while the app is active.
 * Independent of feed event count or ad availability, and never prompts twice once determined.
 */
async function requestIosTrackingAuthorization(): Promise<TrackingStatus> {
  if (Platform.OS !== "ios") return (trackingStatus = "unavailable")
  const tracking = trackingModule()
  if (!tracking) return (trackingStatus = "unavailable")

  try {
    const current = await tracking.getTrackingPermissionsAsync()
    const normalized = normalizeTrackingStatus(current?.status)
    trackingStatus = normalized
    if (normalized !== "undetermined") return normalized

    // iOS 15+ silently ignores requestTrackingAuthorization unless UIApplicationState == .active.
    await waitForActiveApp()

    // Re-check status after waiting (another component or UMP IDFA explainer may have resolved it).
    const recheck = await tracking.getTrackingPermissionsAsync()
    const recheckStatus = normalizeTrackingStatus(recheck?.status)
    trackingStatus = recheckStatus
    if (recheckStatus !== "undetermined") return recheckStatus

    const requested = await tracking.requestTrackingPermissionsAsync()
    trackingStatus = normalizeTrackingStatus(requested?.status)
    return trackingStatus
  } catch (error) {
    if (__DEV__) console.debug("[ADS] ATT error:", error instanceof Error ? error.message : String(error))
    // Fail safe: treat tracking as denied so ads stay strictly non-personalized.
    if (trackingStatus === "undetermined") trackingStatus = "denied"
    return trackingStatus
  }
}

/**
 * Orchestrates user privacy consent (Google UMP -> iOS ATT -> Google Mobile Ads SDK initialization).
 * - Runs independent of feed event count or whether a FeedAdCard is currently mounted.
 * - Serialized with an in-flight promise so two system dialogs can never overlap.
 * - If iOS ATT remained `undetermined` (e.g., interrupted by backgrounding), a later call retries safely.
 * - Resolves `true` when the ads SDK is initialized and permitted to request ads; `false` otherwise.
 * - Denying tracking NEVER blocks app functionality.
 */
export function prepareAds(): Promise<boolean> {
  if (inFlightPrepare) return inFlightPrepare
  // Already initialized and (on iOS) ATT is no longer undetermined: reuse the resolved state.
  if (sdkInitialized && (Platform.OS !== "ios" || trackingStatus !== "undetermined")) {
    return Promise.resolve(umpCanRequestAds && !!nativeUnitId())
  }

  inFlightPrepare = (async () => {
    const ads = adsModule()
    // On Android, if no production ad unit is configured yet, skip UMP & SDK init completely.
    if (Platform.OS !== "ios" && !nativeUnitId()) return false

    // Step 1: Wait until the app is in foreground active state before presenting any consent modal.
    if (ads || trackingModule()) {
      await waitForActiveApp()
    }

    // Step 2: Google UMP consent (GDPR / regulated regions). Runs before ATT per Google UMP guidelines;
    // outside EEA/UK this returns NOT_REQUIRED immediately with no modal.
    let consentModalMayHaveShown = false
    if (ads) {
      try {
        const info = await ads.AdsConsent.requestInfoUpdate()
        umpPrivacyOptionsRequired = info.privacyOptionsRequirementStatus === "REQUIRED"
        if (info.isConsentFormAvailable && info.status === "REQUIRED") {
          consentModalMayHaveShown = true
        }
        const formInfo = await ads.AdsConsent.loadAndShowConsentFormIfRequired()
        umpCanRequestAds = formInfo.canRequestAds !== false
        umpPrivacyOptionsRequired = formInfo.privacyOptionsRequirementStatus === "REQUIRED"
      } catch (error) {
        // Offline or UMP not configured for this region: do not block ATT or non-personalized ads.
        if (__DEV__) console.debug("[ADS] UMP consent skipped:", error instanceof Error ? error.message : String(error))
        umpCanRequestAds = true
      }
    }

    // Step 3: iOS App Tracking Transparency prompt.
    // Runs on iOS whenever ATT framework is present (even if FeedAdCard hasn't mounted or event count is 0),
    // AFTER UMP finishes (with a settle wait if UMP presented a form) and BEFORE Mobile Ads SDK initializes.
    if (Platform.OS === "ios" && (ads || trackingModule())) {
      if (consentModalMayHaveShown) await waitForActiveApp(Math.min(activeSettleMs, 400))
      await requestIosTrackingAuthorization()
    }

    // Step 4: Initialize Google Mobile Ads SDK ONLY after consent/ATT settles and UMP allows ad requests.
    if (!ads || !nativeUnitId() || !umpCanRequestAds) return false
    if (sdkInitialized) return true
    try {
      await ads.default().initialize()
      sdkInitialized = true
      return true
    } catch (error) {
      if (__DEV__) console.debug("[ADS] SDK initialize failed:", error instanceof Error ? error.message : String(error))
      return false
    }
  })().finally(() => {
    inFlightPrepare = null
  })

  return inFlightPrepare
}

/** Test-only hook to inject mocks and reset singleton state between unit tests. */
export function __configureAdsForTests(options: {
  ads?: Ads | null
  tracking?: TrackingModule | null
  settleMs?: number
  appState?: { currentState: AppStateStatus; addEventListener: typeof AppState.addEventListener } | null
} = {}) {
  sdk = options.ads !== undefined ? options.ads : undefined
  trackingSdk = options.tracking !== undefined ? options.tracking : undefined
  activeSettleMs = options.settleMs ?? 600
  appStateAdapter = options.appState ?? null
  trackingStatus = Platform.OS === "ios" ? "undetermined" : "unavailable"
  umpCanRequestAds = true
  umpPrivacyOptionsRequired = false
  sdkInitialized = false
  inFlightPrepare = null
}
