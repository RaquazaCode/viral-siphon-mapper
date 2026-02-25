# Viral Siphon Mapper - Specification Document

## Project Overview
- **Project Name**: Viral Siphon Mapper (Reply Video Arbitrage Tracker)
- **Type**: Web Application (MVP)
- **Core Functionality**: Help TikTok Shop affiliate creators identify viral TOF (top-of-funnel) product videos and convert them into BOF (bottom-of-funnel) reply video opportunities
- **Target Users**: TikTok Shop affiliate creators looking for reply video opportunities

## Tech Stack
- **Framework**: Next.js 14 with App Router
- **Language**: TypeScript
- **Styling**: CSS Modules with custom properties
- **Database**: SQLite (better-sqlite3) for local storage
- **State Management**: React Context + Server Actions

## UI/UX Specification

### Color Palette
```css
--bg-primary: #0a0a0b;
--bg-secondary: #111113;
--bg-tertiary: #18181b;
--bg-elevated: #1f1f23;
--border-subtle: #27272a;
--border-default: #3f3f46;
--text-primary: #fafafa;
--text-secondary: #a1a1aa;
--text-muted: #71717a;
--accent-primary: #22d3ee;
--accent-primary-hover: #06b6d4;
--accent-success: #10b981;
--accent-warning: #f59e0b;
--accent-danger: #ef4444;
--accent-purple: #a855f7;
--score-high: #22c55e;
--score-medium: #eab308;
--score-low: #ef4444;
```

### Typography
- **Font Family**: "IBM Plex Sans", system-ui, sans-serif
- **Monospace**: "IBM Plex Mono", monospace
- **Headings**: 
  - H1: 28px, 700 weight
  - H2: 22px, 600 weight
  - H3: 16px, 600 weight
- **Body**: 14px, 400 weight
- **Small**: 12px, 400 weight

### Layout Structure
- **Sidebar**: Fixed left, 240px width, contains navigation
- **Main Content**: Fluid width, max-width 1600px centered
- **Detail Panel**: Slide-in from right, 600px width
- **Breakpoints**:
  - Desktop: > 1200px
  - Tablet: 768px - 1200px
  - Mobile: < 768px (not primary target)

### Components

