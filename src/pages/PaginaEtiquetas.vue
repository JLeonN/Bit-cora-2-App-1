<template>
  <div class="contenedor-tabla">
    <div class="header-etiquetas">
      <div class="encabezado-con-base-datos">
        <h2 class="titulo-tabla">Etiquetas</h2>
        <div class="acciones-encabezado-etiquetas">
          <BotonBaseDatosFaltante v-if="modoEtiquetas === 'articulos'" />
          <button v-if="modoEtiquetas === 'articulos'" type="button" class="boton-abrir-memorias" @click="abrirApartadoMemorias">
            Memorias
          </button>
        </div>
      </div>
    </div>
    <div ref="referenciaInicioPestanas" class="referencia-inicio-pestanas" aria-hidden="true"></div>
    <div
      class="contenedor-pestanas-etiquetas"
      :class="{ 'pestanas-fijas': pestanasFijas }"
      :style="{ top: `${alturaEncabezado + SEPARACION_ENCABEZADO}px` }"
    >
      <div class="pestanas-etiquetas" role="tablist" aria-label="Tamaño de etiqueta" @keydown="manejarTeclaPestanas">
        <button
          v-for="opcion in OPCIONES_TAMANOS_ETIQUETA"
          :key="opcion.id"
          :ref="(elemento) => registrarPestana(opcion.id, elemento)"
          type="button"
          role="tab"
          class="pestana-etiqueta"
          :class="{ 'pestana-activa': tamanoSeleccionado === opcion.id }"
          :aria-selected="tamanoSeleccionado === opcion.id"
          :tabindex="tamanoSeleccionado === opcion.id ? 0 : -1"
          @click="tamanoSeleccionado = opcion.id"
        >{{ opcion.nombre }}</button>
      </div>
    </div>

    <TarjetaSeccion
      ref="tarjetaAgregarRef"
      :titulo="modoEtiquetas === 'articulos' ? 'Agregar etiquetas' : 'Agregar estantes'"
      :expandida-por-defecto="false"
      :descripcion-resumen="modoEtiquetas === 'articulos' ? 'Ingresá descripción, ubicación, cantidad y, si lo tenés, código.' : 'Generá ubicaciones ordenadas por columna y nivel.'"
      :ocultar-resumen-al-expandir="true"
    >
      <template #accionEncabezado>
        <div class="selector-modo-etiquetas" role="group" aria-label="Tipo de etiquetas">
          <button
            type="button"
            class="opcion-modo-etiquetas"
            :class="{ 'opcion-activa': modoEtiquetas === 'articulos' }"
            :aria-pressed="modoEtiquetas === 'articulos'"
            :disabled="generandoDocumento"
            @click="seleccionarModoEtiquetas('articulos')"
          >Artículos</button>
          <button
            type="button"
            class="opcion-modo-etiquetas"
            :class="{ 'opcion-activa': modoEtiquetas === 'estantes' }"
            :aria-pressed="modoEtiquetas === 'estantes'"
            :disabled="generandoDocumento"
            @click="seleccionarModoEtiquetas('estantes')"
          >Estantes</button>
        </div>
        <button
          type="button"
          class="interruptor-modo-etiquetas"
          :class="{ 'modo-estantes': modoEtiquetas === 'estantes' }"
          role="switch"
          :aria-checked="modoEtiquetas === 'estantes'"
          :aria-label="`Modo de etiquetas: ${modoEtiquetas === 'articulos' ? 'artículos' : 'estantes'}. Cambiar modo`"
          :disabled="generandoDocumento"
          @click="alternarModoEtiquetas"
        >
          <span class="texto-interruptor">{{ modoEtiquetas === 'articulos' ? 'Artículos' : 'Estantes' }}</span>
          <span class="circulo-interruptor" aria-hidden="true"></span>
        </button>
      </template>
      <p v-if="modoEtiquetas === 'articulos'" class="texto-agregar-etiquetas-completo">
        Ingresá descripción, ubicación y cantidad para crear etiquetas. Si tenés código, también podés escanearlo
        para cargar más rápido y luego ajustar la descripción antes de guardar.
      </p>
      <FormularioEtiqueta
        v-if="modoEtiquetas === 'articulos'"
        ref="formularioEtiquetaRef"
        @agregar-etiqueta="agregarEtiqueta"
        @modal-abierto="manejarModalAbierto"
        @modal-cerrado="manejarModalCerrado"
      />
      <FormularioEstantes v-else @agregar-estantes="agregarEstantes" />
    </TarjetaSeccion>

    <TablaEtiquetas
      v-if="modoEtiquetas === 'articulos'"
      ref="tablaEtiquetasRef"
      :etiquetas="etiquetasVisibles"
      :configuracion="configuracionActiva"
      @editar-etiqueta="editarEtiqueta"
      @confirmar-etiqueta="confirmarEtiquetaEditada"
      @eliminar-etiqueta="eliminarEtiqueta"
      @limpiar-todo="limpiarTodo"
      @modal-abierto="manejarModalAbierto"
      @modal-cerrado="manejarModalCerrado"
    />
    <ListaEtiquetasEstantes
      v-else
      :etiquetas="listaEtiquetasEstantes"
      :configuracion="configuracionActiva"
      @actualizar-copias="actualizarCopiasEstante"
      @eliminar-estante="eliminarEstante"
      @limpiar-estantes="limpiarEstantes"
    />

    <ModalEliminar
      v-if="mostrarModalEliminar"
      :texto="`la etiqueta del artículo ${etiquetaAEliminar?.codigo || etiquetaAEliminar?.descripcion}`"
      @confirmar="confirmarEliminar"
      @cerrar="cerrarModalEliminar"
      @modal-abierto="manejarModalAbierto"
      @modal-cerrado="manejarModalCerrado"
    />

    <ModalEliminar
      v-if="mostrarModalLimpiarTodo"
      texto="todas las etiquetas"
      @confirmar="confirmarLimpiarTodo"
      @cerrar="cerrarModalLimpiarTodo"
      @modal-abierto="manejarModalAbierto"
      @modal-cerrado="manejarModalCerrado"
    />
    <ModalEliminar
      v-if="codigoEstanteAEliminar"
      :texto="`la etiqueta ${codigoEstanteAEliminar}`"
      @confirmar="confirmarEliminarEstante"
      @cerrar="codigoEstanteAEliminar = ''"
      @modal-abierto="manejarModalAbierto"
      @modal-cerrado="manejarModalCerrado"
    />
    <ModalEliminar
      v-if="mostrarModalLimpiarEstantes"
      texto="todas las etiquetas de estantes"
      @confirmar="confirmarLimpiarEstantes"
      @cerrar="mostrarModalLimpiarEstantes = false"
      @modal-abierto="manejarModalAbierto"
      @modal-cerrado="manejarModalCerrado"
    />
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { Loading, Notify } from 'quasar'
import { IconDownload, IconPrinter } from '@tabler/icons-vue'
import FormularioEtiqueta from '../components/Logica/Etiquetas/FormularioEtiqueta.vue'
import FormularioEstantes from '../components/Logica/Etiquetas/FormularioEstantes.vue'
import BotonBaseDatosFaltante from '../components/Logica/Compartidos/BotonBaseDatosFaltante.vue'
import TablaEtiquetas from '../components/Logica/Etiquetas/TablaEtiquetas.vue'
import ListaEtiquetasEstantes from '../components/Logica/Etiquetas/ListaEtiquetasEstantes.vue'
import ModalEliminar from '../components/Modales/ModalEliminar.vue'
import TarjetaSeccion from '../components/Configuracion/Tutoriales/TarjetaSeccion.vue'
import {
  UMBRAL_IR_AL_FINAL,
  desplazarAlFinalDePagina,
} from '../components/Botones/ConfiguracionBarraInferior.js'
import {
  generarDocumentoEtiquetas,
  esPlataformaWeb,
} from '../components/Logica/Etiquetas/GeneradorEtiquetasPDF.js'
import { generarDocumentoEtiquetasChicas } from '../components/Logica/Etiquetas/GeneradorEtiquetasChicasPDF.js'
import { generarDocumentoEtiquetasEstantes } from '../components/Logica/Etiquetas/GeneradorEtiquetasEstantesPDF.js'
import { obtenerEtiquetasEstantes, guardarEtiquetasEstantes, eliminarEtiquetasEstantes } from '../components/Logica/Etiquetas/AlmacenamientoEtiquetasEstantes.js'
import { configuracionEtiqueta10x15 } from '../components/Logica/Etiquetas/ConfiguracionesDeEtiquetas/ConfiguracionEtiqueta10x15.js'
import { configuracionEtiqueta5x10 } from '../components/Logica/Etiquetas/ConfiguracionesDeEtiquetas/ConfiguracionEtiqueta5x10.js'
import { configuracionEtiqueta2_5x6_7 } from '../components/Logica/Etiquetas/ConfiguracionesDeEtiquetas/ConfiguracionEtiqueta2.5x6.7.js'
import { configuracionEtiqueta5x2p5 } from '../components/Logica/Etiquetas/ConfiguracionesDeEtiquetas/ConfiguracionEtiqueta5x2p5.js'
import { TAMANO_ETIQUETA_GRANDE, TAMANO_ETIQUETA_CHICA, TAMANO_ETIQUETA_5X2P5, OPCIONES_TAMANOS_ETIQUETA } from '../components/Logica/Etiquetas/ConfiguracionesDeEtiquetas/TamanosEtiqueta.js'
import { resolverDescripcionEtiqueta, guardarDescripcionDeTamano } from '../components/Logica/Etiquetas/ResolverDescripcionEtiqueta.js'
import { compartirArchivo } from '../components/Logica/Pedidos/CompartirExcel.js'
import { inicializarBaseDatos } from '../components/BaseDeDatos/LectorExcel.js'
import { esNavegadorDeEscritorio } from '../components/Logica/Compartidos/EsNavegadorDeEscritorio.js'
import {
  obtenerArchivoCompartidoPendiente,
  limpiarArchivoCompartidoPendiente,
  leerTextoArchivoCompartido,
} from '../components/Logica/Compartidos/ServicioArchivoCompartido.js'
import {
  importarMemoriasDesdeTexto as importarMemoriasDesdeTextoServicio,
} from '../components/Logica/Etiquetas/ServicioMemoriasEtiquetas.js'
import {
  guardarEtiquetas,
  obtenerEtiquetas,
  eliminarEtiquetas,
} from '../components/BaseDeDatos/usoAlmacenamientoEtiquetas.js'
import {
  upsertMemoriaEtiqueta,
  obtenerTodasLasMemoriasPorTamano,
} from '../components/BaseDeDatos/usoAlmacenamientoMemoriaEtiquetas.js'

