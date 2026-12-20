// Extends app.json; signing/domain values and the Maps key come from the build environment.
const fs = require('fs')

const TEST_ADMOB_ANDROID_APP_ID = 'ca-app-pub-3940256099942544~3347511713'
const TEST_ADMOB_IOS_APP_ID = 'ca-app-pub-3940256099942544~1458002511'
const TEST_ADMOB_PREFIX = 'ca-app-pub-3940256099942544~'

module.exports = ({ config }) => {
  require('node:child_process').execFileSync(process.execPath, [require('node:path').join(__dirname, 'scripts/prepare-brand-icons.cjs')], { stdio: 'pipe' })
  const host = process.env.EXPO_PUBLIC_SHARE_HOST || 'ewent.app'
  if (!/^[a-z0-9.-]+$/i.test(host) || host.includes('..')) throw new Error('EXPO_PUBLIC_SHARE_HOST must be a hostname')
  const mapsKey = process.env.GOOGLE_MAPS_API_KEY?.trim()

  const isProductionBuild = process.env.EAS_BUILD_PROFILE === 'production' || process.env.APP_ENV === 'production'
  const buildPlatform = process.env.EAS_BUILD_PLATFORM?.trim()
  const envAndroidAppId = process.env.ADMOB_ANDROID_APP_ID?.trim()
  const envIosAppId = process.env.ADMOB_IOS_APP_ID?.trim()
  const androidAdsEnabled = !!process.env.EXPO_PUBLIC_ADMOB_NATIVE_ANDROID?.trim()

  if (isProductionBuild) {
    if (buildPlatform !== 'android' && (!envIosAppId || envIosAppId.startsWith(TEST_ADMOB_PREFIX))) {
      throw new Error('Production iOS build requires a real ADMOB_IOS_APP_ID environment variable (Google test ID is forbidden).')
    }
    if (buildPlatform === 'android' && androidAdsEnabled && (!envAndroidAppId || envAndroidAppId.startsWith(TEST_ADMOB_PREFIX))) {
      throw new Error('Production Android build with EXPO_PUBLIC_ADMOB_NATIVE_ANDROID requires a real ADMOB_ANDROID_APP_ID environment variable (Google test ID is forbidden).')
    }
  }

  // Android push needs Firebase (FCM): an EAS file variable GOOGLE_SERVICES_JSON, or a local google-services.json.
  // AdMob app IDs (ca-app-pub-…~…); development/preview builds fall back to Google's sample IDs.
  const admob = {
    androidAppId: envAndroidAppId || TEST_ADMOB_ANDROID_APP_ID,
    iosAppId: envIosAppId || TEST_ADMOB_IOS_APP_ID,
    // Prevent Google Mobile Ads SDK from collecting measurement signals before ATT & UMP consent.
    delayAppMeasurementInit: true,
  }
  const trackingText = 'EwentApp, diğer şirketlere ait uygulama ve web sitelerindeki etkinliğini sana daha ilgili reklamlar göstermek amacıyla kullanmak için iznini istiyor. İzin vermezsen reklamlar kişiselleştirilmeden gösterilmeye devam eder.'
  const googleServicesFile = process.env.GOOGLE_SERVICES_JSON || (fs.existsSync('./google-services.json') ? './google-services.json' : undefined)
  return {
    ...config,
    locales: {
      tr: "./locales/tr.json",
      en: "./locales/en.json",
    },
    icon: "./.cache/brand/ewentapp-logo-ios.png",
    plugins: [...(config.plugins || []),
      ['react-native-google-mobile-ads', { ...admob, skAdNetworkItems: require('./plugins/skadnetwork-ids.cjs'), userTrackingUsageDescription: trackingText }],
      ['expo-tracking-transparency', { userTrackingPermission: trackingText }],
      ...(mapsKey ? [['react-native-maps', { androidGoogleMapsApiKey: mapsKey, iosGoogleMapsApiKey: mapsKey }]] : []),
      './plugins/withStoreCompliance.cjs',
    ],
    extra: { ...config.extra, googleMapsConfigured: !!mapsKey },
    ios: { ...config.ios, icon: "./.cache/brand/ewentapp-logo-ios.png", associatedDomains: [...new Set([...(config.ios?.associatedDomains || []), `applinks:${host}`])] },
    android: { ...config.android, icon: "./assets/brand/ewentapp-logo.png", adaptiveIcon: { ...config.android?.adaptiveIcon, foregroundImage: "./.cache/brand/ewentapp-logo-adaptive.png" }, ...(googleServicesFile ? { googleServicesFile } : {}), intentFilters: [...(config.android?.intentFilters || []), { action: 'VIEW', autoVerify: true, data: [{ scheme: 'https', host, pathPrefix: '/e/' }], category: ['BROWSABLE', 'DEFAULT'] }] },
  }
}
