<template>
  <div class="max-w-4xl mx-auto">
    <div class="text-center mb-8">
      <h1 class="text-3xl sm:text-4xl font-extrabold text-slate-900">Cook along with every video</h1>
      <p class="text-slate-600 mt-2">
        Gourmet Plus unlocks every recipe video, PDF export and an ad-free site for {{ PLAN.priceLabel }} a month, or {{ PLAN.yearlyPriceLabel }} a year. Cancel whenever you like.
      </p>
    </div>

    <p v-if="justPaid" class="notice notice-ok mb-6" role="status">
      <i class="fa-solid fa-circle-check"></i>
      <span>Payment done. Videos and PDF export are unlocked, and ads are gone.</span>
    </p>
    <p v-if="error" class="alert-error mb-6" role="alert">{{ error }}</p>

    <div class="grid md:grid-cols-2 gap-6">
      <!-- Free -->
      <section class="panel p-6 sm:p-8" aria-labelledby="plan-free">
        <h2 id="plan-free" class="text-xl font-bold text-slate-900">Free</h2>
        <p class="text-3xl font-extrabold text-slate-900 mt-2">R0</p>
        <ul class="mt-5 space-y-2.5 text-sm text-slate-700">
          <li v-for="item in freeFeatures" :key="item" class="flex gap-2.5">
            <i class="fa-solid fa-check text-brand-500 mt-0.5"></i><span>{{ item }}</span>
          </li>
        </ul>
      </section>

      <!-- Gourmet Plus -->
      <section class="panel p-6 sm:p-8 !border-2 !border-brand-400" aria-labelledby="plan-plus">
        <h2 id="plan-plus" class="text-xl font-bold text-slate-900">
          <i class="fa-solid fa-star text-brand-500 mr-1.5"></i>{{ PLAN.name }}
        </h2>

        <!-- Monthly / yearly choice -->
        <div class="mt-3 inline-flex rounded-full bg-brand-100 p-1 text-sm font-semibold" role="group" aria-label="Billing period">
          <button type="button" class="px-4 py-1.5 rounded-full transition" :class="period === 'monthly' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'" :aria-pressed="period === 'monthly'" @click="period = 'monthly'">Monthly</button>
          <button type="button" class="px-4 py-1.5 rounded-full transition" :class="period === 'yearly' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'" :aria-pressed="period === 'yearly'" @click="period = 'yearly'">
            Yearly <span class="text-xs font-bold text-brand-600">Save {{ PLAN.yearlySavingsLabel }}</span>
          </button>
        </div>

        <p class="text-3xl font-extrabold text-slate-900 mt-3">
          {{ period === 'yearly' ? PLAN.yearlyPriceLabel : PLAN.priceLabel }}<span class="text-base font-semibold text-slate-500"> / {{ period === 'yearly' ? 'year' : 'month' }}</span>
        </p>
        <p v-if="period === 'yearly'" class="text-sm text-slate-500 mt-1">That is R{{ PLAN.yearlyPrice / 12 }} a month: 2 months free compared to paying monthly.</p>
        <ul class="mt-5 space-y-2.5 text-sm text-slate-700">
          <li v-for="item in plusFeatures" :key="item" class="flex gap-2.5">
            <i class="fa-solid fa-check text-brand-500 mt-0.5"></i><span>{{ item }}</span>
          </li>
        </ul>

        <div class="mt-6">
          <!-- Already a member -->
          <template v-if="isSubscriber">
            <p class="notice notice-ok" role="status">
              <i class="fa-solid fa-circle-check"></i>
              <span v-if="hasStaffAccess">Gourmet Plus is included with your {{ role }} account. No subscription needed.</span>
              <span v-else-if="simulated">Simulated subscription (you are viewing the site as a subscriber).</span>
              <span v-else-if="willRenew">You are a member ({{ billingPeriod === 'yearly' ? 'yearly plan' : 'monthly plan' }}) until {{ endLabel }}.</span>
              <span v-else>Cancelled. You keep access until {{ endLabel }}.</span>
            </p>
            <button v-if="willRenew && !simulated && !hasStaffAccess" type="button" class="btn btn-danger btn-sm mt-3" :disabled="busy" @click="stopSubscription">
              <i :class="busy ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-ban'"></i> Cancel subscription
            </button>
          </template>

          <!-- Not a member yet -->
          <button v-else type="button" class="btn btn-primary btn-lg w-full" @click="subscribe">
            <i class="fa-solid fa-star"></i>
            {{ isLoggedIn ? (period === 'yearly' ? `Subscribe for ${PLAN.yearlyPriceLabel} a year` : `Subscribe for ${PLAN.priceLabel} a month`) : 'Log in to subscribe' }}
          </button>
        </div>

        <p class="text-xs text-slate-500 mt-4">
          <i class="fa-solid fa-flask mr-1"></i>Demo payment: no real money is charged.
        </p>
      </section>
    </div>

    <!-- Pay as you go -->
    <section class="panel p-6 sm:p-8 mt-6" aria-labelledby="plan-unit">
      <h2 id="plan-unit" class="text-xl font-bold text-slate-900"><i class="fa-solid fa-ticket text-brand-500 mr-1.5"></i>Pay as you go</h2>
      <p class="text-3xl font-extrabold text-slate-900 mt-2">{{ PLAN.unitPriceLabel }}<span class="text-base font-semibold text-slate-500"> / video or PDF</span></p>
      <ul class="mt-5 space-y-2.5 text-sm text-slate-700">
        <li class="flex gap-2.5"><i class="fa-solid fa-check text-brand-500 mt-0.5"></i><span>Unlock the video of one recipe for good</span></li>
        <li class="flex gap-2.5"><i class="fa-solid fa-check text-brand-500 mt-0.5"></i><span>Or get the PDF of one recipe and download it as many times as you like</span></li>
        <li class="flex gap-2.5"><i class="fa-solid fa-check text-brand-500 mt-0.5"></i><span>No subscription. Ads stay on the site.</span></li>
      </ul>
      <p class="text-sm text-slate-500 mt-4">Open any recipe and use the lock on its video or the “Export as PDF” button to pay for that item.</p>
    </section>

    <FakePaymentModal v-if="showPayment" :period="period" @close="showPayment = false" @paid="onPaid" />
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import FakePaymentModal from '../components/FakePaymentModal.vue'
import { useAuth } from '../composables/useAuth'
import { useUI } from '../composables/useUI'
import { useSubscription, PLAN } from '../composables/useSubscription'
import { useRoles } from '../composables/useRoles'

