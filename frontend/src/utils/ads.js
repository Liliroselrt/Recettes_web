// ==========================================================================
// Publicités affichées aux personnes SANS abonnement Gourmet Plus.
// Projet local : ce sont des annonces « maison » (aucun réseau publicitaire).
// Pour brancher un vrai réseau (Google AdSense...), remplace le contenu de
// components/AdBanner.vue par le script / <ins> fourni par le réseau.
// ==========================================================================
export const ADS = [
  {
    id: 'kitchen-knives',
    sponsor: 'Chef\'s Edge',
    title: 'Sharp knives, happy cooks',
    text: 'Forged kitchen knives that stay sharp for years. 15% off your first set.',
    cta: 'Shop knives',
    url: 'https://example.com/ads/knives',
    icon: 'fa-solid fa-utensils'
  },
  {
    id: 'spice-box',
    sponsor: 'Spice Route',
    title: 'A new spice every month',
    text: 'Hand-picked spices delivered to your door. Perfect for your next recipe.',
    cta: 'Discover the box',
    url: 'https://example.com/ads/spices',
    icon: 'fa-solid fa-pepper-hot'
  },
  {
    id: 'cookware',
    sponsor: 'Cast & Co.',
    title: 'Cookware made to last',
    text: 'Cast iron pans and pots for every stove. Free delivery over R500.',
    cta: 'See the range',
    url: 'https://example.com/ads/cookware',
    icon: 'fa-solid fa-fire-burner'
  },
  {
    id: 'meal-box',
    sponsor: 'FreshBox',
    title: 'Fresh ingredients, delivered',
    text: 'Weekly boxes of seasonal produce. Skip the supermarket queue.',
    cta: 'Order a box',
    url: 'https://example.com/ads/freshbox',
    icon: 'fa-solid fa-carrot'
  }
]
