<template>
  <!-- Choix pour obtenir le PDF d'une recette : R5 une fois, ou abonnement Gourmet Plus -->
  <div class="fixed inset-0 z-[60] overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4" @mousedown.self="$emit('close')">
    <div class="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl relative" role="dialog" aria-modal="true" aria-labelledby="pdf-choice-title">
      <button type="button" @click="$emit('close')" class="modal-close absolute top-4 right-4 !bg-brand-100" aria-label="Close">
        <i class="fa-solid fa-xmark text-lg"></i>
      </button>
      <h3 id="pdf-choice-title" class="text-2xl font-bold text-slate-900 mb-1"><i class="fa-solid fa-file-pdf text-brand-500 mr-2"></i>Get this PDF</h3>
      <p class="text-slate-500 text-sm mb-6">Choose how you want to get the PDF of <strong class="text-slate-700">{{ recipeTitle }}</strong>.</p>

      <div class="grid sm:grid-cols-2 gap-4">
        <section class="panel p-5 flex flex-col">
          <h4 class="font-bold text-slate-900">Just this PDF</h4>
          <p class="text-3xl font-extrabold text-slate-900 mt-1">{{ PLAN.unitPriceLabel }}<span class="text-sm font-semibold text-slate-500"> once</span></p>
          <ul class="mt-3 space-y-1.5 text-sm text-slate-700 flex-grow">
            <li class="flex gap-2"><i class="fa-solid fa-check text-brand-500 mt-0.5"></i><span>Yours for good</span></li>
            <li class="flex gap-2"><i class="fa-solid fa-check text-brand-500 mt-0.5"></i><span>Download it as many times as you like</span></li>
          </ul>
          <button type="button" class="btn btn-primary btn-lg w-full mt-4" @click="$emit('once')">
            <i class="fa-solid fa-lock-open"></i> Get it for {{ PLAN.unitPriceLabel }}
          </button>
        </section>

        <section class="panel p-5 flex flex-col !border-2 !border-brand-400">
          <h4 class="font-bold text-slate-900"><i class="fa-solid fa-star text-brand-500 mr-1"></i>{{ PLAN.name }}</h4>
          <p class="text-3xl font-extrabold text-slate-900 mt-1">{{ PLAN.priceLabel }}<span class="text-sm font-semibold text-slate-500"> / month</span></p>
          <p class="text-xs text-slate-500">or {{ PLAN.yearlyPriceLabel }} / year (save {{ PLAN.yearlySavingsLabel }})</p>
          <ul class="mt-3 space-y-1.5 text-sm text-slate-700 flex-grow">
            <li class="flex gap-2"><i class="fa-solid fa-check text-brand-500 mt-0.5"></i><span>Every PDF and every video</span></li>
            <li class="flex gap-2"><i class="fa-solid fa-check text-brand-500 mt-0.5"></i><span>No ads. Cancel anytime.</span></li>
          </ul>
          <button type="button" class="btn btn-secondary btn-lg w-full mt-4" @click="$emit('subscribe')">
            <i class="fa-solid fa-star"></i> Subscribe monthly
          </button>
          <button type="button" class="btn btn-primary btn-sm w-full mt-2" @click="$emit('subscribe-yearly')">
            Yearly · {{ PLAN.yearlyPriceLabel }}
          </button>
        </section>
      </div>

      <div class="text-center mt-5">
        <button type="button" class="btn btn-secondary btn-sm" @click="$emit('plans')">See what is included</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, onUnmounted } from 'vue'
import { PLAN } from '../composables/useSubscription'

defineProps({ recipeTitle: { type: String, default: 'this recipe' } })
const emit = defineEmits(['close', 'once', 'subscribe', 'subscribe-yearly', 'plans'])

const onKeydown = (event) => { if (event.key === 'Escape') emit('close') }
onMounted(() => window.addEventListener('keydown', onKeydown))
onUnmounted(() => window.removeEventListener('keydown', onKeydown))
</script>
