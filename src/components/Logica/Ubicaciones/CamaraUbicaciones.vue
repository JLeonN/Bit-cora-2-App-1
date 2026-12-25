<template>
  <CamaraEscaneo ref="camaraEscaneo" modo-ubicaciones elegir-codigo-con-prefijo @cancelar="emit('cancelar')" @finalizar="emit('finalizar', $event)" @modal-abierto="emit('modal-abierto')" @modal-cerrado="emit('modal-cerrado')" />
</template>

<script setup>
import { ref } from 'vue'
import CamaraEscaneo from './CamaraEscaneo.vue'

const emit = defineEmits(['cancelar', 'finalizar', 'modal-abierto', 'modal-cerrado'])
const camaraEscaneo = ref(null)
function cancelarEleccionPendiente() {
  return camaraEscaneo.value?.cancelarEleccionPendiente() || false
}
defineExpose({ cancelarEleccionPendiente })
</script>
