import { ref, computed, watch } from 'vue'
import { apiFetch } from '../utils/api'
import { useAuth } from './useAuth'
import { useRecipes } from './useRecipes'
import { useRoles } from './useRoles'

// Plan payant unique (le prix réel vient du serveur ; ceci sert à l'affichage)
// Achat à l'unité (sans abonnement) : une vidéo ou un PDF = R5 (PDF : téléchargements illimités)
// Abonnement : R30 par mois ou R300 par an (2 mois offerts : 12 x 30 = 360)
export const PLAN = {
  name: 'Gourmet Plus', price: 30, currency: 'ZAR', priceLabel: 'R30',
  yearlyPrice: 300, yearlyPriceLabel: 'R300', yearlySavingsLabel: 'R60',
  unitPrice: 5, unitPriceLabel: 'R5'
}

// { isSubscriber, status, billingPeriod, startDate, endDate, willRenew } ou null (non connecté)
const subscription = ref(null)
const loading = ref(false)

const { token } = useAuth()

async function refresh() {
  if (!token.value) {
    subscription.value = null
    return
  }
  loading.value = true
  try {
    subscription.value = await apiFetch('/subscription/me')
  } catch (e) {
    subscription.value = null
  } finally {
    loading.value = false
  }
}

// Connexion / déconnexion : l'état d'abonnement change
watch(token, refresh, { immediate: true })

export function useSubscription() {
  const { fetchRecipes } = useRecipes()
  const { isModerator } = useRoles()
  // Moderators and admins have Gourmet Plus included (an admin "viewing as a regular user" does not)
  const hasStaffAccess = computed(() => isModerator.value)
  const isSubscriber = computed(() => hasStaffAccess.value || !!subscription.value?.isSubscriber)
  // Les publicités ne s'affichent qu'aux personnes sans abonnement (on attend la réponse du serveur pour éviter un clignotement)
  const showAds = computed(() => !isSubscriber.value && !(token.value && loading.value))
  // PDF d'une recette : inclus avec Gourmet Plus (staff inclus), ou débloqué à l'unité (R5) puis téléchargeable à volonté
  const pdfRecipeIds = computed(() => new Set(subscription.value?.pdfRecipeIds || []))
  const canDownloadPdf = (recipeId) => isSubscriber.value || pdfRecipeIds.value.has(recipeId)
  const willRenew = computed(() => !!subscription.value?.willRenew)
  const simulated = computed(() => !!subscription.value?.simulated) // admin qui « voit comme » un abonné
  const endDate = computed(() => subscription.value?.endDate || null)
  const billingPeriod = computed(() => subscription.value?.billingPeriod || null) // 'monthly' | 'yearly'

  // Paiement simulé : le serveur crée l'abonnement, puis on recharge les recettes (vidéos débloquées)
  // period : 'monthly' (R30) ou 'yearly' (R300)
  async function subscribe(period = 'monthly') {
    subscription.value = await apiFetch('/subscription/subscribe', { method: 'POST', body: { period } })
    await fetchRecipes()
  }

  // Achat à l'unité (R5) : item = 'video' (débloque la vidéo pour toujours) ou 'pdf' (un téléchargement)
  async function buyItem(item, recipeId) {
    await apiFetch('/subscription/buy', { method: 'POST', body: { item, recipeId } })
    if (item === 'video') await fetchRecipes()   // le serveur envoie maintenant le lien de la vidéo
    else await refresh()                         // le PDF est ajouté à la liste des PDF débloqués
  }

  async function cancel() {
    await apiFetch('/subscription/cancel', { method: 'POST' })
    await refresh()
  }

  return { subscription, loading, isSubscriber, showAds, canDownloadPdf, hasStaffAccess, willRenew, simulated, endDate, billingPeriod, refresh, subscribe, buyItem, cancel }
}
