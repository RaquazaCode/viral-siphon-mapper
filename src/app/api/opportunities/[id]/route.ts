import { NextRequest, NextResponse } from 'next/server';
import { getOpportunityById, getCommentsByOpportunityId, addComment, addComments, updateCommentIntentTags, deleteComment, getScoreBreakdown, getWorkflowEvents, addWorkflowEvent } from '@/lib/db';

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');
    
    if (!id) {
      return NextResponse.json({ error: 'ID required' }, { status: 400 });
    }
    
    if (type === 'comments') {
      const comments = getCommentsByOpportunityId(id);
      return NextResponse.json(comments);
    }
    
    if (type === 'score') {
      const score = getScoreBreakdown(id);
      return NextResponse.json(score);
    }
    
    if (type === 'workflow') {
      const events = getWorkflowEvents(id);
      return NextResponse.json(events);
    }
    
    const opportunity = getOpportunityById(id);
    if (!opportunity) {
      return NextResponse.json({ error: 'Opportunity not found' }, { status: 404 });
    }
    
    return NextResponse.json(opportunity);
  } catch (error) {
    console.error('Error fetching data:', error);
    return NextResponse.json({ error: 'Failed to fetch data' }, { status: 500 });
  }
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action');
    
    if (!id) {
      return NextResponse.json({ error: 'ID required' }, { status: 400 });
    }
    
    if (action === 'addComment') {
      const { text, author } = await request.json();
      const comment = addComment(id, text, author);
      return NextResponse.json(comment, { status: 201 });
    }
    
    if (action === 'addComments') {
      const { comments } = await request.json();
      const added = addComments(id, comments);
      return NextResponse.json(added, { status: 201 });
    }
    
    if (action === 'updateStatus') {
      const { previousStatus, newStatus, note } = await request.json();
      const event = addWorkflowEvent(id, previousStatus, newStatus, note);
      return NextResponse.json(event, { status: 201 });
    }
    
    if (action === 'updateIntentTags') {
      const { commentId, intentTags } = await request.json();
      const comment = updateCommentIntentTags(commentId, intentTags);
      if (!comment) {
        return NextResponse.json({ error: 'Comment not found' }, { status: 404 });
      }
      return NextResponse.json(comment);
    }
    
    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (error) {
    console.error('Error performing action:', error);
    return NextResponse.json({ error: 'Failed to perform action' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const commentId = searchParams.get('commentId');
    
    if (!commentId) {
      return NextResponse.json({ error: 'Comment ID required' }, { status: 400 });
    }
    
    const success = deleteComment(commentId);
    if (!success) {
      return NextResponse.json({ error: 'Comment not found' }, { status: 404 });
    }
    
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting comment:', error);
    return NextResponse.json({ error: 'Failed to delete comment' }, { status: 500 });
  }
}
