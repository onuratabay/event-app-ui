import * as Clipboard from "expo-clipboard"
import { showAlert } from "../components/AppDialog"
import * as ImagePicker from "expo-image-picker"

const MAX_BASE64_BYTES = 5 * 1024 * 1024 // Backend enforces 5 MB decoded image limit.

export async function selectPhoto(camera = false): Promise<string | null> {
  try {
    if (camera) {
      const permission = await ImagePicker.requestCameraPermissionsAsync()
      if (!permission.granted) {
        showAlert(
          "Kamera izni gerekli",
          "Fotoğraf çekmek için Ayarlar’dan kamera iznini açabilirsin.",
        )
        return null
      }
    }
    const result = await (
      camera
        ? ImagePicker.launchCameraAsync
        : ImagePicker.launchImageLibraryAsync
    )({ mediaTypes: ["images"], allowsEditing: true, quality: 0.65, base64: true })
    if (result.canceled) return null
    const asset = result.assets?.[0]
    if (!asset?.base64) throw new Error("Fotoğraf okunamadı")
    const estimatedBytes = Math.floor((asset.base64.length * 3) / 4)
    if (estimatedBytes > MAX_BASE64_BYTES) {
      showAlert("Fotoğraf çok büyük", "Lütfen 5 MB’dan daha küçük bir fotoğraf seç.")
      return null
    }
    const mime = asset.mimeType && /^image\/(jpeg|jpg|png|webp)$/i.test(asset.mimeType)
      ? asset.mimeType.toLowerCase().replace("image/jpg", "image/jpeg")
      : "image/jpeg"
    return `data:${mime};base64,${asset.base64}`
  } catch {
    showAlert("Fotoğraf eklenemedi", "Lütfen tekrar dene.")
    return null
  }
}

export async function copyEvent(url: string) {
  await Clipboard.setStringAsync(url)
}
