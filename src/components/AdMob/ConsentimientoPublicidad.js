import { ref } from 'vue'
import { Capacitor } from '@capacitor/core'
import { AdMob } from '@capacitor-community/admob'

export const opcionesPrivacidadRequeridas = ref(false)
let solicitudConsentimiento = null

export function prepararConsentimientoPublicidad() {
  if (Capacitor.getPlatform() === 'web') return Promise.resolve(false)
  if (!solicitudConsentimiento) {
    solicitudConsentimiento = (async () => {
      try {
        await AdMob.requestConsentInfo()
        const informacion = await AdMob.showConsentForm()
        opcionesPrivacidadRequeridas.value =
          informacion.privacyOptionsRequirementStatus === 'REQUIRED'
        return informacion.canRequestAds
      } catch (error) {
        console.error('[AdMob] No se pudo comprobar el consentimiento:', error)
        solicitudConsentimiento = null
        return false
      }
    })()
  }
  return solicitudConsentimiento
}

export async function abrirOpcionesPrivacidad() {
  await AdMob.showPrivacyOptionsForm()
}
