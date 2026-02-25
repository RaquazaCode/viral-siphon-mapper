import { 
  IntentTag, 
  IntentCluster, 
  ReplyAngle,
  Comment,
  Opportunity,
  DEFAULT_INTENT_KEYWORDS
} from '@/types';

export function clusterComments(comments: Comment[]): IntentCluster[] {
  const clusterMap: Record<string, Comment[]> = {};
  
  for (const comment of comments) {
    for (const tag of comment.intentTags) {
      if (!clusterMap[tag]) {
        clusterMap[tag] = [];
      }
      clusterMap[tag].push(comment);
    }
  }
  
  const importanceOrder: IntentTag[] = [
    'purchase_intent',
    'problem_aware',
    'social_proof',
    'objection',
    'price_sensitivity',
    'use_case',
    'comparison',
    'feature_question',
    'shipping',
    'urgency',
    'negative',
    'irrelevant'
  ];
  
  const clusters: IntentCluster[] = Object.entries(clusterMap).map(([intent, clusterComments]) => {
    const importance = importanceOrder.indexOf(intent as IntentTag);
    return {
      intent: intent as IntentTag,
      count: clusterComments.length,
      comments: clusterComments,
      importance: importance === -1 ? 99 : importance
    };
  });
  
  return clusters.sort((a, b) => a.importance - b.importance);
}

export function getTopClusters(comments: Comment[], count: number = 3): IntentCluster[] {
  return clusterComments(comments).slice(0, count);
}

export function getIntentSummary(clusters: IntentCluster[]): string {
  if (clusters.length === 0) return 'No intent data yet';
  
  const top = clusters[0];
  const intentLabels: Record<IntentTag, string> = {
    purchase_intent: 'High purchase intent',
    problem_aware: 'Problem-aware customers',
    social_proof: 'Seeking social proof',
    objection: 'Skepticism/objections',
    price_sensitivity: 'Price-conscious',
    use_case: 'Use case questions',
    comparison: 'Comparing alternatives',
    feature_question: 'Feature inquiries',
    shipping: 'Shipping/availability',
    urgency: 'FOMO/urgency',
    negative: 'Negative sentiment',
    irrelevant: 'General engagement'
  };
  
  const label = intentLabels[top.intent] || top.intent;
  const percentage = Math.round((top.count / clusters.reduce((sum, c) => sum + c.count, 0)) * 100);
  
  return `${label} (${percentage}% of intent signals)`;
}

export function generateReplyAngles(
  clusters: IntentCluster[],
  productName: string,
  productCategory: string
): ReplyAngle[] {
  if (clusters.length === 0) {
    return getDefaultAngles(productName, productCategory);
  }
  
  const angles: ReplyAngle[] = [];
  const topIntent = clusters[0].intent;
  
  switch (topIntent) {
    case 'purchase_intent':
      angles.push(...generateDirectDemoAngles(productName, productCategory));
      angles.push(...generatePriceValueAngles(productName, productCategory));
      break;
      
    case 'problem_aware':
      angles.push(...generateUseCaseProofAngles(productName, productCategory));
      angles.push(...generateDirectDemoAngles(productName, productCategory));
      break;
      
    case 'social_proof':
      angles.push(...generateSocialProofAngles(productName, productCategory));
      angles.push(...generateWatchBeforeBuyingAngles(productName, productCategory));
      break;
      
    case 'objection':
      angles.push(...generateObjectionHandlingAngles(productName, productCategory));
      angles.push(...generateComparisonAngles(productName, productCategory));
      break;
      
    case 'price_sensitivity':
      angles.push(...generatePriceValueAngles(productName, productCategory));
      angles.push(...generateComparisonAngles(productName, productCategory));
      break;
      
    case 'use_case':
      angles.push(...generateUseCaseProofAngles(productName, productCategory));
      angles.push(...generateDirectDemoAngles(productName, productCategory));
      break;
      
    case 'comparison':
      angles.push(...generateComparisonAngles(productName, productCategory));
      break;
      
    default:
      angles.push(...getDefaultAngles(productName, productCategory));
  }
  
  return angles.slice(0, 5);
}

function generateDirectDemoAngles(productName: string, productCategory: string): ReplyAngle[] {
  return [
    {
      type: 'direct_demo',
      hook: `See ${productName} in action 👀`,
      openingShot: 'Close-up product shot with natural lighting',
      proofElement: 'Before/after or side-by-side comparison',
      ctaStyle: 'direct',
      rationale: 'Strong purchase intent signals - show the product working'
    },
    {
      type: 'direct_demo',
      hook: `POV: You finally try ${productName} 😮`,
      openingShot: 'First-person POV using the product',
      proofElement: 'Real reaction and results',
      ctaStyle: 'soft',
      rationale: 'Capture the viral curiosity momentum'
    }
  ];
}

