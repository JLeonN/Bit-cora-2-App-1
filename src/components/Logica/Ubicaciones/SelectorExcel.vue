<template>
  <div class="contenedor-selector-excel">
    <!-- Botón principal de selección -->
    <button
      type="button"
      class="boton-selector-principal"
      :class="{
        'boton-cargando': estaCargando,
        'boton-exito': estadoCarga === 'cargado',
        'boton-error': estadoCarga === 'error',
      }"
      :disabled="estaCargando"
      @click="abrirSelectorArchivo"
    >
      <!-- Icono según estado -->
      <IconFolderOpen v-if="estadoCarga === 'no-cargado' && !estaCargando" :size="20" />
      <IconLoader2 v-if="estaCargando" :size="20" class="icono-girando" />
      <IconDatabaseX v-if="estadoCarga === 'error'" :size="20" />
      <!-- Texto del botón -->
      <span>{{ textoBoton }}</span>
    </button>

    <!-- Información del archivo cargado -->
    <div class="info-archivo-cargado" v-if="estadoCarga === 'cargado' && informacionArchivo">
      <div class="tarjeta-archivo">
        <div class="encabezado-archivo">
          <div class="icono-archivo">
            <IconFileSpreadsheet :size="24" />
          </div>
          <div class="acciones-archivo">
            <button
              type="button"
              class="boton-cambiar-archivo"
              @click="abrirSelectorArchivo"
              title="Cambiar archivo"
              aria-label="Cambiar archivo"
            >
              <IconRefresh :size="16" />
            </button>
            <button
              type="button"
              class="boton-limpiar-archivo"
              @click="limpiarBaseDatos"
              title="Limpiar base de datos"
              aria-label="Limpiar base de datos"
            >
              <IconTrash :size="16" />
            </button>
          </div>
        </div>
        <div class="detalles-archivo">
          <h4 class="nombre-archivo">{{ informacionArchivo.nombre }}</h4>
          <p class="estadisticas-archivo">
            {{ cantidadArticulos }} artículos • {{ tamanoArchivo }} KB
          </p>
          <p v-if="fechaCargaFormateada" class="estadisticas-archivo fecha-carga-archivo">
            <span>Cargado: {{ fechaCargaFormateada.fecha }}</span>
            <span>{{ fechaCargaFormateada.hora }}</span>
          </p>
          <p v-else class="estadisticas-archivo">Fecha de carga no disponible</p>
          <p class="estado-archivo">Base de datos lista para búsqueda</p>
        </div>
      </div>
    </div>

    <!-- Estado de carga -->
    <div class="estado-carga" v-if="estaCargando">
      <div class="barra-progreso">
        <div class="progreso-animado"></div>
      </div>
      <p class="texto-carga">{{ mensajeCarga }}</p>
    </div>

    <!-- Mensaje de error -->
    <div class="mensaje-error-selector" v-if="estadoCarga === 'error' && mensajeError">
      <div class="contenido-error">
        <IconAlertTriangle :size="20" />
        <div class="texto-error-selector">
          <h4>Error al cargar archivo</h4>
          <p>{{ mensajeError }}</p>
        </div>
      </div>
      <div class="botones-error">
        <button
          v-if="hayExcelCompartidoPendiente"
          type="button"
          class="boton-reintentar-selector"
          @click="reintentarExcelCompartido"
        >
          <IconRefresh :size="16" />
          Reintentar Excel recibido
        </button>
        <button type="button" class="boton-reintentar-selector" @click="abrirSelectorArchivo">
          <IconRefresh :size="16" />
          Seleccionar otro archivo
        </button>
        <button
          v-if="hayExcelCompartidoPendiente"
          type="button"
          class="boton-reintentar-selector"
          @click="descartarExcelCompartido"
        >
          Descartar Excel recibido
        </button>
      </div>
    </div>

    <!-- Formato del archivo maestro -->
    <div class="ayuda-inicial" v-if="(estadoCarga === 'no-cargado' || estadoCarga === 'cargado') && !estaCargando">
      <div class="contenido-ayuda">
        <IconInfoCircle :size="20" />
        <div class="texto-ayuda">
          <h4>{{ estadoCarga === 'cargado' ? 'Formato del Excel maestro' : 'Selecciona tu archivo Excel' }}</h4>
          <p>Busca y selecciona el archivo con estructura exacta de columnas.</p>
          <ul class="lista-formatos">
            <li>Formatos soportados: .xlsx, .xls</li>
            <li>Columna A: Código del artículo</li>
            <li>Columna B: Descripción del artículo</li>
            <li>Columna C: Ubicación</li>
            <li>Columna D: Stock</li>
          </ul>
        </div>
      </div>
    </div>

    <!-- Preview de datos (solo en desarrollo) -->
    <div class="preview-datos" v-if="mostrarPreview && estadoCarga === 'cargado'">
      <details>
        <summary>Preview de datos cargados</summary>
        <div class="tabla-preview">
          <table>
            <thead>
              <tr>
                <th>Código</th>
                <th>Nombre</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(articulo, index) in previewArticulos" :key="index">
                <td>{{ articulo.codigo }}</td>
                <td>{{ articulo.nombre }}</td>
              </tr>
            </tbody>
          </table>
          <p v-if="cantidadArticulos > 5" class="nota-preview">
            Mostrando 5 de {{ cantidadArticulos }} artículos
          </p>
        </div>
      </details>
    </div>

    <!-- Modal confirmar limpieza -->
    <ModalEliminar
      v-if="mostrarModalEliminar"
      texto="la base de datos cargada"
      @confirmar="confirmarLimpieza"
      @cerrar="cerrarModal"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import {
  IconFolderOpen,
  IconLoader2,
  IconDatabaseX,
  IconFileSpreadsheet,
  IconRefresh,
  IconTrash,
  IconAlertTriangle,
  IconInfoCircle,
} from '@tabler/icons-vue'
import {
  cargarArticulosDesdeExcel,
  cargarArticulosDesdeExcelCompartido,
  obtenerEstadoCarga,
  obtenerInformacionArchivo,
  obtenerArticulosCargados,
  reiniciarBaseDatos,
  inicializarBaseDatos,
} from '../../BaseDeDatos/LectorExcel.js'
import ModalEliminar from '../../Modales/ModalEliminar.vue'
import {
  esArchivoExcel,
  obtenerArchivoCompartidoPendiente,
  limpiarArchivoCompartidoPendiente,
  leerArchivoCompartidoComoBase64,
} from '../Compartidos/ServicioArchivoCompartido.js'

