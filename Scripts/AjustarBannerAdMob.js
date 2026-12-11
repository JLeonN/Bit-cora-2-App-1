import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..')
const directorioAdMob = join(raiz, 'node_modules', '@capacitor-community', 'admob')
const version = JSON.parse(readFileSync(join(directorioAdMob, 'package.json'), 'utf8')).version
const archivo = join(directorioAdMob, 'android', 'src', 'main', 'java', 'com', 'getcapacitor', 'community', 'admob', 'banner', 'BannerExecutor.java')

if (version !== '7.2.0') {
  throw new Error(`Revisar el ajuste del banner antes de usar AdMob ${version}`)
}

let contenido = readFileSync(archivo, 'utf8')
const reemplazos = [
  [
    'mAdViewLayoutParams.gravity = Gravity.BOTTOM;',
    'mAdViewLayoutParams.gravity = Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL;',
  ],
  [
    'if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.VANILLA_ICE_CREAM) {',
    'if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.VANILLA_ICE_CREAM && "TOP_CENTER".equals(adOptions.position)) {',
  ],
]

for (const [original, ajustado] of reemplazos) {
  if (contenido.includes(ajustado)) continue
  if (contenido.split(original).length !== 2) {
    throw new Error('No se pudo aplicar el ajuste del banner: cambió el código de AdMob')
  }
  contenido = contenido.replace(original, ajustado)
}

writeFileSync(archivo, contenido, 'utf8')
