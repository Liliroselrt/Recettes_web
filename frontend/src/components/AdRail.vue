<template>
  <!-- Colonne publicitaire verticale (160x600) : visible seulement sans abonnement Gourmet Plus -->
  <div v-if="showAds && current" class="ad-rail" :class="{ 'ad-sticky': sticky }">
    <p class="ad-head">Advertisement</p>

    <Transition name="ad-swap" mode="out-in">
      <a :key="current.id" :href="safeUrl(current.linkUrl)" target="_blank" rel="sponsored noopener noreferrer"
         class="ad-frame" :title="current.title" @click="trackClick(current.id)">
        <img :src="adImage(current)" :alt="current.altText || current.advertiser" :width="current.width || 160" :height="current.height || 600" loading="lazy" />
      </a>
    </Transition>

    <RouterLink to="/plans" class="ad-remove"><i class="fa-solid fa-star"></i> Go Plus: no more ads</RouterLink>
  </div>
</template>

<script setup>
import { computed, onMounted, onBeforeUnmount, ref, watch } from 'vue'
import { useSubscription } from '../composables/useSubscription'
import { useAds, safeUrl, adImage, trackImpression, trackClick } from '../composables/useAds'

const props = defineProps({
  side: { type: String, default: 'left' },        // 'left' | 'right'
  sticky: { type: Boolean, default: true },        // suit le défilement de la page
  rotateMs: { type: Number, default: 20000 }       // une nouvelle pub toutes les 20 s
})

const { showAds } = useSubscription()
const { ads } = useAds()

const tick = ref(0)
let timer = null
onMounted(() => { timer = setInterval(() => { tick.value++ }, props.rotateMs) })
onBeforeUnmount(() => clearInterval(timer))

// Pubs verticales de ce côté. Celles en « any » alternent entre gauche et droite pour ne jamais apparaître des deux côtés en même temps.
const eligible = computed(() => ads.value.filter(a => {
  if (a.format !== 'vertical') return false
  if (a.side === props.side) return true
  if (a.side !== 'any') return false
  return (tick.value % 2 === 0) === (props.side === 'left')
}))

const current = computed(() => {
  const list = eligible.value
  if (!list.length) return null
  return list[tick.value % list.length]
})

watch(current, ad => { if (ad && showAds.value) trackImpression(ad.id) }, { immediate: true })
</script>

<style scoped>
.ad-rail { width: 160px; display: flex; flex-direction: column; align-items: center; gap: 0.4rem; }
.ad-sticky { position: sticky; top: 6rem; }
.ad-head { font-size: 0.6rem; font-weight: 800; letter-spacing: 0.14em; text-transform: uppercase; color: #64748b; }
.ad-frame {
  display: block; width: 160px; line-height: 0; border-radius: 0.9rem; overflow: hidden;
  box-shadow: 0 6px 22px rgba(15, 23, 42, 0.22); outline: 2px solid transparent;
  transition: transform .2s ease, box-shadow .2s ease;
  animation: ad-pulse 3.2s ease-in-out infinite;
}
.ad-frame:hover { transform: translateY(-3px) scale(1.02); box-shadow: 0 12px 30px rgba(15, 23, 42, 0.32); }
.ad-frame img { width: 160px; height: auto; display: block; }
.ad-remove { font-size: 0.7rem; font-weight: 600; color: var(--brand-700); text-align: center; }
.ad-remove:hover { text-decoration: underline; }
@keyframes ad-pulse {
  0%, 100% { outline-color: transparent; }
  50% { outline-color: rgba(255, 255, 255, 0.0); box-shadow: 0 6px 26px rgba(249, 115, 22, 0.45); }
}
.ad-swap-enter-active, .ad-swap-leave-active { transition: opacity .35s ease, transform .35s ease; }
.ad-swap-enter-from { opacity: 0; transform: translateY(10px); }
.ad-swap-leave-to { opacity: 0; }
</style>