const { isLoggedIn } = useAuth()
const { openAuth } = useUI()
const { isSubscriber, hasStaffAccess, willRenew, simulated, endDate, billingPeriod, cancel } = useSubscription()
const { role } = useRoles()

const freeFeatures = [
  'Browse and cook every community recipe',
  'Create, share or keep your own recipes private',
  'Favourites, reviews and your pantry',
  'Watch the video of your own recipes',
  'One video or one PDF whenever you need it: R5 each',
  'Contains a few ads'
]
const plusFeatures = [
  'Everything in Free',
  'Watch the video of every recipe',
  'Export any recipe as a PDF',
  'No ads anywhere on the site',
  'A Gourmet Plus star on your avatar',
  'Cancel anytime: access lasts until the end of the paid period'
]

const period = ref('yearly')   // 'monthly' | 'yearly' : the yearly plan is shown first
const showPayment = ref(false)
const justPaid = ref(false)
const busy = ref(false)
const error = ref('')

const endLabel = computed(() =>
  endDate.value ? new Date(endDate.value).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : ''
)

function subscribe() {
  if (!isLoggedIn.value) return openAuth()
  error.value = ''
  showPayment.value = true
}

function onPaid() {
  showPayment.value = false
  justPaid.value = true
}

async function stopSubscription() {
  if (!window.confirm(`Cancel the subscription? You keep access until ${endLabel.value}.`)) return
  busy.value = true
  error.value = ''
  try {
    await cancel()
    justPaid.value = false
  } catch (e) {
    error.value = e.message
  } finally {
    busy.value = false
  }
}
</script>