const router = useRouter()
const SEPARACION_ENCABEZADO = 6

const tamanoSeleccionado = ref(TAMANO_ETIQUETA_GRANDE)
const modoEtiquetas = ref('articulos')
const listaEtiquetas = ref([])
const listaEtiquetasEstantes = ref([])
const memoriasPorTamano = ref({ [TAMANO_ETIQUETA_GRANDE]: {}, [TAMANO_ETIQUETA_CHICA]: {}, [TAMANO_ETIQUETA_5X2P5]: {} })
const pestanas = {}
const referenciaInicioPestanas = ref(null)
const alturaEncabezado = ref(72)
const pestanasFijas = ref(false)
const formularioEtiquetaRef = ref(null)
const tarjetaAgregarRef = ref(null)
const tablaEtiquetasRef = ref(null)
const mostrarModalEliminar = ref(false)
const mostrarModalLimpiarTodo = ref(false)
const mostrarModalLimpiarEstantes = ref(false)
const codigoEstanteAEliminar = ref('')
const etiquetaAEliminar = ref(null)
const indiceAEliminar = ref(null)
const generandoDocumento = ref(false)
const importandoMemorias = ref(false)
const modalActivo = ref(false)

let intervaloPolling = null
let observadorEncabezado = null

const emit = defineEmits(['configurar-barra'])

