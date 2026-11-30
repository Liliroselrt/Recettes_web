import { ref, readonly } from 'vue'
import { API_URL } from '../utils/recipes'

// Publicités lues depuis la table `Ads` (GET /api/ads), chargées une seule fois pour tout le site.
const ads = ref([])
let loadPromise = null
const counted = new Set()   // une impression par pub et par visite

function loadAds() {
  if (!loadPromise) {
    loadPromise = fetch(`${API_URL}/ads`)
      .then(r => (r.ok ? r.json() : []))
      .then(rows => { ads.value = Array.isArray(rows) ? rows : [] })
      .catch(() => { ads.value = [] })
  }
  return loadPromise
}

// Seuls les liens http(s) sont acceptés (jamais javascript:)
export function safeUrl(url) {
  return /^https?:\/\//i.test(url || '') ? url : '#'
}

// Image : chemin relatif (servi par le front, ex. /ads/ad-1-vertical.svg) ou URL complète
export function adImage(ad) {
  return ad.imageUrl
}

function post(id, kind) {
  try { fetch(`${API_URL}/ads/${id}/${kind}`, { method: 'POST', keepalive: true }).catch(() => {}) } catch (e) { /* sans importance */ }
}
export function trackImpression(id) {
  if (counted.has(id)) return
  counted.add(id)
  post(id, 'impression')
}
export function trackClick(id) { post(id, 'click') }

export function useAds() {
  loadAds()
  return { ads: readonly(ads) }
}
