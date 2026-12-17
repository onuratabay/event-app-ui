import { GuestProvider } from "../src/guest/GuestSession";
import GuestRouteBoundary from "../src/guest/GuestRouteBoundary";
import { BlurSurface } from "../src/native/SharedBlur";
import { palette } from "../src/theme/palette";
import { useFonts } from "expo-font"
import { DarkTheme, ThemeProvider, Stack, usePathname } from "expo-router"
import * as SplashScreen from "expo-splash-screen"
import { StatusBar } from "expo-status-bar"
import { NavigationBar } from "expo-navigation-bar"
import { useCallback } from "react"
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  View,
} from "react-native"
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context"
import { StoreProvider } from "../src/native/Store"
import { PreferencesProvider } from "../src/native/preferences"
import { ErrorNoticeProvider } from "../src/components/ErrorNotice"
import ApiLoadingOverlay from "../src/components/ApiLoadingOverlay"
import AppBottomNav from "../src/components/AppBottomNav"
import OverlayHost from "../src/components/OverlayHost"
import AppDialogHost from "../src/components/AppDialog"
import AccessGuard from "../src/components/AccessGuard"
import LegalConsentGate from "../src/components/LegalConsentGate"
import PushOpenHandler from "../src/components/PushOpenHandler"
import HardwareBack from "../src/components/HardwareBack"
import HistoryLimit from "../src/components/HistoryLimit"
import UpdateRequired from "../src/components/UpdateRequired"
import AppErrorBoundary from "../src/components/AppErrorBoundary"
import AdConsentBootstrap from "../src/ads/AdConsentBootstrap"
import { I18nProvider } from "../src/i18n"
import { WalkthroughProvider } from "../src/walkthrough/WalkthroughProvider"
void SplashScreen.preventAutoHideAsync().catch(() => {})
const navigationTheme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: palette.background, card: palette.background, text: palette.text, border: palette.border, primary: palette.blue },
}
// Full-screen forms whose own Scroll keeps the focused field above the keyboard. The keyboard slides over
// their fixed background instead of the root shrinking the whole screen (which lifted the backdrop and
// pushed the fields up twice).
const SCREEN_OWNS_KEYBOARD = new Set(["/login"])
// Route loading uses the same dark surface instead of a default placeholder.
export function SuspenseFallback() {
  return <View style={s.root} />
}
export default function RootLayout() {
  const pathname = usePathname()
  const [loaded, error] = useFonts({
    Outfit: require("../assets/fonts/Outfit.ttf"),
    "Outfit-Medium": require("../assets/fonts/Outfit-Medium.ttf"),
    "Outfit-SemiBold": require("../assets/fonts/Outfit-SemiBold.ttf"),
    Fraunces: require("../assets/fonts/Fraunces.ttf"),
    // Handwritten notes on the walkthrough overlay (OFL).
    Caveat: require("../assets/fonts/Caveat.ttf"),
  })
  // Keep the native launch surface until the first dark React frame has actually laid out.
  const onReadyLayout = useCallback(() => {
    if (loaded || error) void SplashScreen.hideAsync().catch(() => {})
  }, [loaded, error])
  if (!loaded && !error) return null
  if (error)
    return (
      <View style={s.root} onLayout={onReadyLayout}>
        <Text style={{ color: "#fff", padding: 30 }}>
          Fontlar yüklenemedi. Uygulamayı yeniden başlat.
        </Text>
      </View>
    )
  return (
    <I18nProvider>
    <AppErrorBoundary>
    <ThemeProvider value={navigationTheme}>
    <SafeAreaProvider>
      <PreferencesProvider>
      {/* Only the top inset: screens draw their background down to the bottom edge and pad their own content. */}
      <SafeAreaView style={s.root} edges={["top"]} onLayout={onReadyLayout}>
        <StatusBar style="light" />
        {Platform.OS === "android" && <NavigationBar style="light" hidden={false} />}
        <ErrorNoticeProvider>
          <KeyboardAvoidingView
            style={s.root}
            enabled={!SCREEN_OWNS_KEYBOARD.has(pathname)}
            behavior={Platform.OS === "ios" ? "padding" : "height"}
          >
            {/* A tap that no button, field or list takes closes the keyboard, on every screen. */}
            <View style={s.root} onStartShouldSetResponder={() => Keyboard.isVisible()} onResponderRelease={() => Keyboard.dismiss()}>
            <BlurSurface overlay={<ApiLoadingOverlay />}><GuestProvider><StoreProvider><GuestRouteBoundary><WalkthroughProvider>
              <Stack
                screenOptions={{
                  headerShown: false,
                  contentStyle: { backgroundColor: palette.background },
                  animation: "fade",
                  animationDuration: 100,
                  // Pages below the visible one do not re-render on every store/socket update until shown again.
                  freezeOnBlur: true,
                }}
              />
              <AppBottomNav />
              {/* Panels above the bottom bar, in the same window (e.g. message options). */}
              <OverlayHost />
              {/* Alerts and confirmations in the app's own look (showAlert). */}
              <AppDialogHost />
              <AccessGuard />
              <LegalConsentGate />
              <PushOpenHandler />
              <HardwareBack />
              <HistoryLimit />
              <AdConsentBootstrap />
              {/* Forced update: covers everything when this build is below the server's minimum version. */}
              <UpdateRequired />
            </WalkthroughProvider></GuestRouteBoundary></StoreProvider></GuestProvider></BlurSurface>
            </View>
          </KeyboardAvoidingView>
        </ErrorNoticeProvider>
      </SafeAreaView>
      </PreferencesProvider>
    </SafeAreaProvider>
    </ThemeProvider>
    </AppErrorBoundary>
    </I18nProvider>
  )
}
const s = StyleSheet.create({ root: { flex: 1, backgroundColor: palette.background } })
