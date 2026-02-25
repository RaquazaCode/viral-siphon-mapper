import { v4 as uuidv4 } from 'uuid';
import { Opportunity, Comment, WorkflowEvent, IntentTag, ScoreBreakdown } from '@/types';
import { getDb } from './db';

function extractVideoId(url: string): string {
  const match = url.match(/\/video\/(\d+)/);
  return match ? match[1] : uuidv4().slice(0, 8);
}

function getRandomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomDate(daysAgo: number): Date {
  const date = new Date();
  date.setDate(date.getDate() - getRandomInt(0, daysAgo));
  date.setHours(getRandomInt(0, 23), getRandomInt(0, 59));
  return date;
}

const categories = ['Skincare', 'Fitness', 'Home', 'Tech', 'Beauty', 'Fashion', 'Food', 'Pets'];

const products = [
  { name: 'Vitamin C Serum', category: 'Skincare', caption: 'This vitamin C serum changed my skin 🙌 #skincare #glow' },
  { name: 'Resistance Bands Set', category: 'Fitness', caption: 'Full body workout with these bands 💪 #fitness #homegym' },
  { name: 'LED Desk Lamp', category: 'Home', caption: 'Best desk lamp ever! Works while I work 🎯 #homedecor #tech' },
  { name: 'Electric Toothbrush', category: 'Beauty', caption: 'My teeth have never been cleaner 😁 #dental #selfcare' },
  { name: 'Collagen Powder', category: 'Health', caption: '30 days of collagen - see the difference! #health #beauty' },
  { name: 'Phone Gimbal', category: 'Tech', caption: 'Smoothest videos ever 📹 #contentcreator #filmmaking' },
  { name: 'Silk Pillowcase', category: 'Home', caption: 'Sleep like a queen 👑 #luxury #selfcare #beautysleep' },
  { name: 'Protein Shaker', category: 'Fitness', caption: 'Perfect for post-workout shakes 🥤 #fitness #gym' },
  { name: 'Air Fryer', category: 'Home', caption: 'Crispy fries, no oil! 🍟 #healthy #cooking #kitchen' },
  { name: 'Face Roller', category: 'Beauty', caption: 'Depuff in 5 minutes ✨ #skincare #selfcare' },
  { name: 'Yoga Mat Premium', category: 'Fitness', caption: 'Practice makes perfect 🧘 #yoga #mindfulness' },
  { name: 'Wireless Earbuds', category: 'Tech', caption: 'Crystal clear sound 🎵 #music #tech #gadgets' },
];

const creators = [
  '@skincarejess', '@fitnessmike', '@homehacker', '@techsara', 
  '@beautybella', '@fashiontom', '@foodieland', '@petlover99',
  '@wellnessqueen', '@gymrat_mike', '@minimalist_life'
];

const commentTemplates: Record<string, string[]> = {
  purchase_intent: [
    'Where can I buy this?',
    'Link in bio please!',
    'Need this NOW',
    'Just ordered mine!',
    'How much is this?',
    'Is this available in the US?',
    'Adding to cart right now',
    'Best price?',
    'Does it come in other colors?',
    'Is this on sale?'
  ],
  price_sensitivity: [
    'How much does this cost?',
    'Seems expensive...',
    'Is it worth the price?',
    'Cheaper alternatives?',
    'Too pricey for me',
    'Can you do a discount code?',
    'What\'s the retail price?',
    'Is there a cheaper version?'
  ],
  objection: [
    'Does this actually work?',
    'Seems too good to be true',
    'Is this a scam?',
    'I\'m skeptical',
    'Real results or fake?',
    'Has anyone tried this?',
    'Not sure about this',
    'Sounds like an ad'
  ],
  comparison: [
    'Better than brand X?',
    'How does this compare to...',
    'Vs the expensive version?',
    'Which one should I get?',
    'Is this better than the original?',
    'What\'s the difference between these two?'
  ],
  use_case: [
    'Will this work for sensitive skin?',
    'Can I use this on curly hair?',
    'Does this work for beginners?',
    'Is this good for gym workouts?',
    'Will this fit my desk?',
    'Can kids use this?',
    'Does this work for acne-prone skin?'
  ],
  shipping: [
    'Do you ship to UK?',
    'How long does delivery take?',
    'Is this in stock?',
    'When will it restock?',
    'Do you ship worldwide?',
    'Arrived fast!'
  ],
  problem_aware: [
    'I\'ve been looking for this!',
    'This solves my problem',
    'I need this in my life',
    'Finally found what I needed',
    'My skin needs this',
    'I\'ve been struggling with this',
    'This is exactly what I was looking for'
  ],
  social_proof: [
    'Anyone tried this?',
    'Reviews?',
    'Real results please!',
    'Before and after?',
    'Does it really work?',
    'Show us the results',
    'Testimonials?',
    'How long until you saw results?'
  ],
  feature_question: [
    'What material is this?',
    'How long does battery last?',
    'What\'s the size?',
    'Does it come in other colors?',
    'Is it waterproof?',
    'What\'s included in the box?',
    'How do you charge it?'
  ],
  urgency: [
    'Limited time?',
    'Selling out fast!',
    'Hurry up everyone!',
    'Only a few left',
    'Today only deal?',
    'Don\'t miss out!',
    'Running out of stock!'
  ],
  negative: [
    'Terrible quality',
    'Waste of money',
    'Got a defective one',
    'Disappointed',
    'Not worth it',
    'Regret buying this',
    ' broke after a week'
  ],
  irrelevant: [
    '❤️',
    '🔥',
    '😂',
    'Nice!',
    'Pretty',
    'Cool',
    'Wow',
    'Amazing!'
  ]
};

