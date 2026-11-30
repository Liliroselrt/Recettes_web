<template>
  <!-- Encadré publicitaire horizontal (728x180) : visible seulement sans abonnement Gourmet Plus -->
  <aside v-if="showAds && ad" class="ad-inline" aria-label="Advertisement">
    <p class="ad-head">{{ label }}</p>
    <a :href="safeUrl(ad.linkUrl)" target="_blank" rel="sponsored noopener noreferrer" class="ad-frame" :title="ad.title" @click="trackClick(ad.id)">
      <img :src="adImage(ad)" :alt="ad.altText || ad.advertiser" :width="ad.width || 728" :height="ad.height || 180" loading="lazy" />
    </a>
    <RouterLink to="/plans" class="ad-remove"><i class="fa-solid fa-star"></i> Go Plus: no more ads</RouterLink>
  </aside>
</template>

<script setup>
import { computed, watch } from 'vue'
import { useSubscription } from '../composables/useSubscription'
import { useAds, safeUrl, adImage, trackImpression, trackClick } from '../composables/useAds'

const props = defineProps({
  seed: { type: Number, default: 0 },                       // varie la pub selon l'emplacement
  label: { type: String, default: 'Advertisement' }
})

const { showAds } = useSubscription()
const { ads } = useAds()

// Pubs « inline » actives, choisies selon l'emplacement (seed) pour ne pas répéter la même partout
const ad = computed(() => {
  const list = ads.value.filter(a => a.format === 'inline')
  return list.length ? list[props.seed % list.length] : null
})

watch(ad, a => { if (a && showAds.value) trackImpression(a.id) }, { immediate: true })
</script>

<style scoped>
.ad-inline { grid-column: 1 / -1; display: flex; flex-direction: column; align-items: center; gap: 0.4rem; padding: 0.75rem 0; }
.ad-head { font-size: 0.65rem; font-weight: 800; letter-spacing: 0.14em; text-transform: uppercase; color: #64748b; }
.ad-frame {
  display: block; width: 100%; max-width: 728px; line-height: 0; border-radius: 1rem; overflow: hidden;
  box-shadow: 0 8px 26px rgba(15, 23, 42, 0.22); transition: transform .2s ease, box-shadow .2s ease;
}
.ad-frame:hover { transform: translateY(-2px); box-shadow: 0 14px 34px rgba(15, 23, 42, 0.3); }
.ad-frame img { width: 100%; height: auto; display: block; }
.ad-remove { font-size: 0.7rem; font-weight: 600; color: var(--brand-700); }
.ad-remove:hover { text-decoration: underline; }
</style>