// --- PROPS ---
const props = defineProps({
  mostrarPreview: {
    type: Boolean,
    default: false, // Solo para desarrollo
  },
  identificadorArchivoCompartido: {
    type: String,
    default: '',
  },
})

// --- ESTADO REACTIVO ---
const estaCargando = ref(false)
const estadoCarga = ref('no-cargado')
const mensajeError = ref('')
const cantidadArticulos = ref(0)
const informacionArchivo = ref(null)
const mensajeCarga = ref('')
const mostrarModalEliminar = ref(false)
const hayExcelCompartidoPendiente = ref(false)

// --- EMITS ---
const emit = defineEmits([
  'base-datos-cargada',
  'error-carga',
  'base-datos-limpia',
  'archivo-compartido-finalizado',
])

// --- COMPUTED ---
const textoBoton = computed(() => {
  switch (estadoCarga.value) {
    case 'no-cargado':
      return 'Seleccionar archivo Excel'
    case 'cargando':
      return 'Procesando archivo...'
    case 'cargado':
      return `✓ ${cantidadArticulos.value} artículos cargados`
    case 'error':
      return 'Seleccionar archivo Excel'
    default:
      return 'Seleccionar archivo Excel'
  }
})

const fechaCargaFormateada = computed(() => {
  const fecha = informacionArchivo.value?.fechaCargaExcel
  if (!fecha || Number.isNaN(new Date(fecha).getTime())) return null
  const fechaCarga = new Date(fecha)
  return {
    fecha: new Intl.DateTimeFormat('es-UY', { dateStyle: 'medium' }).format(fechaCarga),
    hora: new Intl.DateTimeFormat('es-UY', { timeStyle: 'short' }).format(fechaCarga),
  }
})

const tamanoArchivo = computed(() => {
  if (!informacionArchivo.value?.tamano) return '0'
  return (informacionArchivo.value.tamano / 1024).toFixed(1)
})

const previewArticulos = computed(() => {
  const articulos = obtenerArticulosCargados()
  return articulos.slice(0, 5) // Solo primeros 5
})

// --- FUNCIONES ---
async function abrirSelectorArchivo() {
  try {
    estaCargando.value = true
    estadoCarga.value = 'cargando'
    mensajeError.value = ''

    // Actualizar mensajes de carga progresivamente
    mensajeCarga.value = 'Abriendo selector de archivos...'
    await new Promise((resolve) => setTimeout(resolve, 100))

    console.log('[SelectorExcel] Iniciando selección de archivo...')

    const resultado = await cargarArticulosDesdeExcel()

    if (resultado.exito) {
      mensajeCarga.value = 'Procesando datos...'
      await new Promise((resolve) => setTimeout(resolve, 200))

      estadoCarga.value = 'cargado'
      cantidadArticulos.value = resultado.cantidad || 0
      informacionArchivo.value = resultado.archivo || null

      console.log(`[SelectorExcel] Carga exitosa:`, {
        cantidad: cantidadArticulos.value,
        archivo: informacionArchivo.value?.nombre,
      })

      emit('base-datos-cargada', {
        cantidad: cantidadArticulos.value,
        mensaje: resultado.mensaje,
        archivo: informacionArchivo.value,
      })
    } else {
      estadoCarga.value = 'error'
      mensajeError.value = resultado.mensaje || 'Error desconocido'

      console.error(`[SelectorExcel] Error en carga:`, resultado.mensaje)

      emit('error-carga', resultado.mensaje)
    }
  } catch (error) {
    console.error('[SelectorExcel] Error inesperado:', error)
    estadoCarga.value = 'error'
    mensajeError.value = `Error inesperado: ${error.message}`
    emit('error-carga', 'Error inesperado')
  } finally {
    estaCargando.value = false
    mensajeCarga.value = ''
  }
}

