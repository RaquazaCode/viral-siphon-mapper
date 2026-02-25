export type WorkflowStatus = 
  | 'new'
  | 'reviewing'
  | 'ready_to_script'
  | 'scripted'
  | 'filming'
  | 'posted'
  | 'monitoring'
  | 'converted'
  | 'dead';

export type IntentTag = 
  | 'purchase_intent'
  | 'price_sensitivity'
  | 'objection'
  | 'comparison'
  | 'use_case'
  | 'shipping'
  | 'problem_aware'
  | 'social_proof'
  | 'feature_question'
  | 'urgency'
  | 'negative'
  | 'irrelevant';

export type Platform = 'tiktok' | 'instagram' | 'youtube';

export interface Opportunity {
  id: string;
  videoUrl: string;
  videoId: string;
  platform: Platform;
  productName: string;
  productCategory: string;
  creatorHandle: string;
  views: number;
  likes: number;
  comments: number;
  shares: number;
  postedAt: string;
  caption: string;
  hashtags: string;
  competitionCount: number;
  productFitScore: number;
  executionEaseScore: number;
  status: WorkflowStatus;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface Comment {
  id: string;
  opportunityId: string;
  text: string;
  author: string;
  intentTags: IntentTag[];
  createdAt: string;
}

export interface ScoreBreakdown {
  opportunityId: string;
  freshnessScore: number;
  buyerIntentScore: number;
  competitionScore: number;
  viralVelocityScore: number;
  productFitScore: number;
  executionEaseScore: number;
  compositeScore: number;
  calculatedAt: string;
}

export interface WorkflowEvent {
  id: string;
  opportunityId: string;
  previousStatus: WorkflowStatus | null;
  newStatus: WorkflowStatus;
  note: string;
  createdAt: string;
}

export interface ScoringWeights {
  freshness: number;
  buyerIntent: number;
  competition: number;
  viralVelocity: number;
  productFit: number;
  executionEase: number;
}

export interface IntentCluster {
  intent: IntentTag;
  count: number;
  comments: Comment[];
  importance: number;
}

export interface ReplyAngle {
  type: 'direct_demo' | 'objection_handling' | 'comparison' | 'use_case_proof' | 'watch_before_buying' | 'price_value' | 'unboxing';
  hook: string;
  openingShot: string;
  proofElement: string;
  ctaStyle: 'soft' | 'direct';
  rationale: string;
}

export interface IntentKeywords {
  [key: string]: string[];
}

export const DEFAULT_SCORING_WEIGHTS: ScoringWeights = {
  freshness: 15,
  buyerIntent: 25,
  competition: 15,
  viralVelocity: 15,
  productFit: 15,
  executionEase: 15,
};

export const DEFAULT_INTENT_KEYWORDS: IntentKeywords = {
  purchase_intent: ['buy', 'link', 'where to get', 'where can i', 'need this', 'want this', 'get mine', 'ordered', 'purchased', 'shop', 'cart', 'checkout', 'in bio'],
  price_sensitivity: ['how much', 'price', 'expensive', 'cheap', 'worth it', 'value', 'cost', 'affordable', 'budget', 'sale', 'discount', 'deal'],
  objecti

: ['does it work', 'fake', 'scam', 'real', 'fake', 'truth', 'honest', 'review', 'ripoff', 'waste', 'legit', 'suspect'],
  comparison: ['better than', 'vs', 'versus', 'compare', 'difference', 'compared to', 'instead of', 'other products'],
  use_case: ['for hair', 'for skin', 'for face', 'will this work', 'can i use', 'suitable', '适合', 'for sensitive', 'for dry', 'for oily'],
  shipping: ['ship', 'shipping', 'delivery', 'arrive', 'when will', 'available', 'out of stock', 'restock', 'uk', 'us', 'worldwide'],
  problem_aware: ['i have this', 'i deal with', 'my problem', 'needed this', 'finally', 'solves', 'fixes', 'helps with', 'struggle', 'suffer'],
  social_proof: ['anyone tried', 'reviews', 'results', 'does anyone', 'has anyone', 'real results', 'before and after', 'proof', 'testimonials'],
  feature_question: ['what material', 'battery', 'size', 'color', 'how long', 'does it have', 'features', 'specs', 'dimensions'],
  urgency: ['limited', 'selling out', 'hurry', 'fast', 'running out', 'only', 'today', 'ends soon', 'last chance'],
  negative: ['terrible', 'worst', 'hate', 'regret', 'awful', 'disappointed', 'broken', 'stop', 'cancel', 'refund'],
  irrelevant: ['lol', '😂', '🔥', '❤️', '💀', 'lol', 'omg', 'wtf', 'random', 'off topic'],
};

export const CATEGORIES = [
  'Skincare',
  'Fitness',
  'Home',
  'Tech',
  'Beauty',
  'Fashion',
  'Food',
  'Pets',
  'Health',
  'Other'
];

export const STATUS_LABELS: Record<WorkflowStatus, string> = {
  new: 'New',
  reviewing: 'Reviewing',
  ready_to_script: 'Ready to Script',
  scripted: 'Scripted',
  filming: 'Filming',
  posted: 'Posted',
  monitoring: 'Monitoring',
  converted: 'Converted',
  dead: 'Dead',
};