#### Dashboard Table
- Sticky header row
- Alternating row backgrounds (#111113 / #18181b)
- Hover state: #1f1f23 with left accent border
- Clickable rows with subtle transition
- Column sorting indicators (arrows)
- Filter pills above table
- Search bar with keyboard shortcut hint

#### Score Badges
- Pill-shaped, 24px height
- Color-coded by score range:
  - 80-100: Green (#22c55e)
  - 50-79: Yellow (#eab308)
  - 0-49: Red (#ef4444)
- Tooltip on hover showing breakdown

#### Status Badges
- Pill-shaped with subtle background
- Colors:
  - New: Cyan (#22d3ee)
  - Reviewing: Purple (#a855f7)
  - Ready to Script: Blue (#3b82f6)
  - Scripted: Indigo (#6366f1)
  - Filming: Orange (#f59e0b)
  - Posted: Green (#10b981)
  - Monitoring: Teal (#14b8a6)
  - Converted: Emerald (#059669)
  - Dead: Gray (#6b7280)

#### Buttons
- Primary: Cyan background, dark text
- Secondary: Transparent with border
- Ghost: No background, subtle hover
- All with 6px border-radius, 150ms transitions

#### Detail Panel
- Slide-in animation (200ms ease-out)
- Close button top-right
- Sections with clear dividers
- Tab navigation for sub-sections
- Sticky header with opportunity summary

### Animations
- Page transitions: 150ms fade
- Row hover: 100ms background transition
- Panel slide: 200ms ease-out
- Score updates: 300ms spring
- Button interactions: 150ms

## Functionality Specification

### Core Features

#### 1. Opportunity Dashboard
- Display all opportunities in sortable table
- Default sort: Opportunity Score (descending)
- Quick filters: All, Fresh (<24h), High Intent, Low Competition, Ready to Script
- Search across: product name, creator handle, video ID
- Column visibility toggle
- Bulk actions: change status, delete

#### 2. Opportunity Detail View
- **Source Video Section**: URL, metrics, timestamp, caption, hashtags
- **Comment Analysis**: List with intent tags, clustering summary
- **Opportunity Intelligence**: Intent clusters, objections, scores, recommendations
- **Execution Assets**: Hooks, script outline, CTA suggestions
- **Workflow Tracking**: Status, history timeline, notes

#### 3. Comment Intent System
**Intent Categories (12)**:
1. Purchase Intent - "where can I buy", "link in bio", "need this"
2. Price Sensitivity - "how much", "expensive", "worth it"
3. Objection/Skepticism - "does it work", "scam", "fake"
4. Comparison - "better than", "vs", "difference"
5. Use Case Clarification - "for curly hair", "for sensitive skin"
6. Shipping/Availability - "ship to", "available", "out of stock"
7. Problem-Aware Pain - "I have this problem", "needed this"
8. Social Proof Request - "anyone tried", "reviews", "results"
9. Feature Question - "what material", "battery life", "size"
10. Urgency/FOMO - "limited", "selling out", " hurry"
11. Negative Sentiment - "terrible", "waste", "regret"
12. Irrelevant/Noise - spam, off-topic

**Clustering Logic (MVP)**:
- Rule-based keyword matching (case-insensitive)
- Configurable keyword lists per intent
- Cluster = group of comments with same intent tag
- Priority ranking: Purchase Intent > Problem-Aware > Social Proof > Questions

#### 4. Scoring Engine
**Individual Scores (0-100)**:
- **Freshness Score**: Based on hours since posted
  - < 24h = 100, < 48h = 80, < 72h = 60, < 168h = 40, > 168h = 20
- **Buyer Intent Score**: (buyer_intent_comments / total_comments) * 100, capped at 100
- **Competition Score**: 100 - (reply_videos_count * 15), min 10
- **Viral Velocity Score**: ((likes + comments) / hours_live) * 10, normalized 0-100
- **Product Fit Score**: Manual input (default 70)
- **Execution Ease Score**: Manual input (default 70)

**Composite Score Formula**:
```
Opportunity Score = 
  (Freshness * Wf) + 
  (BuyerIntent * Wi) + 
  (Competition * Wc) + 
  (ViralVelocity * Wv) + 
  (ProductFit * Wp) + 
  (ExecutionEase * We)
```
Where weights sum to 100 (default weights in settings)

#### 5. Reply Angle Recommendations
**Angle Types**:
1. Direct Demo - Show product in action, prove it works
2. Objection Handling - Address skepticism directly
3. Comparison - Show why better than alternatives
4. Use Case Proof - Demonstrate for specific use case
5. "Watch Before Buying" - Honest review/caveats
6. Price/Value Case - Justify the price point
7. Unboxing Experience - Build excitement

**Generation Logic**:
- Primary angle: Based on top intent cluster
- Secondary angle: Based on second-most common intent
- Hook suggestions: 3-5 variations per angle
- CTA style: Soft (comment reply) vs Direct (link in bio)

#### 6. Workflow Status Tracking
**Statuses**: New → Reviewing → Ready to Script → Scripted → Filming → Posted → Monitoring → Converted

**History Log**:
- Timestamp
- Previous status → New status
- Optional note
- User (single user for MVP)

#### 7. Manual Data Entry
- **Add Opportunity Form**: 
  - Video URL (required)
  - Product Name (required)
  - Category (dropdown)
  - Creator Handle (required)
  - Metrics: Views, Likes, Comments, Shares
  - Post Date/Time
  - Caption/Transcript (textarea)
  - Hashtags (comma-separated)
  - Competition count (reply videos seen)
  - Product Fit (slider 0-100)
  - Execution Ease (slider 0-100)
- **Import Comments**: Textarea (one per line) or paste CSV
- **CSV Import/Export**: Full opportunities table

#### 8. Settings Panel
- **Scoring Weights**: 6 sliders (must sum to 100)
- **Intent Keywords**: Editable keyword lists per intent
- **Status Labels**: View/rename (keep same count)
- **Angle Templates**: View/edit suggestion templates
- **Data Management**: Export all, Import CSV, Clear data

### Data Model

```typescript
// Core Entities
interface Opportunity {
  id: string;
  videoUrl: string;
  videoId: string;
  platform: 'tiktok' | 'instagram' | 'youtube';
  productName: string;
  productCategory: string;
  creatorHandle: string;
  views: number;
  likes: number;
  comments: number;
  shares: number;
  postedAt: Date;
  caption: string;
  hashtags: string[];
  competitionCount: number;
  productFitScore: number;
  executionEaseScore: number;
  status: WorkflowStatus;
  notes: string;
  createdAt: Date;
  updatedAt: Date;
}

interface Comment {
  id: string;
  opportunityId: string;
  text: string;
  author: string;
  intentTags: IntentTag[];
  createdAt: Date;
}

type IntentTag = 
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

interface ScoreBreakdown {
  opportunityId: string;
  freshnessScore: number;
  buyerIntentScore: number;
  competitionScore: number;
  viralVelocityScore: number;
  productFitScore: number;
  executionEaseScore: number;
  compositeScore: number;
  calculatedAt: Date;
}

interface WorkflowEvent {
  id: string;
  opportunityId: string;
  previousStatus: WorkflowStatus | null;
  newStatus: WorkflowStatus;
  note: string;
  createdAt: Date;
}

interface Settings {
  scoringWeights: {
    freshness: number;
    buyerIntent: number;
    competition: number;
    viralVelocity: number;
    productFit: number;
    executionEase: number;
  };
  intentKeywords: Record<IntentTag, string[]>;
}
```

### Seed Data Requirements
- 12 sample opportunities across different categories
- Categories: Skincare, Fitness, Home, Tech, Beauty, Fashion, Food, Pets
- Mix of statuses (mostly New, some Reviewing, a few Posted)
- Each opportunity: 20-50 sample comments with varied intents
- Realistic metrics and timestamps (some recent, some older)

## Acceptance Criteria

### Visual Checkpoints
- [ ] Dark theme renders correctly with all colors matching spec
- [ ] Table is scrollable with sticky header
- [ ] Score badges show correct colors based on value ranges
- [ ] Status badges are color-coded correctly
- [ ] Detail panel slides in smoothly from right
- [ ] All hover states and transitions work

### Functional Checkpoints
- [ ] Can add new opportunity via form
- [ ] Can import comments manually
- [ ] Intent clustering auto-tags comments
- [ ] Scores calculate correctly with default weights
- [ ] Can change opportunity status
- [ ] Status history logs correctly
- [ ] Sorting works on all columns
- [ ] Filtering shows correct results
- [ ] Search finds opportunities by product/creator
- [ ] Settings changes affect scoring
- [ ] CSV export downloads correctly
- [ ] CSV import creates opportunities

### Performance
- [ ] Page loads in < 2 seconds
- [ ] Table renders 100+ rows smoothly
- [ ] Detail panel opens in < 200ms
