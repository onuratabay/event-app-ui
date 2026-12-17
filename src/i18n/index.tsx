import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react"
import { NativeModules, Platform } from "react-native"
import AsyncStorage from "@react-native-async-storage/async-storage"
import { EN_STRINGS } from "./en"
import { translateDynamicPattern } from "./patterns"

export type AppLanguage = "tr" | "en"
export type LanguagePreference = "auto" | AppLanguage

const STORAGE_KEY = "ewent.language.v1"

function normalizeLocale(raw: unknown): AppLanguage | null {
  if (typeof raw !== "string") return null
  const clean = raw.trim().toLowerCase()
  if (!clean) return null
  if (clean === "tr" || clean.startsWith("tr-") || clean.startsWith("tr_")) return "tr"
  return "en"
}

export function detectDeviceLanguage(overrideLocale?: string): AppLanguage {
  if (overrideLocale !== undefined) {
    return normalizeLocale(overrideLocale) ?? "tr"
  }

  const forced =
    typeof process !== "undefined" && process.env && typeof process.env.EWENT_FORCE_LOCALE === "string"
      ? process.env.EWENT_FORCE_LOCALE
      : undefined
  if (forced) {
    return normalizeLocale(forced) ?? "tr"
  }

  if (Platform.OS === "ios") {
    const settings = (NativeModules as { SettingsManager?: { settings?: { AppleLocale?: string; AppleLanguages?: string[] } } })
      ?.SettingsManager?.settings
    const iosLocale = settings?.AppleLocale || settings?.AppleLanguages?.[0]
    const parsed = normalizeLocale(iosLocale)
    if (parsed) return parsed
  }

  if (Platform.OS === "android") {
    const androidLocale = (NativeModules as { I18nManager?: { localeIdentifier?: string } })?.I18nManager?.localeIdentifier
    const parsed = normalizeLocale(androidLocale)
    if (parsed) return parsed
  }

  // In Node host tests (without native SettingsManager/I18nManager), keep Turkish default
  // so existing Turkish UI assertions remain deterministic unless EWENT_FORCE_LOCALE is set.
  const isNodeHost = typeof process !== "undefined" && Boolean(process.versions?.node)
  if (isNodeHost) return "tr"

  try {
    const intlLocale = Intl.DateTimeFormat().resolvedOptions().locale
    const parsed = normalizeLocale(intlLocale)
    if (parsed) return parsed
  } catch {
    // ignore
  }

  return "tr"
}

let currentPreference: LanguagePreference = "auto"
let currentLanguage: AppLanguage = detectDeviceLanguage()

const listeners = new Set<() => void>()
const languageChangeCallbacks = new Set<(lang: AppLanguage) => void>()

function emitChange(prevLang: AppLanguage) {
  for (const listener of listeners) {
    try {
      listener()
    } catch {
      // ignore listener errors
    }
  }
  if (prevLang !== currentLanguage) {
    for (const cb of languageChangeCallbacks) {
      try {
        cb(currentLanguage)
      } catch {
        // ignore callback errors
      }
    }
  }
}

export function getLanguage(): AppLanguage {
  return currentLanguage
}

export function getLanguagePreference(): LanguagePreference {
  return currentPreference
}

export function getLocaleTag(lang: AppLanguage = currentLanguage): string {
  return lang === "en" ? "en-US" : "tr-TR"
}

export function registerLanguageChangeListener(cb: (lang: AppLanguage) => void): () => void {
  languageChangeCallbacks.add(cb)
  return () => {
    languageChangeCallbacks.delete(cb)
  }
}

export async function loadSavedLanguagePreference(): Promise<AppLanguage> {
  try {
    const saved = await AsyncStorage.getItem(STORAGE_KEY)
    if (saved === "auto" || saved === "tr" || saved === "en") {
      const prev = currentLanguage
      currentPreference = saved
      currentLanguage = saved === "auto" ? detectDeviceLanguage() : saved
      emitChange(prev)
    }
  } catch {
    // ignore storage errors
  }
  return currentLanguage
}

export async function setLanguagePreference(pref: LanguagePreference): Promise<AppLanguage> {
  const prev = currentLanguage
  currentPreference = pref
  currentLanguage = pref === "auto" ? detectDeviceLanguage() : pref
  try {
    await AsyncStorage.setItem(STORAGE_KEY, pref)
  } catch {
    // ignore storage errors
  }
  emitChange(prev)
  return currentLanguage
}

