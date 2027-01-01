<template>
  <div class="codigo-barra-consulta">
    <button type="button" class="boton-desplegar" :aria-expanded="desplegado" aria-controls="panel-codigo-barra" @click="desplegado = !desplegado">
      {{ desplegado ? 'Ocultar código de barras' : 'Mostrar código de barras' }}
    </button>
    <div v-if="desplegado" id="panel-codigo-barra" class="panel-codigo-barra">
      <p v-if="!codigoCompatible || errorGeneracion" class="aviso-codigo" role="alert">No se puede generar un código de barras válido para este artículo.</p>
      <template v-else>
        <div class="papel-codigo" :style="{ width: `${anchoCodigo}px` }">
          <svg ref="codigoSvg" class="imagen-codigo" role="img" :aria-label="`Código de barras de ${codigo}`" />
        </div>
        <p class="numero-codigo">{{ codigo }}</p>
        <div class="controles-ancho">
          <button type="button" aria-label="Achicar código de barras" :disabled="anchoCodigo <= ANCHO_MINIMO" @click="ajustarAncho(-1)">−</button>
          <button type="button" aria-label="Agrandar código de barras" :disabled="anchoCodigo >= ANCHO_MAXIMO" @click="ajustarAncho(1)">+</button>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { Preferences } from '@capacitor/preferences'
import { usarCodigoBarraEtiqueta } from '../Etiquetas/UsoCodigoBarraEtiqueta.js'

const props = defineProps({ codigo: { type: String, required: true } })
const CLAVE_ANCHO_CODIGO = 'ancho_codigo_barra_consulta'
const ANCHO_MINIMO = 160
const ANCHO_MAXIMO = 900
const PASO_ANCHO = 40
const desplegado = ref(false)
const anchoCodigo = ref(320)
const codigoSvg = ref(null)
const errorGeneracion = ref(false)
const codigoCompatible = computed(() => /^[A-Z0-9.$/+% -]+$/.test(props.codigo))
const { renderizarCodigoBarraSvgVectorial } = usarCodigoBarraEtiqueta()

watch([desplegado, () => props.codigo], async () => {
  errorGeneracion.value = false
  if (!desplegado.value || !codigoCompatible.value) return
  await nextTick()
  if (codigoSvg.value) errorGeneracion.value = !renderizarCodigoBarraSvgVectorial(codigoSvg.value, props.codigo)
})

async function ajustarAncho(direccion) {
  anchoCodigo.value = Math.max(ANCHO_MINIMO, Math.min(ANCHO_MAXIMO, anchoCodigo.value + direccion * PASO_ANCHO))
  try {
    await Preferences.set({ key: CLAVE_ANCHO_CODIGO, value: String(anchoCodigo.value) })
  } catch (error) {
    console.error('No se pudo guardar el ancho del código de barras:', error)
  }
}

onMounted(async () => {
  try {
    const { value } = await Preferences.get({ key: CLAVE_ANCHO_CODIGO })
    const anchoGuardado = Number(value)
    if (value !== null && Number.isFinite(anchoGuardado)) anchoCodigo.value = Math.max(ANCHO_MINIMO, Math.min(ANCHO_MAXIMO, anchoGuardado))
  } catch (error) {
    console.error('No se pudo recuperar el ancho del código de barras:', error)
  }
})
</script>

<style scoped>
.codigo-barra-consulta { margin-top: 0.75rem; min-width: 0; }
.boton-desplegar { width: 100%; min-height: 44px; padding: 0.7rem; border: 1px solid var(--color-borde); border-radius: 8px; background: var(--color-fondo); color: var(--color-texto-principal); font-weight: 600; cursor: pointer; }
.boton-desplegar:hover, .boton-desplegar:focus-visible { border-color: var(--color-primario); }
.panel-codigo-barra { display: flex; flex-direction: column; align-items: center; gap: 0.5rem; min-width: 0; padding-top: 0.75rem; }
.papel-codigo { box-sizing: border-box; max-width: 100%; padding: 10px 16px; background: var(--color-papel-etiqueta); }
.imagen-codigo { display: block; width: 100%; height: 70px; }
.numero-codigo { max-width: 100%; margin: 0; color: var(--color-texto-principal); overflow-wrap: anywhere; text-align: center; }
.controles-ancho { display: flex; gap: 0.5rem; }
.controles-ancho button { width: 48px; min-height: 44px; border: 1px solid var(--color-borde); border-radius: 8px; background: var(--color-fondo); color: var(--color-texto-principal); font-size: 1.3rem; cursor: pointer; }
.controles-ancho button:disabled { opacity: 0.55; cursor: not-allowed; }
.aviso-codigo { margin: 0; color: var(--color-error); text-align: center; }
</style>