function obtenerConfiguracionPorTamano(tamano) {
  const configuraciones = {
    '10x15cm': configuracionEtiqueta10x15,
    '5x10cm': configuracionEtiqueta5x10,
    '2.5x6.7cm': configuracionEtiqueta2_5x6_7,
    [TAMANO_ETIQUETA_5X2P5]: configuracionEtiqueta5x2p5,
  }
  return configuraciones[tamano] || configuracionEtiqueta10x15
}

const configuracionActiva = computed(() => obtenerConfiguracionPorTamano(tamanoSeleccionado.value))
const cantidadEtiquetasActivas = computed(() => modoEtiquetas.value === 'estantes' ? listaEtiquetasEstantes.value.length : listaEtiquetas.value.length)
const etiquetasVisibles = computed(() => listaEtiquetas.value.map((etiqueta) => {
  const codigo = String(etiqueta.codigo || '').trim().toUpperCase()
  const alterno = tamanoSeleccionado.value === TAMANO_ETIQUETA_GRANDE ? TAMANO_ETIQUETA_CHICA : TAMANO_ETIQUETA_GRANDE
  return {
    ...etiqueta,
    ...resolverDescripcionEtiqueta({
      etiqueta,
      tamano: tamanoSeleccionado.value,
      memoriaPropia: memoriasPorTamano.value[tamanoSeleccionado.value]?.[codigo],
      memoriaAlterna: memoriasPorTamano.value[alterno]?.[codigo],
    }),
  }
}))

function registrarPestana(tamano, elemento) {
  if (elemento) pestanas[tamano] = elemento
}

function actualizarEstadoPestanas() {
  const inicioPestanas = referenciaInicioPestanas.value?.getBoundingClientRect().top
  pestanasFijas.value =
    inicioPestanas !== undefined &&
    inicioPestanas <= alturaEncabezado.value + SEPARACION_ENCABEZADO
}

function actualizarAlturaEncabezado() {
  const encabezado = document.querySelector('.q-header')
  if (encabezado) {
    alturaEncabezado.value = Math.max(0, Math.ceil(encabezado.getBoundingClientRect().bottom))
  }
  actualizarEstadoPestanas()
}

function manejarTeclaPestanas(evento) {
  const indice = OPCIONES_TAMANOS_ETIQUETA.findIndex((opcion) => opcion.id === tamanoSeleccionado.value)
  let siguiente = indice
  if (evento.key === 'ArrowRight') siguiente = (indice + 1) % OPCIONES_TAMANOS_ETIQUETA.length
  else if (evento.key === 'ArrowLeft') siguiente = (indice - 1 + OPCIONES_TAMANOS_ETIQUETA.length) % OPCIONES_TAMANOS_ETIQUETA.length
  else if (evento.key === 'Home') siguiente = 0
  else if (evento.key === 'End') siguiente = OPCIONES_TAMANOS_ETIQUETA.length - 1
  else return
  evento.preventDefault()
  tamanoSeleccionado.value = OPCIONES_TAMANOS_ETIQUETA[siguiente].id
  pestanas[tamanoSeleccionado.value]?.focus()
}

async function cargarMemoriasPorTamano() {
  const memorias = await obtenerTodasLasMemoriasPorTamano()
  memoriasPorTamano.value = Object.fromEntries(
    Object.entries(memorias).map(([tamano, entradas]) => [
      tamano,
      Object.fromEntries(entradas.map((entrada) => [entrada.codigo, entrada])),
    ]),
  )
}