function generateComments(opportunityId: string, count: number): Comment[] {
  const comments: Comment[] = [];
  const usedTemplates = new Set<string>();
  
  const intentDistribution: { intent: IntentTag; weight: number }[] = [
    { intent: 'purchase_intent', weight: 20 },
    { intent: 'problem_aware', weight: 15 },
    { intent: 'social_proof', weight: 15 },
    { intent: 'price_sensitivity', weight: 12 },
    { intent: 'objection', weight: 10 },
    { intent: 'use_case', weight: 10 },
    { intent: 'feature_question', weight: 8 },
    { intent: 'comparison', weight: 5 },
    { intent: 'irrelevant', weight: 3 },
    { intent: 'shipping', weight: 1 },
    { intent: 'urgency', weight: 0.5 },
    { intent: 'negative', weight: 0.5 }
  ];
  
  const totalWeight = intentDistribution.reduce((sum, i) => sum + i.weight, 0);
  
  for (let i = 0; i < count; i++) {
    let random = Math.random() * totalWeight;
    let selectedIntent: IntentTag = 'irrelevant';
    
    for (const dist of intentDistribution) {
      random -= dist.weight;
      if (random <= 0) {
        selectedIntent = dist.intent;
        break;
      }
    }
    
    const templates = commentTemplates[selectedIntent];
    let template = templates[getRandomInt(0, templates.length - 1)];
    
    while (usedTemplates.has(template) && usedTemplates.size < templates.length) {
      template = templates[getRandomInt(0, templates.length - 1)];
    }
    usedTemplates.add(template);
    
    const comment: Comment = {
      id: uuidv4(),
      opportunityId,
      text: template,
      author: `user_${getRandomInt(1000, 9999)}`,
      intentTags: [selectedIntent],
      createdAt: randomDate(7).toISOString()
    };
    
    comments.push(comment);
  }
  
  return comments;
}