function limpiarBaseDatos() {
  mostrarModalEliminar.value = true
}

async function confirmarLimpieza() {
  await reiniciarBaseDatos() // ** AHORA ES ASYNC **
  actualizarEstado()
  emit('base-datos-limpia')
  console.log('[SelectorExcel] Base de datos limpiada')
  mostrarModalEliminar.value = false
}

function cerrarModal() {
  mostrarModalEliminar.value = false
}

function actualizarEstado() {
  const estado = obtenerEstadoCarga()
  estadoCarga.value = estado.estado
  cantidadArticulos.value = estado.cantidad
  informacionArchivo.value = estado.archivo || obtenerInformacionArchivo()

  console.log(`[SelectorExcel] Estado actualizado:`, {
    estado: estado.estado,
    cantidad: estado.cantidad,
    archivo: informacionArchivo.value?.nombre,
  })
}

async function cargarExcelCompartidoPendiente(identificadorAutorizado) {
  if (!identificadorAutorizado) return false
  const pendiente = await obtenerArchivoCompartidoPendiente()
  if (
    !pendiente?.uri ||
    pendiente.identificador !== identificadorAutorizado ||
    !esArchivoExcel(pendiente.nombre, pendiente.tipo)
  ) {
    emit('archivo-compartido-finalizado', {
      identificador: identificadorAutorizado,
      resultado: 'noDisponible',
    })
    return false
  }

  hayExcelCompartidoPendiente.value = true
  let cargaExitosa = false
  try {
    estaCargando.value = true
    estadoCarga.value = 'cargando'
    mensajeError.value = ''
    mensajeCarga.value = 'Cargando Excel recibido...'
    const base64 = await leerArchivoCompartidoComoBase64(pendiente.uri)
    const resultado = await cargarArticulosDesdeExcelCompartido({
      nombre: pendiente.nombre,
      tipo: pendiente.tipo,
      base64,
    })
    if (!resultado.exito) {
      estadoCarga.value = 'error'
      mensajeError.value = resultado.mensaje || 'No se pudo cargar el Excel recibido'
      emit('error-carga', mensajeError.value)
      return true
    }

    estadoCarga.value = 'cargado'
    cantidadArticulos.value = resultado.cantidad || 0
    informacionArchivo.value = resultado.archivo || null
    emit('base-datos-cargada', {
      cantidad: cantidadArticulos.value,
      mensaje: resultado.mensaje,
      archivo: informacionArchivo.value,
    })
    cargaExitosa = true
    return true
  } catch (error) {
    console.error('[SelectorExcel] Error cargando Excel compartido:', error)
    estadoCarga.value = 'error'
    mensajeError.value = 'No se pudo leer el Excel recibido. Intentá nuevamente.'
    emit('error-carga', mensajeError.value)
    return true
  } finally {
    if (cargaExitosa) {
      const resultadoLimpieza = await limpiarArchivoCompartidoPendiente(identificadorAutorizado)
      if (resultadoLimpieza?.exito) {
        hayExcelCompartidoPendiente.value = false
        emit('archivo-compartido-finalizado', {
          identificador: identificadorAutorizado,
          resultado: 'cargado',
        })
      }
    }
    estaCargando.value = false
    mensajeCarga.value = ''
  }
}

function reintentarExcelCompartido() {
  return cargarExcelCompartidoPendiente(props.identificadorArchivoCompartido)
}

async function descartarExcelCompartido() {
  const identificadorAutorizado = props.identificadorArchivoCompartido
  if (!identificadorAutorizado) return
  const pendiente = await obtenerArchivoCompartidoPendiente()
  if (pendiente.identificador !== identificadorAutorizado) {
    emit('archivo-compartido-finalizado', {
      identificador: identificadorAutorizado,
      resultado: 'noDisponible',
    })
    return
  }
  const resultado = await limpiarArchivoCompartidoPendiente(identificadorAutorizado)
  if (!resultado?.exito) return
  hayExcelCompartidoPendiente.value = false
  mensajeError.value = ''
  actualizarEstado()
  emit('archivo-compartido-finalizado', {
    identificador: identificadorAutorizado,
    resultado: 'descartado',
  })
}

// --- LIFECYCLE ---
onMounted(async () => {
  console.log('[SelectorExcel] Componente montado')

  // ** INICIALIZAR BASE DE DATOS AL MONTAR **
  await inicializarBaseDatos()

  if (props.identificadorArchivoCompartido) {
    const seCargoExcelCompartido = await cargarExcelCompartidoPendiente(
      props.identificadorArchivoCompartido,
    )
    if (seCargoExcelCompartido) return
  }

  // Actualizar estado después de la inicialización
  actualizarEstado()

  // Si se cargó automáticamente, emitir evento
  if (estadoCarga.value === 'cargado') {
    emit('base-datos-cargada', {
      cantidad: cantidadArticulos.value,
      mensaje: `Base de datos cargada automáticamente: ${cantidadArticulos.value} artículos`,
      archivo: informacionArchivo.value,
      cargaAutomatica: true,
    })
  }
})
</script>