async function cargarEtiquetasGuardadas() {
  try {
    const etiquetasGuardadas = await obtenerEtiquetas()
    if (etiquetasGuardadas && etiquetasGuardadas.length > 0) {
      listaEtiquetas.value = etiquetasGuardadas
      console.log('[PaginaEtiquetas] Etiquetas cargadas:', etiquetasGuardadas.length)
    }
  } catch (error) {
    console.error('[PaginaEtiquetas] Error cargando etiquetas:', error)
  }
}

async function cargarEtiquetasEstantes() {
  try {
    listaEtiquetasEstantes.value = await obtenerEtiquetasEstantes()
  } catch (error) {
    console.error('[PaginaEtiquetas] Error cargando estantes:', error)
    Notify.create({ type: 'negative', message: 'No se pudieron cargar las etiquetas de estantes.', position: 'top' })
  }
}

function seleccionarModoEtiquetas(modo) {
  if (modoEtiquetas.value === modo) return
  modoEtiquetas.value = modo
  tarjetaAgregarRef.value?.abrirExpansion()
}

function alternarModoEtiquetas() {
  seleccionarModoEtiquetas(modoEtiquetas.value === 'articulos' ? 'estantes' : 'articulos')
}

function ordenarCodigosEstantes(primeraEtiqueta, segundaEtiqueta) {
  const primero = primeraEtiqueta.codigo
  const segundo = segundaEtiqueta.codigo
  const partesPrimero = /^([A-Z]+)(\d+)$/.exec(primero)
  const partesSegundo = /^([A-Z]+)(\d+)$/.exec(segundo)
  if (!partesPrimero || !partesSegundo) return primero.localeCompare(segundo, 'es', { numeric: true })
  const comparacionColumna = partesPrimero[1].localeCompare(partesSegundo[1])
  return comparacionColumna || Number(partesPrimero[2]) - Number(partesSegundo[2])
}

async function agregarEstantes(etiquetas) {
  const anteriores = listaEtiquetasEstantes.value
  const existentes = new Set(anteriores.map((etiqueta) => etiqueta.codigo))
  const nuevos = etiquetas.filter((etiqueta) => !existentes.has(etiqueta.codigo))
  if (!nuevos.length) {
    Notify.create({ type: 'info', message: 'Esas etiquetas de estantes ya están preparadas.', position: 'top' })
    return
  }
  listaEtiquetasEstantes.value = [...anteriores, ...nuevos].sort(ordenarCodigosEstantes)
  try {
    await guardarEtiquetasEstantes(listaEtiquetasEstantes.value)
    Notify.create({ type: 'positive', message: `Se agregaron ${nuevos.length} etiquetas de estantes.`, position: 'top' })
  } catch (error) {
    listaEtiquetasEstantes.value = anteriores
    console.error('[PaginaEtiquetas] Error guardando estantes:', error)
    Notify.create({ type: 'negative', message: 'No se pudieron guardar las etiquetas de estantes.', position: 'top' })
  }
}

async function actualizarCopiasEstante({ codigo, cantidad }) {
  if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > 99) return
  const anteriores = listaEtiquetasEstantes.value
  const actual = anteriores.find((etiqueta) => etiqueta.codigo === codigo)
  if (!actual || actual.cantidad === cantidad) return
  listaEtiquetasEstantes.value = anteriores.map((etiqueta) => etiqueta.codigo === codigo ? { ...etiqueta, cantidad } : etiqueta)
  try {
    await guardarEtiquetasEstantes(listaEtiquetasEstantes.value)
  } catch (error) {
    listaEtiquetasEstantes.value = anteriores
    console.error('[PaginaEtiquetas] Error actualizando copias de estante:', error)
    Notify.create({ type: 'negative', message: 'No se pudo actualizar la cantidad de copias.', position: 'top' })
  }
}

function eliminarEstante(codigo) {
  codigoEstanteAEliminar.value = codigo
}

async function confirmarEliminarEstante() {
  const anteriores = listaEtiquetasEstantes.value
  listaEtiquetasEstantes.value = anteriores.filter((etiqueta) => etiqueta.codigo !== codigoEstanteAEliminar.value)
  try {
    await guardarEtiquetasEstantes(listaEtiquetasEstantes.value)
    codigoEstanteAEliminar.value = ''
  } catch (error) {
    listaEtiquetasEstantes.value = anteriores
    console.error('[PaginaEtiquetas] Error eliminando estante:', error)
    Notify.create({ type: 'negative', message: 'No se pudo eliminar la etiqueta de estante.', position: 'top' })
  }
}

function limpiarEstantes() {
  if (listaEtiquetasEstantes.value.length) mostrarModalLimpiarEstantes.value = true
}

async function confirmarLimpiarEstantes() {
  try {
    await eliminarEtiquetasEstantes()
    listaEtiquetasEstantes.value = []
    mostrarModalLimpiarEstantes.value = false
  } catch (error) {
    console.error('[PaginaEtiquetas] Error limpiando estantes:', error)
    Notify.create({ type: 'negative', message: 'No se pudieron limpiar las etiquetas de estantes.', position: 'top' })
  }
}

async function persistirEtiquetas() {
  try {
    await guardarEtiquetas(listaEtiquetas.value)
    console.log('[PaginaEtiquetas] Etiquetas persistidas:', listaEtiquetas.value.length)
  } catch (error) {
    console.error('[PaginaEtiquetas] Error persistiendo etiquetas:', error)
    throw error
  }
}

