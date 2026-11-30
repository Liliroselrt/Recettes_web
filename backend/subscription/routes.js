'use strict'
// ==========================================================================
// Routes /api/subscription/*  —  PAIEMENT SIMULÉ (projet local, aucun vrai paiement)
//   GET  /plan        infos publiques du plan (prix mensuel et annuel, en rand)
//   GET  /me          état de l'abonnement de la personne connectée
//   POST /subscribe   « paie » : crée l'abonnement (1 mois ou 1 an, corps { period }) + une ligne dans Payments
//   POST /cancel      annule : l'accès est conservé jusqu'à endDate
//   POST /buy         achat à l'unité (R5) d'une vidéo ou d'un PDF, sans abonnement
//                     (un PDF acheté = téléchargements illimités de ce PDF)
// Aucune donnée de carte n'est envoyée ni stockée : la fenêtre de paiement du frontend est factice.
// ==========================================================================
const express = require('express')
const { QueryTypes } = require('sequelize')
const { getActiveSubscription } = require('./access')
const { effectiveRole } = require('../middleware/roles')

const PLAN_SLUG = 'gourmet-plus'
const CURRENCY = 'ZAR'
const UNIT_PRICE = 5.0   // une vidéo ou un PDF à l'unité : R5

const PERIODS = ['monthly', 'yearly']

const addOneMonth = (from) => {
  const d = new Date(from)
  d.setMonth(d.getMonth() + 1)
  return d
}
const addOneYear = (from) => {
  const d = new Date(from)
  d.setFullYear(d.getFullYear() + 1)
  return d
}
const addPeriod = (from, period) => (period === 'yearly' ? addOneYear(from) : addOneMonth(from))

/**
 * @param {object}   deps
 * @param {import('sequelize').Sequelize} deps.sequelize  instance Sequelize du backend
 * @param {Function} deps.authenticate                    middleware qui exige un JWT valide
 * @param {Function} [deps.getUserId]                     lit l'id de la personne connectée dans `req`
 */