export function resetI18nForTests(overrideLocale?: string): void {
  const prev = currentLanguage
  currentPreference = "auto"
  currentLanguage = detectDeviceLanguage(overrideLocale)
  emitChange(prev)
}

function interpolate(template: string, params?: Record<string, string | number>): string {
  if (!params) return template
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
    const val = params[key]
    return val === undefined || val === null ? "" : String(val)
  })
}

function lookupEnglish(raw: string): string {
  const exact = EN_STRINGS[raw]
  if (exact !== undefined) return exact

  const match = /^(\s*)([\s\S]*?)(\s*)$/.exec(raw)
  const lead = match?.[1] ?? ""
  const trimmed = match?.[2] ?? raw
  const trail = match?.[3] ?? ""
  if (!trimmed) return raw

  const trimmedHit = EN_STRINGS[trimmed]
  if (trimmedHit !== undefined) return `${lead}${trimmedHit}${trail}`

  const dynamicHit = translateDynamicPattern(trimmed)
  if (dynamicHit !== null) return `${lead}${dynamicHit}${trail}`

  if (trimmed.includes("\n")) {
    const lines = trimmed.split("\n")
    let anyChanged = false
    const mapped = lines.map((line) => {
      const next = lookupEnglish(line)
      if (next !== line) anyChanged = true
      return next
    })
    if (anyChanged) return `${lead}${mapped.join("\n")}${trail}`
  }

  return raw
}

export function translate(trText: string, params?: Record<string, string | number>, lang: AppLanguage = currentLanguage): string {
  const template = lang === "en" ? lookupEnglish(trText) : trText
  return interpolate(template, params)
}

export function translateChildren(children: React.ReactNode, lang: AppLanguage = currentLanguage): React.ReactNode {
  if (lang !== "en" || children === null || children === undefined || typeof children === "boolean") {
    return children
  }
  if (typeof children === "string") {
    return lookupEnglish(children)
  }
  if (Array.isArray(children)) {
    // If every rendered item is a primitive string/number, try translating the combined phrase first
    // (handles JSX like <Label>En az {10} karakter yaz ({4}/{10}).</Label> or multi-line headings).
    const allPrimitive = children.every(
      (item) => item === null || item === undefined || typeof item === "boolean" || typeof item === "string" || typeof item === "number",
    )
    if (allPrimitive) {
      const joined = children
        .filter((item) => item !== null && item !== undefined && typeof item !== "boolean")
        .map((item) => String(item))
        .join("")
      if (joined) {
        const translated = lookupEnglish(joined)
        if (translated !== joined) return translated
      }
    }
    return children.map((child) => translateChildren(child, lang))
  }
  return children
}

export function t(trText: string, params?: Record<string, string | number>): string {
  return translate(trText, params, currentLanguage)
}

interface I18nContextValue {
  lang: AppLanguage
  preference: LanguagePreference
  localeTag: string
  setPreference: (pref: LanguagePreference) => Promise<AppLanguage>
  t: (trText: string, params?: Record<string, string | number>) => string
}

const I18nContext = createContext<I18nContextValue>({
  lang: currentLanguage,
  preference: currentPreference,
  localeTag: getLocaleTag(currentLanguage),
  setPreference: setLanguagePreference,
  t,
})

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [tick, setTick] = useState(0)

  useEffect(() => {
    const onUpdate = () => setTick((n) => n + 1)
    listeners.add(onUpdate)
    void loadSavedLanguagePreference()
    return () => {
      listeners.delete(onUpdate)
    }
  }, [])

  const setPref = useCallback((pref: LanguagePreference) => setLanguagePreference(pref), [])

  const value = useMemo<I18nContextValue>(() => {
    const lang = currentLanguage
    const preference = currentPreference
    return {
      lang,
      preference,
      localeTag: getLocaleTag(lang),
      setPreference: setPref,
      t: (trText: string, params?: Record<string, string | number>) => translate(trText, params, lang),
    }
  }, [tick, setPref])

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n(): I18nContextValue {
  return useContext(I18nContext)
}