async function verificarNuevasEtiquetas() {
  try {
    const etiquetasActuales = await obtenerEtiquetas()
    if (!etiquetasActuales) return

    const idsActuales = new Set(listaEtiquetas.value.map((etiqueta) => etiqueta.id))
    const nuevas = etiquetasActuales.filter((etiqueta) => !idsActuales.has(etiqueta.id))
    if (nuevas.length) {
      listaEtiquetas.value.push(...nuevas)
      console.log('[PaginaEtiquetas] Etiquetas nuevas desde almacenamiento:', nuevas.length)
    }
  } catch (error) {
    console.error('[PaginaEtiquetas] Error en polling:', error)
  }
}

async function guardarMemoriaDesdeEtiqueta(etiqueta, tamano = tamanoSeleccionado.value) {
  if (!etiqueta?.codigo) return
  const codigo = String(etiqueta.codigo || '').trim().toUpperCase()
  const descripcionFormateada = String(etiqueta.descripcion || '')
  const resultado = await upsertMemoriaEtiqueta({ codigo, descripcionFormateada, tamano, tamanoDescripcionPt: etiqueta.tamanoDescripcionPt })
  if (!resultado.exito) throw new Error(resultado.mensaje)
  memoriasPorTamano.value[tamano] = { ...memoriasPorTamano.value[tamano], [codigo]: resultado.entrada }
}

async function agregarEtiqueta(etiqueta) {
  const etiquetaConIdBase = {
    ...etiqueta,
    id: globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    tamano: tamanoSeleccionado.value,
    descripcionOriginal: String(etiqueta?.descripcion || ''),
    descripcionesPorTamano: { [tamanoSeleccionado.value]: String(etiqueta?.descripcion || '') },
  }
  listaEtiquetas.value.push(etiquetaConIdBase)
  const codigo = String(etiquetaConIdBase.codigo || '').trim().toUpperCase()
  if (memoriasPorTamano.value[tamanoSeleccionado.value]?.[codigo]) {
    Notify.create({
      type: 'info',
      message: `Memoria aplicada para ${etiquetaConIdBase.codigo}`,
      position: 'top',
      timeout: 1300,
    })
  }
  await persistirEtiquetas()
}

async function editarEtiqueta(etiquetaEditada) {
  const indice = listaEtiquetas.value.findIndex((e) => e.id === etiquetaEditada.id)
  if (indice !== -1) {
    const anterior = listaEtiquetas.value[indice]
    listaEtiquetas.value[indice] = {
      ...anterior,
      codigo: etiquetaEditada.codigo,
      cantidad: etiquetaEditada.cantidad,
      ubicacion: etiquetaEditada.ubicacion,
    }
    await persistirEtiquetas()
  }
}

async function confirmarEtiquetaEditada({ etiqueta, tamano, alTerminar }) {
  const etiquetaEditada = etiqueta
  const indice = listaEtiquetas.value.findIndex((e) => e.id === etiquetaEditada.id)
  if (indice < 0) {
    alTerminar(false)
    return
  }
  try {
    if (!String(etiquetaEditada.descripcion || '').trim()) throw new Error('La descripción no puede estar vacía.')
    await guardarMemoriaDesdeEtiqueta(etiquetaEditada, tamano)
    const anterior = listaEtiquetas.value[indice]
    listaEtiquetas.value[indice] = guardarDescripcionDeTamano({
      etiqueta: {
        ...anterior,
        codigo: etiquetaEditada.codigo,
        ubicacion: etiquetaEditada.ubicacion,
      },
      tamano,
      descripcion: etiquetaEditada.descripcion,
      tamanoDescripcionPt: etiquetaEditada.tamanoDescripcionPt,
    })
    await persistirEtiquetas()
    Notify.create({ type: 'positive', message: etiquetaEditada.codigo ? `Memoria guardada para ${etiquetaEditada.codigo}` : 'Etiqueta actualizada', position: 'top', timeout: 1300 })
    alTerminar(true)
  } catch (error) {
    Notify.create({ type: 'negative', message: `No se guardó la etiqueta: ${error.message}`, position: 'top', timeout: 3000 })
    alTerminar(false)
  }
}

function eliminarEtiqueta(indice) {
  etiquetaAEliminar.value = listaEtiquetas.value[indice]
  indiceAEliminar.value = indice
  mostrarModalEliminar.value = true
}

function confirmarEliminar() {
  listaEtiquetas.value.splice(indiceAEliminar.value, 1)
  persistirEtiquetas()
  cerrarModalEliminar()
}

function cerrarModalEliminar() {
  mostrarModalEliminar.value = false
  etiquetaAEliminar.value = null
  indiceAEliminar.value = null
}

function limpiarTodo() {
  if (listaEtiquetas.value.length === 0) return
  mostrarModalLimpiarTodo.value = true
}

async function confirmarLimpiarTodo() {
  listaEtiquetas.value = []
  await eliminarEtiquetas()
  cerrarModalLimpiarTodo()
}

function cerrarModalLimpiarTodo() {
  mostrarModalLimpiarTodo.value = false
}

function abrirApartadoMemorias() {
  router.push({ name: 'MemoriasEtiquetas' })
}

