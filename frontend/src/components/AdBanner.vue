<template>
  <!-- Publicité : visible uniquement pour les personnes sans abonnement Gourmet Plus -->
  <aside v-if="showAds" class="ad" :class="variant === 'card' ? 'ad-card' : 'ad-banner'" aria-label="Advertisement">
    <span class="ad-label">Ad</span>

    <span class="ad-icon" aria-hidden="true"><i :class="ad.icon"></i></span>

    <div class="min-w-0 flex-1">
      <p class="font-bold text-slate-900 text-sm sm:text-base leading-snug">{{ ad.title }}</p>
      <p class="text-xs sm:text-sm text-slate-600 mt-0.5">{{ ad.text }}</p>
      <p class="text-[11px] text-slate-400 mt-1">Sponsored by {{ ad.sponsor }}</p>
    </div>

    <div class="flex flex-col items-stretch gap-2 shrink-0">
      <a :href="ad.url" target="_blank" rel="sponsored noopener noreferrer" class="btn btn-secondary btn-sm justify-center">
        {{ ad.cta }} <i class="fa-solid fa-arrow-up-right-from-square text-[10px]"></i>
      </a>
      <RouterLink :to="'/plans'" class="text-[11px] text-center text-brand-700 hover:underline" @click="$emit('navigate')">
        <i class="fa-solid fa-star"></i> Remove ads
      </RouterLink>
    </div>
  </aside>
</template>

<script setup>
import { computed } from 'vue'
import { useSubscription } from '../composables/useSubscription'
import { ADS } from '../utils/ads'

const props = defineProps({
  variant: { type: String, default: 'banner' },   // 'banner' (pleine largeur) | 'card' (dans la grille)
  seed: { type: Number, default: 0 }              // pour varier l'annonce selon l'emplacement
})
defineEmits(['navigate'])

const { showAds } = useSubscription()

// Annonce choisie une fois par affichage (stable tant que le composant existe)
const ad = ADS[(Math.floor(Math.random() * ADS.length) + props.seed) % ADS.length]
</script>

<style scoped>
.ad {
  position: relative;
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 1rem 1.25rem;
  background: #fff;
  border: 1.5px dashed var(--brand-300);
  border-radius: 1.25rem;
}
.ad-label {
  position: absolute;
  top: 0.4rem;
  left: 0.75rem;
  font-size: 0.6rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #94a3b8;
}
.ad-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2.75rem;
  height: 2.75rem;
  border-radius: 9999px;
  background: var(--brand-100);
  color: var(--brand-600);
  font-size: 1.1rem;
  flex-shrink: 0;
  margin-top: 0.6rem;
}
.ad-banner { flex-direction: row; }
.ad-card { grid-column: 1 / -1; }
@media (max-width: 520px) {
  .ad { flex-wrap: wrap; }
}
</style>
