<template>
  <div class="bg-brand-50/40 font-sans text-slate-800 min-h-screen flex flex-col">
    <Navbar />
    <ViewAsBanner />

    <!-- Side ads (left / right) on every page except Plans and the staff tools; hidden for Gourmet Plus members -->
    <div class="flex-grow w-full flex justify-center gap-4 px-2">
      <aside v-if="showRails" class="hidden min-[1360px]:block w-[160px] shrink-0 pt-8" aria-label="Advertisements">
        <AdRail side="left" />
      </aside>

      <main class="max-w-7xl min-w-0 flex-1 px-4 sm:px-6 lg:px-8 py-8">
        <RouterView />
      </main>

      <aside v-if="showRails" class="hidden min-[1360px]:block w-[160px] shrink-0 pt-8" aria-label="Advertisements">
        <AdRail side="right" />
      </aside>
    </div>

    <footer class="bg-slate-900 text-slate-400 py-8 border-t border-slate-800">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-sm">
        <p>© 2026 Ef'recipe - Vue.js / Express &amp; MySQL Web Project (EFREI Panthéon Assas Université Paris / CPUT)</p>
      </div>
    </footer>

    <!-- Windows opened from anywhere (navbar, cards, empty states) -->
    <RecipeFormModal v-if="showFormModal" />
    <AuthModal v-if="showAuthModal" />
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import Navbar from './components/Navbar.vue'
import ViewAsBanner from './components/ViewAsBanner.vue'
import AuthModal from './components/AuthModal.vue'
import RecipeFormModal from './components/RecipeFormModal.vue'
import AdRail from './components/AdRail.vue'
import { useSubscription } from './composables/useSubscription'
import { useAuth } from './composables/useAuth'
import { useUI } from './composables/useUI'
import { useRecipes } from './composables/useRecipes'

const { showFormModal, showAuthModal } = useUI()
const { fetchRecipes } = useRecipes()
const { showAds } = useSubscription()
const { isLoggedIn, userId } = useAuth()
const route = useRoute()
// No side ads on Plans, the staff tools or your own profile (My Creations keeps the vertical ads)
const ownProfile = computed(() => route.name === 'profile' && isLoggedIn.value && Number(route.params.id) === userId.value)
const showRails = computed(() => showAds.value && !route.meta.noAds && !ownProfile.value)

onMounted(fetchRecipes)
</script>