function generateObjectionHandlingAngles(productName: string, productCategory: string): ReplyAngle[] {
  return [
    {
      type: 'objection_handling',
      hook: `Does ${productName} actually work? Let me show you...`,
      openingShot: 'Address the objection directly on camera',
      proofElement: 'Demonstration with honest results',
      ctaStyle: 'direct',
      rationale: 'Objections present opportunity to build trust'
    },
    {
      type: 'objection_handling',
      hook: `I was skeptical too, but...`,
      openingShot: 'Share personal skepticism then prove wrong',
      proofElement: 'Real results, honest cons',
      ctaStyle: 'soft',
      rationale: 'Relatable skepticism converts better than hype'
    }
  ];
}

function generateComparisonAngles(productName: string, productCategory: string): ReplyAngle[] {
  return [
    {
      type: 'comparison',
      hook: `${productName} vs the expensive brand: worth it?`,
      openingShot: 'Side-by-side or comparison setup',
      proofElement: 'Feature/result comparison',
      ctaStyle: 'direct',
      rationale: 'Price-sensitive audience wants value confirmation'
    }
  ];
}

function generateUseCaseProofAngles(productName: string, productCategory: string): ReplyAngle[] {
  return [
    {
      type: 'use_case_proof',
      hook: `Will ${productName} work for [specific problem]?`,
      openingShot: 'Address specific use case directly',
      proofElement: 'Demo for that exact use case',
      ctaStyle: 'soft',
      rationale: 'Use case questions indicate high purchase intent'
    },
    {
      type: 'use_case_proof',
      hook: `For those asking about [use case]...`,
      openingShot: 'Direct response to comment',
      proofElement: 'Targeted demonstration',
      ctaStyle: 'direct',
      rationale: 'Reply directly to the question in comments'
    }
  ];
}

function generateWatchBeforeBuyingAngles(productName: string, productCategory: string): ReplyAngle[] {
  return [
    {
      type: 'watch_before_buying',
      hook: `Watch this before you buy ${productName}...`,
      openingShot: 'Honest setup - what to expect',
      proofElement: 'Real pros AND cons',
      ctaStyle: 'soft',
      rationale: 'Social proof seekers appreciate honest approach'
    },
    {
      type: 'watch_before_buying',
      hook: `My honest ${productName} review (no filter)`,
      openingShot: 'No edits, raw results',
      proofElement: 'Unfiltered demonstration',
      ctaStyle: 'direct',
      rationale: 'Authenticity builds trust with skeptical audience'
    }
  ];
}

function generatePriceValueAngles(productName: string, productCategory: string): ReplyAngle[] {
  return [
    {
      type: 'price_value',
      hook: `Is ${productName} worth the price?`,
      openingShot: 'Value proposition statement',
      proofElement: 'Cost per use or value breakdown',
      ctaStyle: 'direct',
      rationale: 'Price-sensitive audience needs value confirmation'
    }
  ];
}

function generateSocialProofAngles(productName: string, productCategory: string): ReplyAngle[] {
  return [
    {
      type: 'direct_demo',
      hook: `My ${productName} results after 30 days...`,
      openingShot: 'Timeline or progress montage',
      proofElement: 'Before/after with timestamps',
      ctaStyle: 'direct',
      rationale: 'Social proof seekers want to see real results'
    }
  ];
}

function getDefaultAngles(productName: string, productCategory: string): ReplyAngle[] {
  return [
    {
      type: 'direct_demo',
      hook: `This ${productName} is blowing up 🔥`,
      openingShot: 'Quick product intro',
      proofElement: 'Highlight key feature',
      ctaStyle: 'direct',
      rationale: 'Generic high-engagement angle'
    },
    {
      type: 'watch_before_buying',
      hook: `Things I wish I knew before buying ${productName}...`,
      openingShot: 'Honest list format',
      proofElement: 'Real pros and cons',
      ctaStyle: 'soft',
      rationale: 'Universal appeal - honesty converts'
    },
    {
      type: 'unboxing',
      hook: `Unboxing ${productName} so you don't have to`,
      openingShot: 'Full unboxing sequence',
      proofElement: 'What you actually get',
      ctaStyle: 'soft',
      rationale: 'Reduces purchase anxiety'
    }
  ];
}

export function getSuggestedHooks(angles: ReplyAngle[]): string[] {
  return angles.map(angle => angle.hook);
}

export function getRisksAndNotes(
  clusters: IntentCluster[],
  opportunity: { competitionCount: number; views: number }
): string[] {
  const risks: string[] = [];
  
  if (opportunity.competitionCount > 5) {
    risks.push('High competition - many reply videos already exist');
  }
  
  if (opportunity.views > 1000000) {
    risks.push('Very high views may indicate saturated audience');
  }
  
  const negativeCluster = clusters.find(c => c.intent === 'negative');
  if (negativeCluster && negativeCluster.count > clusters.reduce((s, c) => s + c.count, 0) * 0.2) {
    risks.push('High negative sentiment - product may have issues');
  }
  
  const purchaseCluster = clusters.find(c => c.intent === 'purchase_intent');
  if (!purchaseCluster || purchaseCluster.count < 3) {
    risks.push('Low purchase intent signals - may not convert well');
  }
  
  return risks;
}
