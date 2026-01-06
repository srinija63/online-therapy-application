require('dotenv').config();
const { initializeDatabase } = require('../config/database');
const Home = require('../models/Home');

async function run() {
  try {
    await initializeDatabase();

    const defaults = [
      {
        title: 'Grounding Technique (5-4-3-2-1)',
        slug: 'grounding-54321',
        summary: 'A quick exercise to reduce anxiety',
        content: 'Notice 5 things you can see, 4 you can feel, 3 you can hear, 2 you can smell, 1 you can taste.',
        category: 'tip',
        is_active: true,
        order: 1,
        locale: 'en',
        created_by: 'seed'
      },
      {
        title: 'Sleep Hygiene Basics',
        slug: 'sleep-hygiene',
        summary: 'Simple practices to improve sleep quality',
        content: 'Keep a consistent schedule, limit caffeine after noon, dim lights 1 hour before bed, keep screens out of bed.',
        category: 'education',
        is_active: true,
        order: 2,
        locale: 'en',
        created_by: 'seed'
      },
      {
        title: 'If You Need Immediate Help',
        slug: 'crisis-resources',
        content: 'If you are in crisis, call local emergency services or a crisis hotline (US: 988).',
        category: 'crisis',
        is_active: true,
        order: 3,
        locale: 'en',
        created_by: 'seed'
      }
    ];

    for (const item of defaults) {
      await Home.updateOne({ slug: item.slug }, { $set: item }, { upsert: true });
    }

    const count = await Home.countDocuments();
    console.log(`Seed complete. Home items in DB: ${count}`);
    process.exit(0);
  } catch (err) {
    console.error('Seeding failed', err);
    process.exit(1);
  }
}

run();


