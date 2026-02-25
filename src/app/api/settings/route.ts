import { NextRequest, NextResponse } from 'next/server';
import { getSettings, saveSettings, exportOpportunities, importOpportunities, clearAllData } from '@/lib/db';
import { DEFAULT_SCORING_WEIGHTS, DEFAULT_INTENT_KEYWORDS } from '@/types';

export async function GET() {
  try {
    const settings = getSettings();
    return NextResponse.json(settings);
  } catch (error) {
    console.error('Error fetching settings:', error);
    return NextResponse.json({ error: 'Failed to fetch settings' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action');
    
    if (action === 'save') {
      const { scoringWeights, intentKeywords } = await request.json();
      saveSettings(scoringWeights, intentKeywords);
      return NextResponse.json({ success: true });
    }
    
    if (action === 'export') {
      const opportunities = exportOpportunities();
      return NextResponse.json({ opportunities });
    }
    
    if (action === 'import') {
      const { opportunities } = await request.json();
      const count = importOpportunities(opportunities);
      return NextResponse.json({ imported: count });
    }
    
    if (action === 'clear') {
      clearAllData();
      return NextResponse.json({ success: true });
    }
    
    if (action === 'reset') {
      saveSettings(DEFAULT_SCORING_WEIGHTS, DEFAULT_INTENT_KEYWORDS);
      return NextResponse.json({ success: true });
    }
    
    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (error) {
    console.error('Error performing action:', error);
    return NextResponse.json({ error: 'Failed to perform action' }, { status: 500 });
  }
}