async function reaplicarMemoriasEnPantalla() {
  const anteriores = etiquetasVisibles.value.map((etiqueta) => etiqueta.descripcion)
  await cargarMemoriasPorTamano()
  return etiquetasVisibles.value.filter((etiqueta, indice) => etiqueta.descripcion !== anteriores[indice]).length
}

async function importarMemoriasDesdeTexto(textoJson, origenImportacion = '') {
  Loading.show({
    message: `Importando memorias (${origenImportacion || 'archivo compartido'})...`,
    spinnerColor: 'primary',
  })
  const resultado = await importarMemoriasDesdeTextoServicio({
    textoJson,
    alAplicarCambios: reaplicarMemoriasEnPantalla,
  })
  Loading.hide()

  if (!resultado.exito) {
    Notify.create({
      type: 'negative',
      message: resultado.mensaje || 'No se pudo importar las memorias.',
      position: 'top',
      timeout: 2500,
    })
    return
  }

  Notify.create({
    type: 'positive',
    message: `Importación lista (${resultado.payload.exportadoPor}): +${resultado.resumen.nuevas} nuevas, ${resultado.resumen.actualizadas} actualizadas, ${resultado.resumen.ignoradas} ignoradas, ${resultado.entradasInvalidas} inválidas, ${resultado.cantidadCambiosPantalla} aplicadas en pantalla.`,
    position: 'top',
    timeout: 3600,
  })
}

async function procesarArchivoCompartidoPendiente() {
  if (importandoMemorias.value) return
  const pendiente = await obtenerArchivoCompartidoPendiente()
  if (!pendiente?.uri) return

  importandoMemorias.value = true
  try {
    const textoJson = await leerTextoArchivoCompartido(pendiente.uri)
    if (!textoJson) {
      Notify.create({
        type: 'negative',
        message: 'No se pudo leer el archivo compartido para importar memorias.',
        position: 'top',
        timeout: 2600,
      })
      return
    }
    await importarMemoriasDesdeTexto(textoJson, pendiente.nombre || 'archivo compartido')
  } catch (error) {
    console.error('[PaginaEtiquetas] Error importando archivo compartido pendiente:', error)
    Loading.hide()
    Notify.create({
      type: 'negative',
      message: 'Falló la importación automática del archivo compartido.',
      position: 'top',
      timeout: 2600,
    })
  } finally {
    await limpiarArchivoCompartidoPendiente()
    importandoMemorias.value = false
  }
}

async function generarPDF(destino = 'descargar') {
  if (cantidadEtiquetasActivas.value === 0 || generandoDocumento.value) return
  if (destino === 'imprimir' && !esNavegadorDeEscritorio()) return

  try {
    generandoDocumento.value = true
    Loading.show({
      message: destino === 'imprimir' ? 'Preparando etiquetas para imprimir...' : 'Generando documento PDF...',
      spinnerColor: 'primary',
    })

    const configuracion = configuracionActiva.value
    let resultado
    if (modoEtiquetas.value === 'estantes') {
      resultado = await generarDocumentoEtiquetasEstantes(listaEtiquetasEstantes.value, configuracion, destino)
    } else {
      const etiquetasParaPDF =
        tablaEtiquetasRef.value?.obtenerEtiquetasOrdenadas?.() || [...etiquetasVisibles.value]
      for (const etiqueta of etiquetasParaPDF) {
        if (tamanoSeleccionado.value === TAMANO_ETIQUETA_GRANDE || etiqueta.memoriaActiva) {
          await guardarMemoriaDesdeEtiqueta(etiqueta)
        }
      }
      resultado = tamanoSeleccionado.value === TAMANO_ETIQUETA_5X2P5 || tamanoSeleccionado.value === TAMANO_ETIQUETA_CHICA
        ? await generarDocumentoEtiquetasChicas(etiquetasParaPDF, configuracion, destino)
        : await generarDocumentoEtiquetas(etiquetasParaPDF, configuracion, destino)
    }

    Loading.hide()
    if (!resultado.exito) {
      throw new Error(resultado.mensaje)
    }

    if (esPlataformaWeb()) {
      Notify.create({
        type: 'positive',
        message: destino === 'imprimir' ? 'Diálogo de impresión abierto' : 'Documento PDF descargado correctamente',
        position: 'top',
        timeout: 2000,
      })
      return
    }

    const compartido = await compartirArchivo(resultado.rutaArchivo, resultado.nombreArchivo, {
      titulo: 'Etiquetas PDF',
      texto: `Etiquetas generadas: ${resultado.nombreArchivo}`,
    })

    if (compartido) {
      Notify.create({
        type: 'positive',
        message: 'Documento generado y compartido correctamente',
        position: 'top',
        timeout: 2000,
      })
    }
  } catch (error) {
    console.error('[PaginaEtiquetas] Error generando PDF:', error)
    Loading.hide()
    Notify.create({
      type: 'negative',
      message: `Error: ${error.message}`,
      position: 'top',
      timeout: 3000,
    })
  } finally {
    generandoDocumento.value = false
  }
}

