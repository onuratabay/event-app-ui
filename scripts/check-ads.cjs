// Feed ad placement, iOS ATT & Google UMP consent ordering, and production unit guards.
module.exports = async function checkAds() {
  const assert = require("node:assert/strict")
  const { AppState, Platform } = require("react-native")
  const {
    withAdSlots,
    adsModule,
    nativeUnitId,
    prepareAds,
    getTrackingStatus,
    shouldRequestNonPersonalizedAds,
    canShowAdPrivacyOptions,
    __configureAdsForTests,
  } = require("../src/ads/ads.ts")

  // 1. Feed ad slot placement
  const events = n => Array.from({ length: n }, (_, i) => ({ id: `e${i + 1}` }))
  const positions = list => list.map((item, i) => item.ad ? i + 1 : null).filter(Boolean)
  assert.deepEqual(positions(withAdSlots(events(30), true)), [5, 14, 23, 32], "An ad after the 4th, 12th, 20th and 28th event")
  assert.deepEqual(positions(withAdSlots(events(4), true)), [], "Four events or fewer: no ad, nothing ends the feed with an ad")
  assert.deepEqual(positions(withAdSlots(events(5), true)), [5])
  assert.equal(withAdSlots(events(12), true).filter(item => !item.ad).length, 12, "Every event is kept")
  assert.deepEqual(withAdSlots(events(30), false).map(item => item.id), events(30).map(item => item.id), "Without ads the feed is unchanged")
  assert.equal(adsModule(), null, "Outside a native build the ads SDK is never loaded")

  // 2. Production unit guard: never fall back to Google sample unit in production
  const prevDev = global.__DEV__
  const prevTestFlag = process.env.EXPO_PUBLIC_ADS_TEST
  const prevIosUnit = process.env.EXPO_PUBLIC_ADMOB_NATIVE_IOS
  const prevAndroidUnit = process.env.EXPO_PUBLIC_ADMOB_NATIVE_ANDROID
  try {
    global.__DEV__ = false
    delete process.env.EXPO_PUBLIC_ADS_TEST
    delete process.env.EXPO_PUBLIC_ADMOB_NATIVE_IOS
    delete process.env.EXPO_PUBLIC_ADMOB_NATIVE_ANDROID
    assert.equal(nativeUnitId(), null, "Production build without unit ID shows no ads")
    process.env.EXPO_PUBLIC_ADMOB_NATIVE_IOS = "ca-app-pub-3940256099942544/3986624511"
    process.env.EXPO_PUBLIC_ADMOB_NATIVE_ANDROID = "ca-app-pub-3940256099942544/2247696110"
    assert.equal(nativeUnitId(), null, "Production build rejects Google test unit IDs")
    process.env.EXPO_PUBLIC_ADMOB_NATIVE_IOS = "ca-app-pub-5503193388187409/1111111111"
    process.env.EXPO_PUBLIC_ADMOB_NATIVE_ANDROID = "ca-app-pub-5503193388187409/2222222222"
    assert.equal(
      nativeUnitId(),
      Platform.OS === "ios" ? "ca-app-pub-5503193388187409/1111111111" : "ca-app-pub-5503193388187409/2222222222",
      "Production build returns the configured real AdMob unit ID",
    )
  } finally {
    global.__DEV__ = prevDev
    if (prevTestFlag !== undefined) process.env.EXPO_PUBLIC_ADS_TEST = prevTestFlag; else delete process.env.EXPO_PUBLIC_ADS_TEST
    if (prevIosUnit !== undefined) process.env.EXPO_PUBLIC_ADMOB_NATIVE_IOS = prevIosUnit; else delete process.env.EXPO_PUBLIC_ADMOB_NATIVE_IOS
    if (prevAndroidUnit !== undefined) process.env.EXPO_PUBLIC_ADMOB_NATIVE_ANDROID = prevAndroidUnit; else delete process.env.EXPO_PUBLIC_ADMOB_NATIVE_ANDROID
  }

  // 3. ATT + UMP ordering, serialization, status handling (only on iOS test pass)
  if (Platform.OS === "ios") {
    const order = []
    let attRequests = 0
    let sdkInits = 0
    const mockAds = {
      AdsConsent: {
        requestInfoUpdate: async () => { order.push("ump:info"); return { status: "NOT_REQUIRED", canRequestAds: true, isConsentFormAvailable: false, privacyOptionsRequirementStatus: "REQUIRED" } },
        loadAndShowConsentFormIfRequired: async () => { order.push("ump:form"); return { status: "NOT_REQUIRED", canRequestAds: true, isConsentFormAvailable: false, privacyOptionsRequirementStatus: "REQUIRED" } },
        showPrivacyOptionsForm: async () => ({ status: "OBTAINED", canRequestAds: true, isConsentFormAvailable: true, privacyOptionsRequirementStatus: "REQUIRED" }),
      },
      default: () => ({ initialize: async () => { sdkInits++; order.push("sdk:init") } }),
    }
    const mockTracking = {
      getTrackingPermissionsAsync: async () => ({ status: attRequests === 0 ? "undetermined" : "denied" }),
      requestTrackingPermissionsAsync: async () => { attRequests++; order.push("att:request"); return { status: "denied" } },
    }
    __configureAdsForTests({ ads: mockAds, tracking: mockTracking, settleMs: 0 })
    // Concurrent calls share a single serialized consent flow (never open duplicate prompts).
    const [r1, r2] = await Promise.all([prepareAds(), prepareAds()])
    assert.equal(r1, true)
    assert.equal(r2, true)
    assert.deepEqual(order, ["ump:info", "ump:form", "att:request", "sdk:init"], "UMP runs first, then ATT, then SDK init")
    assert.equal(attRequests, 1, "ATT prompt is requested once even with concurrent callers")
    assert.equal(sdkInits, 1, "AdMob SDK initializes once")
    assert.equal(getTrackingStatus(), "denied")
    assert.equal(shouldRequestNonPersonalizedAds(), true, "Denied ATT enforces non-personalized ads")
    assert.equal(canShowAdPrivacyOptions(), true, "UMP privacy options availability is tracked")

    // Granted ATT allows personalized ads
    let grantedRequests = 0
    __configureAdsForTests({
      ads: mockAds,
      tracking: {
        getTrackingPermissionsAsync: async () => ({ status: grantedRequests === 0 ? "undetermined" : "granted" }),
        requestTrackingPermissionsAsync: async () => { grantedRequests++; return { status: "granted" } },
      },
      settleMs: 0,
    })
    assert.equal(await prepareAds(), true)
    assert.equal(getTrackingStatus(), "granted")
    assert.equal(shouldRequestNonPersonalizedAds(), false, "Granted ATT allows standard ad requests")

    // Restricted ATT never prompts and forces non-personalized ads
    let restrictedRequests = 0
    __configureAdsForTests({
      ads: mockAds,
      tracking: {
        getTrackingPermissionsAsync: async () => ({ status: "restricted" }),
        requestTrackingPermissionsAsync: async () => { restrictedRequests++; return { status: "restricted" } },
      },
      settleMs: 0,
    })
    assert.equal(await prepareAds(), true)
    assert.equal(restrictedRequests, 0, "Restricted status does not invoke system prompt")
    assert.equal(shouldRequestNonPersonalizedAds(), true, "Restricted ATT enforces non-personalized ads")

    // UMP failure never prevents ATT from showing
    let attAfterUmpError = 0
    __configureAdsForTests({
      ads: {
        AdsConsent: {
          requestInfoUpdate: async () => { throw new Error("UMP unavailable") },
          loadAndShowConsentFormIfRequired: async () => { throw new Error("UMP unavailable") },
        },
        default: () => ({ initialize: async () => {} }),
      },
      tracking: {
        getTrackingPermissionsAsync: async () => ({ status: attAfterUmpError === 0 ? "undetermined" : "denied" }),
        requestTrackingPermissionsAsync: async () => { attAfterUmpError++; return { status: "denied" } },
      },
      settleMs: 0,
    })
    assert.equal(await prepareAds(), true)
    assert.equal(attAfterUmpError, 1, "ATT still prompts even if UMP fails offline")

    // UMP canRequestAds=false blocks AdMob SDK initialization
    let blockedInits = 0
    __configureAdsForTests({
      ads: {
        AdsConsent: {
          requestInfoUpdate: async () => ({ status: "REQUIRED", canRequestAds: false, isConsentFormAvailable: true, privacyOptionsRequirementStatus: "REQUIRED" }),
          loadAndShowConsentFormIfRequired: async () => ({ status: "OBTAINED", canRequestAds: false, isConsentFormAvailable: true, privacyOptionsRequirementStatus: "REQUIRED" }),
        },
        default: () => ({ initialize: async () => { blockedInits++ } }),
      },
      tracking: {
        getTrackingPermissionsAsync: async () => ({ status: "denied" }),
        requestTrackingPermissionsAsync: async () => ({ status: "denied" }),
      },
      settleMs: 0,
    })
    assert.equal(await prepareAds(), false, "AdMob is not initialized when UMP forbids ad requests")
    assert.equal(blockedInits, 0)

    // Waits for AppState === 'active' before prompting ATT
    let stateListener = null
    const fakeAppState = {
      currentState: "background",
      addEventListener: (_event, fn) => { stateListener = fn; return { remove() { stateListener = null } } },
    }
    let promptedWhileActive = false
    __configureAdsForTests({
      ads: mockAds,
      tracking: {
        getTrackingPermissionsAsync: async () => ({ status: promptedWhileActive ? "granted" : "undetermined" }),
        requestTrackingPermissionsAsync: async () => {
          assert.equal(fakeAppState.currentState, "active", "ATT prompt only fires while app is active")
          promptedWhileActive = true
          return { status: "granted" }
        },
      },
      settleMs: 0,
      appState: fakeAppState,
    })
    const pending = prepareAds()
    await new Promise(resolve => setTimeout(resolve, 10))
    assert.equal(promptedWhileActive, false, "ATT does not prompt while app is backgrounded")
    fakeAppState.currentState = "active"
    stateListener?.("active")
    assert.equal(await pending, true)
    assert.equal(promptedWhileActive, true, "ATT prompts once app becomes active")
  }

  // Restore clean unmocked state for subsequent test suites
  __configureAdsForTests({ ads: undefined, tracking: undefined, settleMs: 600, appState: null })
  console.log("PASS: feed ads placement, ATT/UMP ordering, active-state gating, non-personalized fallback and production unit guards.")
}
