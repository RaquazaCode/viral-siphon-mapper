import Database from 'better-sqlite3';
import { v4 as uuidv4 } from 'uuid';
import { 
  Opportunity, 
  Comment, 
  ScoreBreakdown, 
  WorkflowEvent, 
  ScoringWeights, 
  IntentTag,
  DEFAULT_SCORING_WEIGHTS,
  DEFAULT_INTENT_KEYWORDS,
  IntentKeywords
} from '@/types';

let db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!db) {
    db = new Database('./viral-siphon.db');
    db.pragma('journal_mode = WAL');
    initializeDb();
  }
  return db;
}

function initializeDb() {
  const database = getDb();
  
  database.exec(`
    CREATE TABLE IF NOT EXISTS opportunities (
      id TEXT PRIMARY KEY,
      videoUrl TEXT NOT NULL,
      videoId TEXT NOT NULL,
      platform TEXT DEFAULT 'tiktok',
      productName TEXT NOT NULL,
      productCategory TEXT NOT NULL,
      creatorHandle TEXT NOT NULL,
      views INTEGER DEFAULT 0,
      likes INTEGER DEFAULT 0,
      comments INTEGER DEFAULT 0,
      shares INTEGER DEFAULT 0,
      postedAt TEXT NOT NULL,
      caption TEXT DEFAULT '',
      hashtags TEXT DEFAULT '',
      competitionCount INTEGER DEFAULT 0,
      productFitScore INTEGER DEFAULT 70,
      executionEaseScore INTEGER DEFAULT 70,
      status TEXT DEFAULT 'new',
      notes TEXT DEFAULT '',
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS comments (
      id TEXT PRIMARY KEY,
      opportunityId TEXT NOT NULL,
      text TEXT NOT NULL,
      author TEXT DEFAULT '',
      intentTags TEXT DEFAULT '[]',
      createdAt TEXT NOT NULL,
      FOREIGN KEY (opportunityId) REFERENCES opportunities(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS score_breakdowns (
      opportunityId TEXT PRIMARY KEY,
      freshnessScore REAL DEFAULT 0,
      buyerIntentScore REAL DEFAULT 0,
      competitionScore REAL DEFAULT 0,
      viralVelocityScore REAL DEFAULT 0,
      productFitScore REAL DEFAULT 0,
      executionEaseScore REAL DEFAULT 0,
      compositeScore REAL DEFAULT 0,
      calculatedAt TEXT NOT NULL,
      FOREIGN KEY (opportunityId) REFERENCES opportunities(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS workflow_events (
      id TEXT PRIMARY KEY,
      opportunityId TEXT NOT NULL,
      previousStatus TEXT,
      newStatus TEXT NOT NULL,
      note TEXT DEFAULT '',
      createdAt TEXT NOT NULL,
      FOREIGN KEY (opportunityId) REFERENCES opportunities(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);
}

export function getAllOpportunities(): Opportunity[] {
  const database = getDb();
  const rows = database.prepare('SELECT * FROM opportunities ORDER BY updatedAt DESC').all() as Opportunity[];
  return rows;
}

export function getOpportunityById(id: string): Opportunity | null {
  const database = getDb();
  const row = database.prepare('SELECT * FROM opportunities WHERE id = ?').get(id) as Opportunity | undefined;
  return row || null;
}

export function createOpportunity(data: Omit<Opportunity, 'id' | 'createdAt' | 'updatedAt'>): Opportunity {
  const database = getDb();
  const id = uuidv4();
  const now = new Date().toISOString();
  
  const stmt = database.prepare(`
    INSERT INTO opportunities (
      id, videoUrl, videoId, platform, productName, productCategory, creatorHandle,
      views, likes, comments, shares, postedAt, caption, hashtags, competitionCount,
      productFitScore, executionEaseScore, status, notes, createdAt, updatedAt
    ) VALUES (
      @id, @videoUrl, @videoId, @platform, @productName, @productCategory, @creatorHandle,
      @views, @likes, @comments, @shares, @postedAt, @caption, @hashtags, @competitionCount,
      @productFitScore, @executionEaseScore, @status, @notes, @createdAt, @updatedAt
    )
  `);
  
  stmt.run({ ...data, id, createdAt: now, updatedAt: now });
  
  const opportunity = getOpportunityById(id);
  if (opportunity) {
    recalculateScores(opportunity.id);
  }
  
  return opportunity!;
}

export function updateOpportunity(id: string, data: Partial<Opportunity>): Opportunity | null {
  const database = getDb();
  const existing = getOpportunityById(id);
  if (!existing) return null;
  
  const updated = { ...existing, ...data, updatedAt: new Date().toISOString() };
  
  const stmt = database.prepare(`
    UPDATE opportunities SET
      videoUrl = @videoUrl,
      videoId = @videoId,
      platform = @platform,
      productName = @productName,
      productCategory = @productCategory,
      creatorHandle = @creatorHandle,
      views = @views,
      likes = @likes,
      comments = @comments,
      shares = @shares,
      postedAt = @postedAt,
      caption = @caption,
      hashtags = @hashtags,
      competitionCount = @competitionCount,
      productFitScore = @productFitScore,
      executionEaseScore = @executionEaseScore,
      status = @status,
      notes = @notes,
      updatedAt = @updatedAt
    WHERE id = @id
  `);
  
  stmt.run(updated);
  recalculateScores(id);
  
  return getOpportunityById(id);
}

export function deleteOpportunity(id: string): boolean {
  const database = getDb();
  const result = database.prepare('DELETE FROM opportunities WHERE id = ?').run(id);
  return result.changes > 0;
}

export function getCommentsByOpportunityId(opportunityId: string): Comment[] {
  const database = getDb();
  const rows = database.prepare('SELECT * FROM comments WHERE opportunityId = ?').all(opportunityId) as any[];
  return rows.map(row => ({
    ...row,
    intentTags: JSON.parse(row.intentTags || '[]')
  }));
}

export function addComment(opportunityId: string, text: string, author: string = ''): Comment {
  const database = getDb();
  const id = uuidv4();
  const intentTags = detectIntentTags(text);
  const now = new Date().toISOString();
  
  const stmt = database.prepare(`
    INSERT INTO comments (id, opportunityId, text, author, intentTags, createdAt)
    VALUES (@id, @opportunityId, @text, @author, @intentTags, @createdAt)
  `);
  
  stmt.run({
    id,
    opportunityId,
    text,
    author,
    intentTags: JSON.stringify(intentTags),
    createdAt: now
  });
  
  recalculateScores(opportunityId);
  
  return {
    id,
    opportunityId,
    text,
    author,
    intentTags,
    createdAt: now
  };
}

export function addComments(opportunityId: string, comments: string[]): Comment[] {
  return comments.map(text => addComment(opportunityId, text));
}

export function updateCommentIntentTags(commentId: string, intentTags: IntentTag[]): Comment | null {
  const database = getDb();
  const stmt = database.prepare('UPDATE comments SET intentTags = ? WHERE id = ?');
  stmt.run(JSON.stringify(intentTags), commentId);
  
  const row = database.prepare('SELECT * FROM comments WHERE id = ?').get(commentId) as any;
  if (!row) return null;
  
  const comment: Comment = {
    ...row,
    intentTags: JSON.parse(row.intentTags || '[]')
  };
  
  recalculateScores(comment.opportunityId);
  
  return comment;
}

export function deleteComment(id: string): boolean {
  const database = getDb();
  const comment = database.prepare('SELECT opportunityId FROM comments WHERE id = ?').get(id) as { opportunityId: string } | undefined;
  const result = database.prepare('DELETE FROM comments WHERE id = ?').run(id);
  
  if (result.changes > 0 && comment) {
    recalculateScores(comment.opportunityId);
  }
  
  return result.changes > 0;
}

export function getScoreBreakdown(opportunityId: string): ScoreBreakdown | null {
  const database = getDb();
  return database.prepare('SELECT * FROM score_breakdowns WHERE opportunityId = ?').get(opportunityId) as ScoreBreakdown | undefined || null;
}

function recalculateScores(opportunityId: string) {
  const opportunity = getOpportunityById(opportunityId);
  if (!opportunity) return;
  
  const comments = getCommentsByOpportunityId(opportunityId);
  const settings = getSettings();
  const weights = settings.scoringWeights || DEFAULT_SCORING_WEIGHTS;
  
  const postedAt = new Date(opportunity.postedAt);
  const now = new Date();
  const hoursSincePosted = (now.getTime() - postedAt.getTime()) / (1000 * 60 * 60);
  
  let freshnessScore: number;
  if (hoursSincePosted < 24) freshnessScore = 100;
  else if (hoursSincePosted < 48) freshnessScore = 80;
  else if (hoursSincePosted < 72) freshnessScore = 60;
  else if (hoursSincePosted < 168) freshnessScore = 40;
  else freshnessScore = 20;
  
  const buyerIntentComments = comments.filter(c => 
    c.intentTags.includes('purchase_intent') || 
    c.intentTags.includes('problem_aware')
  ).length;
  const buyerIntentScore = comments.length > 0 
    ? Math.min(100, (buyerIntentComments / comments.length) * 100 * 2)
    : 0;
  
  const competitionScore = Math.max(10, 100 - (opportunity.competitionCount * 15));
  
  const engagementRate = (opportunity.likes + opportunity.comments) / Math.max(1, hoursSincePosted);
  const viralVelocityScore = Math.min(100, engagementRate * 10);
  
  const breakdown: ScoreBreakdown = {
    opportunityId,
    freshnessScore,
    buyerIntentScore,
    competitionScore,
    viralVelocityScore,
    productFitScore: opportunity.productFitScore,
    executionEaseScore: opportunity.executionEaseScore,
    compositeScore: 0,
    calculatedAt: new Date().toISOString()
  };
  
  breakdown.compositeScore = Math.round(
    (breakdown.freshnessScore * weights.freshness / 100) +
    (breakdown.buyerIntentScore * weights.buyerIntent / 100) +
    (breakdown.competitionScore * weights.competition / 100) +
    (breakdown.viralVelocityScore * weights.viralVelocity / 100) +
    (breakdown.productFitScore * weights.productFit / 100) +
    (breakdown.executionEaseScore * weights.executionEase / 100)
  );
  
  const database = getDb();
  database.prepare(`
    INSERT OR REPLACE INTO score_breakdowns (
      opportunityId, freshnessScore, buyerIntentScore, competitionScore,
      viralVelocityScore, productFitScore, executionEaseScore, compositeScore, calculatedAt
    ) VALUES (
      @opportunityId, @freshnessScore, @buyerIntentScore, @competitionScore,
      @viralVelocityScore, @productFitScore, @executionEaseScore, @compositeScore, @calculatedAt
    )
  `).run(breakdown);
}

export function getWorkflowEvents(opportunityId: string): WorkflowEvent[] {
  const database = getDb();
  return database.prepare('SELECT * FROM workflow_events WHERE opportunityId = ? ORDER BY createdAt DESC').all(opportunityId) as WorkflowEvent[];
}

export function addWorkflowEvent(
  opportunityId: string, 
  previousStatus: string | null, 
  newStatus: string, 
  note: string = ''
): WorkflowEvent {
  const database = getDb();
  const id = uuidv4();
  const now = new Date().toISOString();
  
  const stmt = database.prepare(`
    INSERT INTO workflow_events (id, opportunityId, previousStatus, newStatus, note, createdAt)
    VALUES (@id, @opportunityId, @previousStatus, @newStatus, @note, @createdAt)
  `);
  
  stmt.run({ id, opportunityId, previousStatus, newStatus, note, createdAt: now });
  
  updateOpportunity(opportunityId, { status: newStatus as any });
  
  return { id, opportunityId, previousStatus: previousStatus as any, newStatus: newStatus as any, note, createdAt: now };
}

export function getSettings(): { scoringWeights: ScoringWeights; intentKeywords: IntentKeywords } {
  const database = getDb();
  
  const weightsRow = database.prepare('SELECT value FROM settings WHERE key = ?').get('scoringWeights') as { value: string } | undefined;
  const keywordsRow = database.prepare('SELECT value FROM settings WHERE key = ?').get('intentKeywords') as { value: string } | undefined;
  
  return {
    scoringWeights: weightsRow ? JSON.parse(weightsRow.value) : DEFAULT_SCORING_WEIGHTS,
    intentKeywords: keywordsRow ? JSON.parse(keywordsRow.value) : DEFAULT_INTENT_KEYWORDS
  };
}

export function saveSettings(scoringWeights: ScoringWeights, intentKeywords: IntentKeywords): void {
  const database = getDb();
  
  database.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run('scoringWeights', JSON.stringify(scoringWeights));
  database.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run('intentKeywords', JSON.stringify(intentKeywords));
  
  const opportunities = getAllOpportunities();
  opportunities.forEach(opp => recalculateScores(opp.id));
}

function detectIntentTags(text: string): IntentTag[] {
  const settings = getSettings();
  const keywords = settings.intentKeywords || DEFAULT_INTENT_KEYWORDS;
  const lowerText = text.toLowerCase();
  
  const tags: IntentTag[] = [];
  
  for (const [tag, keywordList] of Object.entries(keywords)) {
    for (const keyword of keywordList) {
      if (lowerText.includes(keyword.toLowerCase())) {
        tags.push(tag as IntentTag);
        break;
      }
    }
  }
  
  if (tags.length === 0) {
    tags.push('irrelevant');
  }
  
  return tags;
}

export function exportOpportunities(): Opportunity[] {
  return getAllOpportunities();
}

export function importOpportunities(opportunities: Partial<Opportunity>[]): number {
  let imported = 0;
  
  for (const opp of opportunities) {
    try {
      createOpportunity({
        videoUrl: opp.videoUrl || '',
        videoId: opp.videoId || '',
        platform: opp.platform || 'tiktok',
        productName: opp.productName || '',
        productCategory: opp.productCategory || '',
        creatorHandle: opp.creatorHandle || '',
        views: opp.views || 0,
        likes: opp.likes || 0,
        comments: opp.comments || 0,
        shares: opp.shares || 0,
        postedAt: opp.postedAt || new Date().toISOString(),
        caption: opp.caption || '',
        hashtags: opp.hashtags || '',
        competitionCount: opp.competitionCount || 0,
        productFitScore: opp.productFitScore || 70,
        executionEaseScore: opp.executionEaseScore || 70,
        status: opp.status || 'new',
        notes: opp.notes || ''
      });
      imported++;
    } catch (e) {
      console.error('Failed to import opportunity:', e);
    }
  }
  
  return imported;
}

export function clearAllData(): void {
  const database = getDb();
  database.exec('DELETE FROM workflow_events');
  database.exec('DELETE FROM comments');
  database.exec('DELETE FROM score_breakdowns');
  database.exec('DELETE FROM opportunities');
}
