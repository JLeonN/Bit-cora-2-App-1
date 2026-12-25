<template>
  <q-dialog :model-value="modelValue" @hide="emit('cancelar')">
    <q-card class="modal-articulo-prefijo">
      <q-card-section class="encabezado-modal-prefijo">
        <h2>Elegí un artículo</h2>
        <q-btn v-close-popup flat round dense aria-label="Cancelar selección" icon="close" />
      </q-card-section>
      <OpcionesArticuloConPrefijo :opciones="opciones" :mostrar-titulo="false" @articulo-seleccionado="emit('articulo-seleccionado', $event)" />
    </q-card>
  </q-dialog>
</template>

<script setup>
import OpcionesArticuloConPrefijo from './OpcionesArticuloConPrefijo.vue'

defineProps({
  modelValue: { type: Boolean, default: false },
  opciones: { type: Array, default: () => [] },
})

const emit = defineEmits(['articulo-seleccionado', 'cancelar'])
</script>

<style scoped>
.modal-articulo-prefijo{width:min(560px,calc(100vw - 24px));max-width:calc(100vw - 24px);max-height:calc(100dvh - 32px);overflow-y:auto;background:var(--color-superficie);color:var(--color-texto-principal)}
.encabezado-modal-prefijo{display:flex;align-items:center;justify-content:space-between;gap:.75rem;padding-bottom:.25rem}
.encabezado-modal-prefijo h2{margin:0;font-size:1.1rem}
</style>
