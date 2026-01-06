const express = require('express');
const Home = require('../models/Home');

const router = express.Router();

// GET /api/home
// Public: list active home items with optional filters
router.get('/', async (req, res, next) => {
  try {
    const { category, locale } = req.query;

    const filter = { is_active: true };
    if (category) filter.category = category;
    if (locale) filter.locale = locale;

    const items = await Home.find(filter)
      .sort({ order: 1, createdAt: -1 })
      .select('-__v');

    res.status(200).json({ items });
  } catch (error) {
    next(error);
  }
});

// GET /api/home/:slug
// Public: fetch a single item by slug
router.get('/:slug', async (req, res, next) => {
  try {
    const { slug } = req.params;
    const item = await Home.findOne({ slug, is_active: true }).select('-__v');
    if (!item) {
      return res.status(404).json({ error: 'Home content not found' });
    }
    res.status(200).json({ item });
  } catch (error) {
    next(error);
  }
});

module.exports = router;