function createSubscriptionRouter({ sequelize, authenticate, getUserId = (req) => req.user?.id ?? req.userId }) {
  const router = express.Router()
  const select = (sql, replacements) => sequelize.query(sql, { replacements, type: QueryTypes.SELECT })
  const getPlan = async () => (await select('SELECT * FROM SubscriptionPlans WHERE slug = :slug AND isActive = TRUE LIMIT 1', { slug: PLAN_SLUG }))[0]

  router.get('/plan', async (req, res) => {
    const plan = await getPlan()
    if (!plan) return res.status(404).json({ error: 'The subscription plan is not available.' })
    const yearly = plan.priceYearly == null ? null : Number(plan.priceYearly)
    res.json({
      slug: plan.slug, name: plan.name, price: Number(plan.priceMonthly), yearlyPrice: yearly,
      yearlySavings: yearly == null ? null : Math.round((Number(plan.priceMonthly) * 12 - yearly) * 100) / 100,
      currency: CURRENCY, unitPrice: UNIT_PRICE
    })
  })

  router.get('/me', authenticate, async (req, res) => {
    const sub = await getActiveSubscription(sequelize, getUserId(req))
    // Admin qui « voit comme » un abonné : abonnement simulé (rien n'est créé en base)
    if (!sub && req.user && req.user.viewAs === 'subscriber') {
      return res.json({ isSubscriber: true, status: 'active', billingPeriod: 'monthly', startDate: new Date(), endDate: addOneMonth(new Date()), willRenew: false, simulated: true, pdfRecipeIds: [] })
    }
    // PDF achetés à l'unité : téléchargeables autant de fois que voulu
    const pdfs = await select("SELECT DISTINCT recipeId FROM FileDownloads WHERE userId = :userId AND fileFormat = 'pdf' AND recipeId IS NOT NULL", { userId: getUserId(req) })
    res.json({
      pdfRecipeIds: pdfs.map((p) => p.recipeId),
      isSubscriber: !!sub,
      status: sub ? sub.status : null,
      billingPeriod: sub ? sub.billingPeriod : null,
      startDate: sub ? sub.startDate : null,
      endDate: sub ? sub.endDate : null,
      willRenew: !!sub && sub.status === 'active'
    })
  })

  router.post('/subscribe', authenticate, async (req, res) => {
    try {
      const userId = getUserId(req)
      if (req.user && req.user.viewAs === 'subscriber') {
        return res.status(409).json({ error: 'You are viewing the site as a subscriber (simulation). Switch to another view to test the payment.' })
      }
      if (await getActiveSubscription(sequelize, userId)) {
        return res.status(409).json({ error: 'You already have an active subscription.' })
      }
      const plan = await getPlan()
      if (!plan) return res.status(404).json({ error: 'The subscription plan is not available.' })

      // Mensuel par défaut (anciens clients) ; l'offre annuelle doit exister dans la base
      const period = (req.body && req.body.period) || 'monthly'
      if (!PERIODS.includes(period)) return res.status(400).json({ error: 'Choose a monthly or yearly subscription.' })
      if (period === 'yearly' && plan.priceYearly == null) {
        return res.status(400).json({ error: 'The yearly subscription is not available.' })
      }
      const amount = period === 'yearly' ? plan.priceYearly : plan.priceMonthly

      const now = new Date()
      const endDate = addPeriod(now, period)
      await sequelize.transaction(async (transaction) => {
        const [subscriptionId] = await sequelize.query(
          `INSERT INTO UserSubscriptions (userId, planId, status, billingPeriod, startDate, endDate, createdAt, updatedAt)
           VALUES (:userId, :planId, 'active', :period, :now, :endDate, :now, :now)`,
          { replacements: { userId, planId: plan.id, period, now, endDate }, transaction }
        )
        await sequelize.query(
          `INSERT INTO Payments (userId, amount, currency, paymentType, referenceId, status, createdAt)
           VALUES (:userId, :amount, :currency, 'subscription', :subscriptionId, 'succeeded', :now)`,
          { replacements: { userId, amount, currency: CURRENCY, subscriptionId, now }, transaction }
        )
      })
      res.status(201).json({ isSubscriber: true, status: 'active', billingPeriod: period, startDate: now, endDate, willRenew: true })
    } catch (e) {
      console.error('[subscription] subscribe', e)
      res.status(500).json({ error: 'Could not complete the subscription. Please try again.' })
    }
  })

  // Achat à l'unité : { recipeId, item: 'video' | 'pdf' } -> R5. Les abonnés et le staff n'ont rien à payer.
  //   video : débloque pour toujours la vidéo de cette recette (VideoUnlocks)
  //   pdf   : débloque pour toujours le PDF de cette recette (FileDownloads) : téléchargements illimités
  router.post('/buy', authenticate, async (req, res) => {
    try {
      const userId = getUserId(req)
      const item = req.body && req.body.item
      const recipeId = Number(req.body && req.body.recipeId)
      if (!['video', 'pdf'].includes(item) || !Number.isInteger(recipeId)) {
        return res.status(400).json({ error: 'Choose a recipe and what to buy (video or pdf).' })
      }
      if (req.user && req.user.viewAs === 'subscriber') {
        return res.status(409).json({ error: 'You are viewing the site as a subscriber (simulation). Switch to another view to test the payment.' })
      }
      const role = effectiveRole(req.user)
      if (role === 'admin' || role === 'moderator' || await getActiveSubscription(sequelize, userId)) {
        return res.status(409).json({ error: 'Videos and PDFs are already included in your Gourmet Plus access.' })
      }

      const [recipe] = await select('SELECT id, title, userId, videoUrl, isVideoPremium, shared, isHidden FROM Recipes WHERE id = :recipeId', { recipeId })
      if (!recipe || (recipe.userId !== userId && (!recipe.shared || recipe.isHidden))) {
        return res.status(404).json({ error: 'Recipe not found.' })
      }

      const now = new Date()
      if (item === 'video') {
        if (!recipe.videoUrl || !String(recipe.videoUrl).trim()) return res.status(400).json({ error: 'This recipe has no video.' })
        if (recipe.userId === userId) return res.status(409).json({ error: 'The video of your own recipe is already free for you.' })
        if (!recipe.isVideoPremium) return res.status(409).json({ error: 'This video is free to watch.' })
        const [already] = await select('SELECT id FROM VideoUnlocks WHERE userId = :userId AND recipeId = :recipeId', { userId, recipeId })
        if (already) return res.status(409).json({ error: 'You have already unlocked this video.' })
      } else {
        const [owned] = await select("SELECT id FROM FileDownloads WHERE userId = :userId AND recipeId = :recipeId AND fileFormat = 'pdf' LIMIT 1", { userId, recipeId })
        if (owned) return res.status(409).json({ error: 'You already own the PDF of this recipe. Download it as many times as you like.' })
      }

      const fileName = `${String(recipe.title).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'recipe'}.pdf`
      await sequelize.transaction(async (transaction) => {
        if (item === 'video') {
          await sequelize.query(
            'INSERT INTO VideoUnlocks (userId, recipeId, amountPaid, unlockedAt) VALUES (:userId, :recipeId, :amount, :now)',
            { replacements: { userId, recipeId, amount: UNIT_PRICE, now }, transaction }
          )
        } else {
          await sequelize.query(
            `INSERT INTO FileDownloads (userId, recipeId, fileName, fileFormat, amountPaid, downloadedAt)
             VALUES (:userId, :recipeId, :fileName, 'pdf', :amount, :now)`,
            { replacements: { userId, recipeId, fileName, amount: UNIT_PRICE, now }, transaction }
          )
        }
        await sequelize.query(
          `INSERT INTO Payments (userId, amount, currency, paymentType, referenceId, status, createdAt)
           VALUES (:userId, :amount, :currency, :type, :recipeId, 'succeeded', :now)`,
          { replacements: { userId, amount: UNIT_PRICE, currency: CURRENCY, type: item === 'video' ? 'video_unlock' : 'file_download', recipeId, now }, transaction }
        )
      })
      res.status(201).json({ item, recipeId, amount: UNIT_PRICE, currency: CURRENCY })
    } catch (e) {
      console.error('[subscription] buy', e)
      res.status(500).json({ error: 'Could not complete the payment. Please try again.' })
    }
  })

  router.post('/cancel', authenticate, async (req, res) => {
    try {
      const sub = await getActiveSubscription(sequelize, getUserId(req))
      if (!sub) return res.status(404).json({ error: 'You have no active subscription.' })
      await sequelize.query("UPDATE UserSubscriptions SET status = 'canceled', updatedAt = :now WHERE id = :id",
        { replacements: { now: new Date(), id: sub.id } })
      res.json({ status: 'canceled', endDate: sub.endDate })
    } catch (e) {
      console.error('[subscription] cancel', e)
      res.status(500).json({ error: 'Could not cancel the subscription.' })
    }
  })

  return router
}

module.exports = { createSubscriptionRouter }
