import React from "react"
import { StyleSheet, Text, TouchableOpacity, View } from "react-native"
import { palette } from "../theme/palette"
import { t } from "../i18n"

interface State {
  hasError: boolean
}

/**
 * Root React Error Boundary: catches uncaught render/lifecycle crashes so the user gets
 * a calm Turkish recovery screen instead of an unhandled white/black crash loop.
 * Never displays raw stack traces or technical messages to users, and logs without PII in dev.
 */
export default class AppErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false }

  static getDerivedStateFromError(): State {
    return { hasError: true }
  }

  componentDidCatch(error: Error) {
    if (__DEV__) {
      console.error("[AppErrorBoundary]", error?.name || "Error", error?.message || "")
    }
  }

  private reset = () => {
    this.setState({ hasError: false })
  }

  render() {
    if (!this.state.hasError) return this.props.children
    return (
      <View style={s.root} accessibilityRole="alert">
        <View style={s.card}>
          <Text style={s.title}>{t("Beklenmeyen bir hata oluştu")}</Text>
          <Text style={s.body}>
            {t("Uygulama geçici bir sorunla karşılaştı. Devam etmek için ekranı yeniden yükleyebilirsin.")}
          </Text>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={t("Tekrar dene")}
            onPress={this.reset}
            style={s.button}
          >
            <Text style={s.buttonText}>{t("Tekrar dene")}</Text>
          </TouchableOpacity>
        </View>
      </View>
    )
  }
}

const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: palette.background,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  card: {
    width: "100%",
    maxWidth: 380,
    borderRadius: 24,
    padding: 24,
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.border,
    gap: 12,
  },
  title: {
    color: palette.text,
    fontSize: 22,
    fontFamily: "Fraunces",
    lineHeight: 28,
  },
  body: {
    color: palette.muted,
    fontSize: 14,
    lineHeight: 21,
  },
  button: {
    marginTop: 8,
    minHeight: 48,
    borderRadius: 14,
    backgroundColor: palette.blue,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 18,
  },
  buttonText: {
    color: palette.text,
    fontSize: 15,
    fontFamily: "Outfit-SemiBold",
  },
})
