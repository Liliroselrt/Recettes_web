const express = require('express');

// Publicités (table `Ads`). Les routes sont publiques : le front masque les pubs
// aux abonnés Gourmet Plus, au staff et sur les pages sans pub.
function createAdsRouter({ sequelize }) {
  const router = express.Router();

  // Pubs actives dont la période couvre la date du jour, les plus prioritaires d'abord
  router.get('/', async (req, res) => {
    try {
      const [rows] = await sequelize.query(
        `SELECT id, title, advertiser, category, \`format\`, side, imageUrl, linkUrl, altText, width, height, priority
           FROM Ads
          WHERE isActive = TRUE
            AND startDate <= NOW()
            AND (endDate IS NULL OR endDate > NOW())
          ORDER BY priority DESC, id ASC`
      );
      res.json(rows);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Could not load the ads.' });
    }
  });

  // Compteurs : une impression (pub affichée) ou un clic
  function counter(column) {
    return async (req, res) => {
      const id = Number(req.params.id);
      if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid ad.' });
      try {
        await sequelize.query(`UPDATE Ads SET ${column} = ${column} + 1 WHERE id = :id AND isActive = TRUE`, { replacements: { id } });
        res.json({ ok: true });
      } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error.' });
      }
    };
  }
  router.post('/:id/impression', counter('impressions'));
  router.post('/:id/click', counter('clicks'));

  return router;
}

module.exports = { createAdsRouter };