const configuracionBarra = computed(() => ({
  mostrarAtras: true,
  mostrarInicio: true,
  mostrarAgregar: false,
  mostrarIrAlFinal: cantidadEtiquetasActivas.value > UMBRAL_IR_AL_FINAL,
  tituloIrAlFinal: 'Ir al final de las etiquetas',
  mostrarEnviar: !esPlataformaWeb() && cantidadEtiquetasActivas.value > 0,
  puedeEnviar: cantidadEtiquetasActivas.value > 0,
  botonesPersonalizados: esPlataformaWeb()
    ? [
        {
          accion: 'descargar-pdf-etiquetas',
          icono: IconDownload,
          titulo: 'Descargar PDF',
          desactivado: cantidadEtiquetasActivas.value === 0 || generandoDocumento.value,
          claseCSS: '',
        },
        ...(cantidadEtiquetasActivas.value > 0 && esNavegadorDeEscritorio() ? [{
          accion: 'imprimir-etiquetas',
          icono: IconPrinter,
          titulo: 'Imprimir etiquetas',
          desactivado: generandoDocumento.value,
          claseCSS: '',
        }] : []),
      ]
    : [],
  modalActivo: modalActivo.value,
}))

const metodosParaBarra = {
  onEnviar: () => generarPDF(),
  onAgregar: () => {},
  onIrAlFinal: () => desplazarAlFinalDePagina(),
  onAccionPersonalizada: (accion) => {
    if (accion === 'descargar-pdf-etiquetas') {
      generarPDF()
    } else if (accion === 'imprimir-etiquetas') {
      generarPDF('imprimir')
    }
  },
  onAtrasNativo: () => cerrarPasoAtrasNativo(),
}

const manejarModalAbierto = () => {
  modalActivo.value = true
}

const manejarModalCerrado = () => {
  modalActivo.value = false
}

function cerrarPasoAtrasNativo() {
  if (formularioEtiquetaRef.value?.cerrarPasoAtrasNativo?.()) {
    modalActivo.value = false
    return true
  }
  if (tablaEtiquetasRef.value?.cerrarPasoAtrasNativo?.()) {
    modalActivo.value = false
    return true
  }
  if (mostrarModalEliminar.value) {
    cerrarModalEliminar()
    modalActivo.value = false
    return true
  }
  if (mostrarModalLimpiarTodo.value) {
    cerrarModalLimpiarTodo()
    modalActivo.value = false
    return true
  }
  if (codigoEstanteAEliminar.value) {
    codigoEstanteAEliminar.value = ''
    modalActivo.value = false
    return true
  }
  if (mostrarModalLimpiarEstantes.value) {
    mostrarModalLimpiarEstantes.value = false
    modalActivo.value = false
    return true
  }
  return false
}

onMounted(async () => {
  actualizarAlturaEncabezado()
  const encabezado = document.querySelector('.q-header')
  if (encabezado && typeof ResizeObserver !== 'undefined') {
    observadorEncabezado = new ResizeObserver(actualizarAlturaEncabezado)
    observadorEncabezado.observe(encabezado)
  }
  window.addEventListener('scroll', actualizarEstadoPestanas, { passive: true })
  window.addEventListener('resize', actualizarAlturaEncabezado)

  await inicializarBaseDatos()
  await cargarEtiquetasGuardadas()
  await cargarEtiquetasEstantes()
  await cargarMemoriasPorTamano()
  await procesarArchivoCompartidoPendiente()

  emit('configurar-barra', configuracionBarra.value, metodosParaBarra)

  intervaloPolling = setInterval(() => {
    verificarNuevasEtiquetas()
  }, 2000)
})

onUnmounted(() => {
  observadorEncabezado?.disconnect()
  window.removeEventListener('scroll', actualizarEstadoPestanas)
  window.removeEventListener('resize', actualizarAlturaEncabezado)
  if (intervaloPolling) {
    clearInterval(intervaloPolling)
  }

  emit(
    'configurar-barra',
    {
      mostrarAtras: false,
      mostrarInicio: false,
      mostrarAgregar: false,
      mostrarEnviar: false,
      puedeEnviar: false,
      botonesPersonalizados: [],
      modalActivo: false,
    },
    null,
  )
})

watch(
  () => [cantidadEtiquetasActivas.value, generandoDocumento.value, tamanoSeleccionado.value, modoEtiquetas.value],
  () => {
    emit('configurar-barra', configuracionBarra.value, metodosParaBarra)
  },
  { deep: true },
)

watch(
  () => modalActivo.value,
  () => {
    emit('configurar-barra', configuracionBarra.value, metodosParaBarra)
  },
)
</script>

<style scoped>
.contenedor-tabla {
  padding: 1rem;
  padding-bottom: 120px;
}
.header-etiquetas {
  background-color: var(--color-superficie);
  padding: 1.5rem;
  padding-bottom: 0;
  border-radius: 12px 12px 0 0;
  border: 1px solid var(--color-borde);
  border-bottom: 0;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}
