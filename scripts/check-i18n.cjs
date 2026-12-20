const assert = require("node:assert/strict")
const fs = require("node:fs")
const path = require("node:path")
const Module = require("node:module")
const ts = require("typescript")

const root = path.resolve(__dirname, "..")
const storage = new Map()
const mockNativeModules = {
  SettingsManager: { settings: { AppleLocale: "tr_TR", AppleLanguages: ["tr-TR"] } },
  I18nManager: { localeIdentifier: "tr_TR" },
}
let mockPlatform = "ios"

const origLoad = Module._load
Module._load = function (request, parent, isMain) {
  if (request === "react-native") {
    return {
      get Platform() { return { OS: mockPlatform } },
      NativeModules: mockNativeModules,
    }
  }
  if (request === "@react-native-async-storage/async-storage") {
    return {
      default: {
        getItem: async (k) => (storage.has(k) ? storage.get(k) : null),
        setItem: async (k, v) => { storage.set(k, String(v)) },
      },
    }
  }
  return origLoad.apply(this, arguments)
}

for (const ext of [".ts", ".tsx"]) {
  require.extensions[ext] = (mod, filename) => {
    const src = fs.readFileSync(filename, "utf8")
    const out = ts.transpileModule(src, {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        jsx: ts.JsxEmit.ReactJSX,
        target: ts.ScriptTarget.ES2020,
        esModuleInterop: true,
      },
      fileName: filename,
    })
    mod._compile(out.outputText, filename)
  }
}

async function run() {
  const i18n = require(path.join(root, "src/i18n/index.tsx"))
  const { EN_STRINGS } = require(path.join(root, "src/i18n/en.ts"))

  // 1. Device locale auto-detection
  assert.equal(i18n.detectDeviceLanguage("tr-TR"), "tr")
  assert.equal(i18n.detectDeviceLanguage("tr_TR"), "tr")
  assert.equal(i18n.detectDeviceLanguage("en-US"), "en")
  assert.equal(i18n.detectDeviceLanguage("en_GB"), "en")
  assert.equal(i18n.detectDeviceLanguage("de-DE"), "en")

  // 2. Native iOS / Android locale detection
  mockPlatform = "ios"
  mockNativeModules.SettingsManager.settings = { AppleLocale: "en_US", AppleLanguages: ["en-US"] }
  assert.equal(i18n.detectDeviceLanguage(), "en")
  mockNativeModules.SettingsManager.settings = { AppleLocale: "tr_TR", AppleLanguages: ["tr-TR"] }
  assert.equal(i18n.detectDeviceLanguage(), "tr")

  mockPlatform = "android"
  mockNativeModules.I18nManager.localeIdentifier = "en_US"
  assert.equal(i18n.detectDeviceLanguage(), "en")
  mockNativeModules.I18nManager.localeIdentifier = "tr_TR"
  assert.equal(i18n.detectDeviceLanguage(), "tr")

  // 3. Preference persistence + switching
  await i18n.setLanguagePreference("en")
  assert.equal(i18n.getLanguage(), "en")
  assert.equal(i18n.getLocaleTag(), "en-US")
  assert.equal(i18n.t("Keşfet"), "Discover")
  assert.equal(i18n.t("Ayarlar"), "Settings")
  assert.equal(i18n.t("Reklam"), "Ad")
  assert.equal(i18n.t("Nerede\nbuluşacaksınız?"), "Where\nwill you meet?")
  assert.equal(i18n.t("En az 10 karakter yaz (4/10)."), "Write at least 10 characters (4/10).")
  assert.equal(i18n.t("Süre: 1 saat 30 dk"), "Duration: 1 hr 30 min")
  assert.equal(i18n.translateChildren(["En az ", 10, " karakter yaz (", 4, "/", 10, ")."], "en"), "Write at least 10 characters (4/10).")
  assert.equal(i18n.translateChildren(["Nerede", "\n", "buluşacaksınız?"], "en"), "Where\nwill you meet?")
  assert.equal(
    i18n.t("Etkinlik sahibi Onur Atabay, “Padel · 18 Aralık” etkinliğini iptal etti. Etkinlik odası kapandı."),
    "Host Onur Atabay cancelled “Padel · 18 Dec”. The event room is now closed."
  )
  assert.equal(
    i18n.t("Yeterli katılımcı olmadığı için etkinlik iptal edildi: Koşu · 18 Aralık"),
    "Event cancelled due to insufficient participants: Koşu · 18 Dec"
  )

  await i18n.setLanguagePreference("tr")
  assert.equal(i18n.getLanguage(), "tr")
  assert.equal(i18n.getLocaleTag(), "tr-TR")
  assert.equal(i18n.t("Keşfet"), "Keşfet")
  assert.equal(i18n.translateChildren(["Nerede", "\n", "buluşacaksınız?"], "tr")[0], "Nerede")

  // 4. Dictionary sanity check
  const entries = Object.entries(EN_STRINGS)
  assert.ok(entries.length >= 100, `Expected >=100 EN entries, got ${entries.length}`)
  for (const [k, v] of entries) {
    assert.ok(typeof v === "string" && v.trim().length > 0, `Empty translation for "${k}"`)
  }

  // 5. Native iOS InfoPlist & Android strings locale files
  const enLocale = JSON.parse(fs.readFileSync(path.join(root, "locales/en.json"), "utf8"))
  const trLocale = JSON.parse(fs.readFileSync(path.join(root, "locales/tr.json"), "utf8"))
  assert.deepEqual(Object.keys(enLocale.ios).sort(), Object.keys(trLocale.ios).sort())
  assert.ok(enLocale.ios.NSUserTrackingUsageDescription.length > 20)
  assert.ok(trLocale.ios.NSUserTrackingUsageDescription.length > 20)
  assert.deepEqual(Object.keys(enLocale.android), ["app_name"])
  assert.deepEqual(Object.keys(trLocale.android), ["app_name"])

  console.log(`check-i18n: OK (${entries.length} EN entries, iOS/Android auto-detect & native locales verified)`)
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})