export function seedDatabase(): void {
  const database = getDb();
  
  const existingCount = database.prepare('SELECT COUNT(*) as count FROM opportunities').get() as { count: number };
  if (existingCount.count > 0) {
    console.log('Database already seeded');
    return;
  }
  
  console.log('Seeding database...');
  
  const opportunities: Partial<Opportunity>[] = [];
  
  for (let i = 0; i < 12; i++) {
    const product = products[i % products.length];
    const postedAt = randomDate(i < 6 ? 2 : 14);
    const views = getRandomInt(50000, 2000000);
    const likes = Math.round(views * (getRandomInt(5, 15) / 100));
    const commentsCount = Math.round(views * (getRandomInt(1, 5) / 100));
    
    const statuses: Opportunity['status'][] = ['new', 'reviewing', 'ready_to_script', 'scripted', 'posted', 'monitoring'];
    const statusWeights = [30, 20, 15, 10, 15, 10];
    let statusRandom = Math.random() * 100;
    let status: Opportunity['status'] = 'new';
    for (let j = 0; j < statuses.length; j++) {
      statusRandom -= statusWeights[j];
      if (statusRandom <= 0) {
        status = statuses[j];
        break;
      }
    }
    
    const videoId = extractVideoId(`https://www.tiktok.com/@creator/video/${getRandomInt(700000000, 750000000)}`);
    
    const opportunity: Partial<Opportunity> = {
      videoUrl: `https://www.tiktok.com/@creator/video/${videoId}`,
      videoId,
      platform: 'tiktok',
      productName: product.name,
      productCategory: product.category,
      creatorHandle: creators[i % creators.length],
      views,
      likes,
      comments: commentsCount,
      shares: Math.round(commentsCount * 0.3),
      postedAt: postedAt.toISOString(),
      caption: product.caption,
      hashtags: `#${product.category.toLowerCase()} #viral #must-have`,
      competitionCount: getRandomInt(0, 8),
      productFitScore: getRandomInt(60, 95),
      executionEaseScore: getRandomInt(55, 90),
      status,
      notes: i < 3 ? 'High priority opportunity' : ''
    };
    
    opportunities.push(opportunity);
  }
  
  for (const opp of opportunities) {
    const id = uuidv4();
    const now = new Date().toISOString();
    
    database.prepare(`
      INSERT INTO opportunities (
        id, videoUrl, videoId, platform, productName, productCategory, creatorHandle,
        views, likes, comments, shares, postedAt, caption, hashtags, competitionCount,
        productFitScore, executionEaseScore, status, notes, createdAt, updatedAt
      ) VALUES (
        @id, @videoUrl, @videoId, @platform, @productName, @productCategory, @creatorHandle,
        @views, @likes, @comments, @shares, @postedAt, @caption, @hashtags, @competitionCount,
        @productFitScore, @executionEaseScore, @status, @notes, @createdAt, @updatedAt
      )
    `).run({ ...opp, id, createdAt: now, updatedAt: now });
    
    const commentCount = getRandomInt(25, 60);
    const comments = generateComments(id, commentCount);
    
    for (const comment of comments) {
      database.prepare(`
        INSERT INTO comments (id, opportunityId, text, author, intentTags, createdAt)
        VALUES (@id, @opportunityId, @text, @author, @intentTags, @createdAt)
      `).run({
        id: comment.id,
        opportunityId: comment.opportunityId,
        text: comment.text,
        author: comment.author,
        intentTags: JSON.stringify(comment.intentTags),
        createdAt: comment.createdAt
      });
    }
    
    const postedAt = new Date(opp.postedAt!);
    const hoursSincePosted = (new Date().getTime() - postedAt.getTime()) / (1000 * 60 * 60);
    
    let freshnessScore: number;
    if (hoursSincePosted < 24) freshnessScore = 100;
    else if (hoursSincePosted < 48) freshnessScore = 80;
    else if (hoursSincePosted < 72) freshnessScore = 60;
    else if (hoursSincePosted < 168) freshnessScore = 40;
    else freshnessScore = 20;
    
    const buyerIntentCount = comments.filter(c => 
      c.intentTags.includes('purchase_intent') || c.intentTags.includes('problem_aware')
    ).length;
    const buyerIntentScore = Math.min(100, (buyerIntentCount / comments.length) * 100 * 2);
    
    const competitionScore = Math.max(10, 100 - ((opp.competitionCount || 0) * 15));
    
    const engagementRate = ((opp.likes || 0) + (opp.comments || 0)) / Math.max(1, hoursSincePosted);
    const viralVelocityScore = Math.min(100, engagementRate * 10);
    
    const weights = {
      freshness: 15,
      buyerIntent: 25,
      competition: 15,
      viralVelocity: 15,
      productFit: 15,
      executionEase: 15
    };
    
    const compositeScore = Math.round(
      (freshnessScore * weights.freshness / 100) +
      (buyerIntentScore * weights.buyerIntent / 100) +
      (competitionScore * weights.competition / 100) +
      (viralVelocityScore * weights.viralVelocity / 100) +
      ((opp.productFitScore || 70) * weights.productFit / 100) +
      ((opp.executionEaseScore || 70) * weights.executionEase / 100)
    );
    
    database.prepare(`
      INSERT INTO score_breakdowns (
        opportunityId, freshnessScore, buyerIntentScore, competitionScore,
        viralVelocityScore, productFitScore, executionEaseScore, compositeScore, calculatedAt
      ) VALUES (
        @opportunityId, @freshnessScore, @buyerIntentScore, @competitionScore,
        @viralVelocityScore, @productFitScore, @executionEaseScore, @compositeScore, @calculatedAt
      )
    `).run({
      opportunityId: id,
      freshnessScore,
      buyerIntentScore,
      competitionScore,
      viralVelocityScore,
      productFitScore: opp.productFitScore,
      executionEaseScore: opp.executionEaseScore,
      compositeScore,
      calculatedAt: now
    });
    
    if (opp.status !== 'new') {
      const eventId = uuidv4();
      database.prepare(`
        INSERT INTO workflow_events (id, opportunityId, previousStatus, newStatus, note, createdAt)
        VALUES (@id, @opportunityId, @previousStatus, @newStatus, @note, @createdAt)
      `).run({
        id: eventId,
        opportunityId: id,
        previousStatus: 'new',
        newStatus: opp.status,
        note: `Status changed to ${opp.status}`,
        createdAt: now
      });
    }
  }
  
  console.log('Database seeded successfully!');
}