.referencia-inicio-pestanas {
  height: 0;
}
.contenedor-pestanas-etiquetas {
  position: sticky;
  z-index: 110;
  padding: 1rem 1.5rem 1.5rem;
  margin-bottom: 1.5rem;
  background-color: var(--color-superficie);
  border: 1px solid var(--color-borde);
  border-top-color: transparent;
  border-radius: 0 0 12px 12px;
  transition: padding 240ms ease, border-color 240ms ease, border-radius 240ms ease, box-shadow 240ms ease;
}
.contenedor-pestanas-etiquetas.pestanas-fijas {
  padding: 0.35rem;
  border-color: var(--color-acento);
  border-radius: 12px;
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--color-acento) 35%, transparent), 0 4px 18px color-mix(in srgb, var(--color-acento) 30%, transparent);
}
.header-etiquetas .encabezado-con-base-datos {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  gap: 0.5rem;
  margin-bottom: 0;
}
.header-etiquetas .encabezado-con-base-datos::before {
  width: 0;
}
.acciones-encabezado-etiquetas {
  display: flex;
  align-items: center;
  justify-self: end;
  gap: 0.4rem;
  flex-shrink: 0;
}
.titulo-tabla {
  text-align: center;
  color: var(--color-primario);
  font-size: 2rem;
  font-weight: bold;
  margin: 0;
}
.pestanas-etiquetas {
  display: flex;
  width: 100%;
  border-bottom: 2px solid var(--color-borde);
  overflow-x: auto;
  scrollbar-width: none;
  -webkit-overflow-scrolling: touch;
}
.pestanas-etiquetas::-webkit-scrollbar {
  display: none;
}
.pestana-etiqueta {
  flex: 1;
  min-width: 100px;
  padding: 0.65rem 0.35rem;
  border: 1px solid var(--color-borde);
  border-bottom: 0;
  border-radius: 8px 8px 0 0;
  background: var(--color-fondo);
  color: var(--color-texto-secundario);
  cursor: pointer;
  font-weight: 600;
}
.pestana-activa {
  background: var(--color-superficie);
  color: var(--color-primario);
  border-color: var(--color-primario);
}
.pestana-etiqueta:focus-visible {
  outline: 2px solid var(--color-primario);
  outline-offset: 2px;
}
.boton-abrir-memorias {
  border: 1px solid var(--color-borde);
  background: var(--color-fondo);
  color: var(--color-texto-principal);
  border-radius: 8px;
  min-height: 36px;
  padding: 0.35rem 0.6rem;
  font-size: 0.82rem;
  font-weight: 600;
  cursor: pointer;
  transition: filter 0.2s ease;
}
.boton-abrir-memorias:focus-visible {
  outline: 2px solid var(--color-primario);
  outline-offset: 2px;
}
.texto-agregar-etiquetas-completo {
  margin: 0 0 0.8rem 0;
  color: var(--color-texto-secundario);
  font-size: 0.92rem;
  line-height: 1.4;
}
.boton-abrir-memorias:hover {
  filter: brightness(1.1);
}
.selector-modo-etiquetas {
  display: none;
  align-items: center;
  padding: 3px;
  border: 1px solid var(--color-borde);
  border-radius: 999px;
  background: var(--color-fondo);
}
.opcion-modo-etiquetas {
  min-height: 30px;
  padding: 0 12px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--color-texto-secundario);
  font-size: 0.75rem;
  font-weight: 700;
  cursor: pointer;
  transition: background-color 0.22s ease, color 0.22s ease;
}
.opcion-modo-etiquetas.opcion-activa {
  background: var(--color-primario);
  color: var(--color-texto-principal);
}
.opcion-modo-etiquetas:focus-visible {
  outline: 2px solid var(--color-primario);
  outline-offset: 2px;
}
.opcion-modo-etiquetas:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
.interruptor-modo-etiquetas {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  width: 100px;
  height: 34px;
  padding: 0 9px 0 30px;
  border: 1px solid var(--color-borde);
  border-radius: 999px;
  background: var(--color-fondo);
  color: var(--color-texto-principal);
  font-size: 0.75rem;
  font-weight: 700;
  cursor: pointer;
  transition: background-color 0.2s ease;
}
.interruptor-modo-etiquetas.modo-estantes {
  justify-content: flex-start;
  padding: 0 30px 0 9px;
  border-color: var(--color-primario);
  background: var(--color-primario);
}
.circulo-interruptor {
  position: absolute;
  left: 4px;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--color-texto-principal);
  transition: left 0.2s ease;
}
.modo-estantes .circulo-interruptor {
  left: calc(100% - 28px);
}
.interruptor-modo-etiquetas:focus-visible {
  outline: 2px solid var(--color-primario);
  outline-offset: 2px;
}
.interruptor-modo-etiquetas:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
@media (min-width: 600px) {
  .selector-modo-etiquetas {
    display: flex;
  }
  .interruptor-modo-etiquetas {
    display: none;
  }
}
@media (max-width: 600px) {
  .contenedor-tabla {
    padding: 0.75rem;
  }
  .header-etiquetas {
    padding: 1rem;
    padding-bottom: 0;
  }
  .contenedor-pestanas-etiquetas {
    padding: 1rem;
  }
  .titulo-tabla {
    font-size: 1.5rem;
  }
}
@media (max-width: 520px) {
  .header-etiquetas .encabezado-con-base-datos {
    display: flex;
    justify-content: space-between;
  }
  .header-etiquetas .encabezado-con-base-datos::before {
    display: none;
  }
  .header-etiquetas .titulo-tabla {
    text-align: left;
  }
}
@media (prefers-reduced-motion: reduce) {
  .contenedor-pestanas-etiquetas,
  .opcion-modo-etiquetas {
    transition: none;
  }
}
</style>
