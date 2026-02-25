'use client';

import { useState, useEffect, useCallback } from 'react';
import { 
  Opportunity, 
  Comment, 
  ScoreBreakdown, 
  WorkflowEvent, 
  WorkflowStatus,
  CATEGORIES,
  STATUS_LABELS,
  IntentCluster,
  ReplyAngle
} from '@/types';
import { 
  clusterComments, 
  getIntentSummary, 
  generateReplyAngles,
  getRisksAndNotes
} from '@/lib/recommendations';

type SortField = 'productName' | 'creatorHandle' | 'compositeScore' | 'postedAt' | 'status' | 'views';
type SortOrder = 'asc' | 'desc';

type FilterType = 'all' | 'fresh' | 'high_intent' | 'low_competition' | 'ready';

export default function Home() {
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [scores, setScores] = useState<Record<string, ScoreBreakdown>>({});
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedOpportunity, setSelectedOpportunity] = useState<Opportunity | null>(null);
  const [selectedComments, setSelectedComments] = useState<Comment[]>([]);
  const [selectedScore, setSelectedScore] = useState<ScoreBreakdown | null>(null);
  const [workflowEvents, setWorkflowEvents] = useState<WorkflowEvent[]>([]);
  const [clusters, setClusters] = useState<IntentCluster[]>([]);
  const [angles, setAngles] = useState<ReplyAngle[]>([]);
  const [intentSummary, setIntentSummary] = useState('');
  const [risks, setRisks] = useState<string[]>([]);
  
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterType>('all');
  const [sortField, setSortField] = useState<SortField>('compositeScore');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  
  const [showAddModal, setShowAddModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [importText, setImportText] = useState('');
  
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  
  const [activeTab, setActiveTab] = useState<'details' | 'comments' | 'execution'>('details');
  const [newComments, setNewComments] = useState('');
  const [editingNotes, setEditingNotes] = useState(false);
  const [notesValue, setNotesValue] = useState('');

  useEffect(() => {
    const init = async () => {
      await fetch('/api/seed');
      loadOpportunities();
    };
    init();
  }, []);

  const loadOpportunities = async () => {
    try {
      const res = await fetch('/api/opportunities');
      const data = await res.json();
      setOpportunities(data);
      
      const scoreMap: Record<string, ScoreBreakdown> = {};
      for (const opp of data) {
        const scoreRes = await fetch(`/api/opportunities/${opp.id}?type=score`);
        if (scoreRes.ok) {
          const score = await scoreRes.json();
          scoreMap[opp.id] = score;
        }
      }
      setScores(scoreMap);
    } catch (error) {
      console.error('Failed to load opportunities:', error);
      showToast('Failed to load data', 'error');
    }
  };

  const loadDetailData = async (id: string) => {
    try {
      const [oppRes, commentsRes, scoreRes, eventsRes] = await Promise.all([
        fetch(`/api/opportunities/${id}`),
        fetch(`/api/opportunities/${id}?type=comments`),
        fetch(`/api/opportunities/${id}?type=score`),
        fetch(`/api/opportunities/${id}?type=workflow`)
      ]);
      
      const opp = await oppRes.json();
      const comments = await commentsRes.json();
      const score = await scoreRes.json();
      const events = await eventsRes.json();
      
      setSelectedOpportunity(opp);
      setSelectedComments(comments);
      setSelectedScore(score);
      setWorkflowEvents(events);
      setNotesValue(opp.notes || '');
      
      const commentClusters = clusterComments(comments);
      setClusters(commentClusters);
      setIntentSummary(getIntentSummary(commentClusters));
      setAngles(generateReplyAngles(commentClusters, opp.productName, opp.productCategory));
      setRisks(getRisksAndNotes(commentClusters, { competitionCount: opp.competitionCount, views: opp.views }));
    } catch (error) {
      console.error('Failed to load detail:', error);
    }
  };

  const handleRowClick = (id: string) => {
    setSelectedId(id);
    loadDetailData(id);
  };

  const closePanel = () => {
    setSelectedId(null);
    setSelectedOpportunity(null);
    setSelectedComments([]);
    setSelectedScore(null);
    setWorkflowEvents([]);
    setClusters([]);
    setAngles([]);
  };

  const handleStatusChange = async (newStatus: WorkflowStatus) => {
    if (!selectedOpportunity) return;
    
    try {
      await fetch(`/api/opportunities/${selectedOpportunity.id}?action=updateStatus`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          previousStatus: selectedOpportunity.status,
          newStatus,
          note: ''
        })
      });
      
      loadDetailData(selectedOpportunity.id);
      loadOpportunities();
      showToast('Status updated', 'success');
    } catch (error) {
      showToast('Failed to update status', 'error');
    }
  };

  const handleSaveNotes = async () => {
    if (!selectedOpportunity) return;
    
    try {
      await fetch('/api/opportunities', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: selectedOpportunity.id,
          notes: notesValue
        })
      });
      
      setEditingNotes(false);
      loadDetailData(selectedOpportunity.id);
      loadOpportunities();
    } catch (error) {
      showToast('Failed to save notes', 'error');
    }
  };

  const handleAddComments = async () => {
    if (!selectedOpportunity || !newComments.trim()) return;
    
    const comments = newComments.split('\n').filter(c => c.trim());
    
    try {
      await fetch(`/api/opportunities/${selectedOpportunity.id}?action=addComments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ comments })
      });
      
      setNewComments('');
      loadDetailData(selectedOpportunity.id);
      loadOpportunities();
      showToast(`Added ${comments.length} comments`, 'success');
    } catch (error) {
      showToast('Failed to add comments', 'error');
    }
  };

  const handleCreateOpportunity = async (data: Partial<Opportunity>) => {
    try {
      await fetch('/api/opportunities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      
      setShowAddModal(false);
      loadOpportunities();
      showToast('Opportunity created', 'success');
    } catch (error) {
      showToast('Failed to create opportunity', 'error');
    }
  };

  const handleImport = async () => {
    try {
      const lines = importText.trim().split('\n');
      const opportunities = lines.map(line => {
        const [videoUrl, productName, productCategory, creatorHandle] = line.split(',').map(s => s.trim());
        return {
          videoUrl: videoUrl || '',
          videoId: '',
          platform: 'tiktok' as const,
          productName: productName || '',
          productCategory: productCategory || 'Other',
          creatorHandle: creatorHandle || '',
          views: 0,
          likes: 0,
          comments: 0,
          shares: 0,
          postedAt: new Date().toISOString(),
          caption: '',
          hashtags: '',
          competitionCount: 0,
          productFitScore: 70,
          executionEaseScore: 70,
          status: 'new' as const,
          notes: ''
        };
      });
      
      await fetch('/api/settings?action=import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ opportunities })
      });
      
      setImportText('');
      setShowImportModal(false);
      loadOpportunities();
      showToast(`Imported ${opportunities.length} opportunities`, 'success');
    } catch (error) {
      showToast('Failed to import', 'error');
    }
  };

  const handleExport = async () => {
    try {
      const res = await fetch('/api/settings?action=export');
      const data = await res.json();
      
      const csv = ['videoUrl,productName,productCategory,creatorHandle,views,likes,comments,status']
        .concat(
          data.opportunities.map((o: Opportunity) => 
            `${o.videoUrl},${o.productName},${o.productCategory},${o.creatorHandle},${o.views},${o.likes},${o.comments},${o.status}`
          )
        )
        .join('\n');
      
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'viral-siphon-opportunities.csv';
      a.click();
      
      showToast('Exported successfully', 'success');
    } catch (error) {
      showToast('Failed to export', 'error');
    }
  };

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const formatNumber = (num: number): string => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
  };

  const formatAge = (dateStr: string): string => {
    const date = new Date(dateStr);
    const now = new Date();
    const hours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
    
    if (hours < 1) return 'Just now';
    if (hours < 24) return `${hours}h ago`;
    if (hours < 168) return `${Math.floor(hours / 24)}d ago`;
    return `${Math.floor(hours / 168)}w ago`;
  };

  const getScoreClass = (score: number): string => {
    if (score >= 80) return 'score-high';
    if (score >= 50) return 'score-medium';
    return 'score-low';
  };

  const filteredOpportunities = opportunities
    .filter(opp => {
      if (search) {
        const searchLower = search.toLowerCase();
        return (
          opp.productName.toLowerCase().includes(searchLower) ||
          opp.creatorHandle.toLowerCase().includes(searchLower) ||
          opp.productCategory.toLowerCase().includes(searchLower)
        );
      }
      return true;
    })
    .filter(opp => {
      const score = scores[opp.id];
      switch (filter) {
        case 'fresh':
          const hours = (new Date().getTime() - new Date(opp.postedAt).getTime()) / (1000 * 60 * 60);
          return hours < 48;
        case 'high_intent':
          return score && score.buyerIntentScore > 30;
        case 'low_competition':
          return opp.competitionCount < 3;
        case 'ready':
          return opp.status === 'ready_to_script' || opp.status === 'scripted';
        default:
          return true;
      }
    })
    .sort((a, b) => {
      let comparison = 0;
      switch (sortField) {
        case 'compositeScore':
          comparison = (scores[a.id]?.compositeScore || 0) - (scores[b.id]?.compositeScore || 0);
          break;
        case 'postedAt':
          comparison = new Date(a.postedAt).getTime() - new Date(b.postedAt).getTime();
          break;
        case 'views':
          comparison = a.views - b.views;
          break;
        case 'productName':
          comparison = a.productName.localeCompare(b.productName);
          break;
        case 'creatorHandle':
          comparison = a.creatorHandle.localeCompare(b.creatorHandle);
          break;
        case 'status':
          comparison = a.status.localeCompare(b.status);
          break;
      }
      return sortOrder === 'asc' ? comparison : -comparison;
    });

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <div className="sidebar-logo-icon">⚡</div>
            Viral Siphon
          </div>
        </div>
        <nav className="sidebar-nav">
          <a href="#" className="nav-item active">
            <span className="nav-item-icon">📊</span>
            Dashboard
          </a>
          <a href="#" className="nav-item">
            <span className="nav-item-icon">🎯</span>
            Opportunities
          </a>
          <a href="#" className="nav-item">
            <span className="nav-item-icon">📝</span>
            Scripts
          </a>
          <a href="#" className="nav-item">
            <span className="nav-item-icon">📈</span>
            Analytics
          </a>
          <a href="#" className="nav-item" onClick={(e) => { e.preventDefault(); handleExport(); }}>
            <span className="nav-item-icon">📤</span>
            Export
          </a>
          <a href="#" className="nav-item" onClick={(e) => { e.preventDefault(); setShowImportModal(true); }}>
            <span className="nav-item-icon">📥</span>
            Import
          </a>
        </nav>
        <div className="sidebar-footer">
          <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
            {opportunities.length} opportunities
          </div>
        </div>
      </aside>

      <main className="main-content">
        <div className="page-header">
          <h1 className="page-title">Opportunity Dashboard</h1>
          <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
            + Add Opportunity
          </button>
        </div>

        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-label">Total</div>
            <div className="stat-value">{opportunities.length}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">High Score</div>
            <div className="stat-value">
              {filteredOpportunities.filter(o => (scores[o.id]?.compositeScore || 0) >= 70).length}
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Fresh (&lt;48h)</div>
            <div className="stat-value">
              {opportunities.filter(o => {
                const hours = (new Date().getTime() - new Date(o.postedAt).getTime()) / (1000 * 60 * 60);
                return hours < 48;
              }).length}
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Ready to Script</div>
            <div className="stat-value">
              {opportunities.filter(o => o.status === 'ready_to_script' || o.status === 'scripted').length}
            </div>
          </div>
        </div>

        <div className="search-bar">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            className="search-input"
            placeholder="Search by product, creator, or category..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="filters-bar">
          <button 
            className={`filter-pill ${filter === 'all' ? 'active' : ''}`}
            onClick={() => setFilter('all')}
          >
            All
          </button>
          <button 
            className={`filter-pill ${filter === 'fresh' ? 'active' : ''}`}
            onClick={() => setFilter('fresh')}
          >
            Fresh
          </button>
          <button 
            className={`filter-pill ${filter === 'high_intent' ? 'active' : ''}`}
            onClick={() => setFilter('high_intent')}
          >
            High Intent
          </button>
          <button 
            className={`filter-pill ${filter === 'low_competition' ? 'active' : ''}`}
            onClick={() => setFilter('low_competition')}
          >
            Low Competition
          </button>
          <button 
            className={`filter-pill ${filter === 'ready' ? 'active' : ''}`}
            onClick={() => setFilter('ready')}
          >
            Ready
          </button>
        </div>

        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th className="sortable" onClick={() => handleSort('productName')}>
                  Product {sortField === 'productName' && <span className="sort-icon">{sortOrder === 'asc' ? '↑' : '↓'}</span>}
                </th>
                <th className="sortable" onClick={() => handleSort('creatorHandle')}>
                  Creator {sortField === 'creatorHandle' && <span className="sort-icon">{sortOrder === 'asc' ? '↑' : '↓'}</span>}
                </th>
                <th className="sortable" onClick={() => handleSort('views')}>
                  Views {sortField === 'views' && <span className="sort-icon">{sortOrder === 'asc' ? '↑' : '↓'}</span>}
                </th>
                <th className="sortable" onClick={() => handleSort('postedAt')}>
                  Age {sortField === 'postedAt' && <span className="sort-icon">{sortOrder === 'asc' ? '↑' : '↓'}</span>}
                </th>
                <th className="sortable" onClick={() => handleSort('compositeScore')}>
                  Score {sortField === 'compositeScore' && <span className="sort-icon">{sortOrder === 'asc' ? '↑' : '↓'}</span>}
                </th>
                <th className="sortable" onClick={() => handleSort('status')}>
                  Status {sortField === 'status' && <span className="sort-icon">{sortOrder === 'asc' ? '↑' : '↓'}</span>}
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredOpportunities.map(opp => {
                const score = scores[opp.id];
                return (
                  <tr key={opp.id} onClick={() => handleRowClick(opp.id)}>
                    <td>
                      <div className="cell-product">{opp.productName}</div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{opp.productCategory}</div>
                    </td>
                    <td className="cell-creator">{opp.creatorHandle}</td>
                    <td className="cell-metrics">{formatNumber(opp.views)}</td>
                    <td className="cell-age">{formatAge(opp.postedAt)}</td>
                    <td>
                      <div className="score-cell">
                        <span className={`score-badge ${getScoreClass(score?.compositeScore || 0)}`}>
                          {score?.compositeScore || 0}
                        </span>
                      </div>
                    </td>
                    <td>
                      <span className={`badge badge-${opp.status}`}>
                        {STATUS_LABELS[opp.status]}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          
          {filteredOpportunities.length === 0 && (
            <div className="empty-state">
              <div className="empty-state-icon">📭</div>
              <div className="empty-state-title">No opportunities found</div>
              <div className="empty-state-text">Add your first opportunity to get started</div>
              <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
                Add Opportunity
              </button>
            </div>
          )}
        </div>
      </main>

      <div className={`panel-backdrop ${selectedId ? 'open' : ''}`} onClick={closePanel} />
      
      <div className={`detail-panel ${selectedId ? 'open' : ''}`}>
        {selectedOpportunity && (
          <>
            <div className="detail-panel-header">
              <h2 className="detail-panel-title">{selectedOpportunity.productName}</h2>
              <button className="detail-panel-close" onClick={closePanel}>×</button>
            </div>
            
            <div className="detail-panel-content">
              <div className="tabs">
                <button 
                  className={`tab ${activeTab === 'details' ? 'active' : ''}`}
                  onClick={() => setActiveTab('details')}
                >
                  Details
                </button>
                <button 
                  className={`tab ${activeTab === 'comments' ? 'active' : ''}`}
                  onClick={() => setActiveTab('comments')}
                >
                  Comments ({selectedComments.length})
                </button>
                <button 
                  className={`tab ${activeTab === 'execution' ? 'active' : ''}`}
                  onClick={() => setActiveTab('execution')}
                >
                  Execution
                </button>
              </div>
              
              {activeTab === 'details' && (
                <>
                  <div className="detail-section">
                    <h3 className="detail-section-title">Source Video</h3>
                    <div className="detail-grid">
                      <div className="detail-field">
                        <div className="detail-field-label">URL</div>
                        <a href={selectedOpportunity.videoUrl} target="_blank" rel="noopener noreferrer" className="detail-field-value link">
                          View on TikTok ↗
                        </a>
                      </div>
                      <div className="detail-field">
                        <div className="detail-field-label">Creator</div>
                        <div className="detail-field-value">{selectedOpportunity.creatorHandle}</div>
                      </div>
                      <div className="detail-field">
                        <div className="detail-field-label">Views</div>
                        <div className="detail-field-value mono">{formatNumber(selectedOpportunity.views)}</div>
                      </div>
                      <div className="detail-field">
                        <div className="detail-field-label">Likes</div>
                        <div className="detail-field-value mono">{formatNumber(selectedOpportunity.likes)}</div>
                      </div>
                      <div className="detail-field">
                        <div className="detail-field-label">Comments</div>
                        <div className="detail-field-value mono">{formatNumber(selectedOpportunity.comments)}</div>
                      </div>
                      <div className="detail-field">
                        <div className="detail-field-label">Posted</div>
                        <div className="detail-field-value">{formatAge(selectedOpportunity.postedAt)}</div>
                      </div>
                      <div className="detail-field full">
                        <div className="detail-field-label">Caption</div>
                        <div className="detail-field-value">{selectedOpportunity.caption || 'N/A'}</div>
                      </div>
                      <div className="detail-field full">
                        <div className="detail-field-label">Hashtags</div>
                        <div className="detail-field-value">{selectedOpportunity.hashtags || 'N/A'}</div>
                      </div>
                    </div>
                  </div>
                  
                  {selectedScore && (
                    <div className="detail-section">
                      <h3 className="detail-section-title">Score Breakdown</h3>
                      <div className="detail-grid">
                        <div className="detail-field">
                          <div className="detail-field-label">Composite Score</div>
                          <div className="detail-field-value mono" style={{ fontSize: '20px', fontWeight: 700, color: getScoreClass(selectedScore.compositeScore).replace('score-', '') }}>
                            {selectedScore.compositeScore}
                          </div>
                        </div>
                        <div className="detail-field">
                          <div className="detail-field-label">Freshness</div>
                          <div className="detail-field-value mono">{Math.round(selectedScore.freshnessScore)}</div>
                        </div>
                        <div className="detail-field">
                          <div className="detail-field-label">Buyer Intent</div>
                          <div className="detail-field-value mono">{Math.round(selectedScore.buyerIntentScore)}</div>
                        </div>
                        <div className="detail-field">
                          <div className="detail-field-label">Competition</div>
                          <div className="detail-field-value mono">{Math.round(selectedScore.competitionScore)}</div>
                        </div>
                        <div className="detail-field">
                          <div className="detail-field-label">Viral Velocity</div>
                          <div className="detail-field-value mono">{Math.round(selectedScore.viralVelocityScore)}</div>
                        </div>
                        <div className="detail-field">
                          <div className="detail-field-label">Product Fit</div>
                          <div className="detail-field-value mono">{selectedScore.productFitScore}</div>
                        </div>
                      </div>
                    </div>
                  )}
                  
                  <div className="detail-section">
                    <h3 className="detail-section-title">Status</h3>
                    <select 
                      className="status-select"
                      value={selectedOpportunity.status}
                      onChange={(e) => handleStatusChange(e.target.value as WorkflowStatus)}
                    >
                      {Object.entries(STATUS_LABELS).map(([value, label]) => (
                        <option key={value} value={value}>{label}</option>
                      ))}
                    </select>
                  </div>
                  
                  <div className="detail-section">
                    <h3 className="detail-section-title">Notes</h3>
                    {editingNotes ? (
                      <div>
                        <textarea
                          className="notes-textarea"
                          value={notesValue}
                          onChange={(e) => setNotesValue(e.target.value)}
                          placeholder="Add notes about this opportunity..."
                        />
                        <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
                          <button className="btn btn-primary btn-sm" onClick={handleSaveNotes}>Save</button>
                          <button className="btn btn-secondary btn-sm" onClick={() => setEditingNotes(false)}>Cancel</button>
                        </div>
                      </div>
                    ) : (
                      <div>
                        <div className="detail-field" style={{ minHeight: '60px' }}>
                          <div className="detail-field-value">{notesValue || 'No notes yet'}</div>
                        </div>
                        <button className="btn btn-ghost btn-sm" onClick={() => setEditingNotes(true)} style={{ marginTop: '8px' }}>
                          Edit Notes
                        </button>
                      </div>
                    )}
                  </div>
                  
                  <div className="detail-section">
                    <h3 className="detail-section-title">Workflow History</h3>
                    <div className="timeline">
                      {workflowEvents.map(event => (
                        <div key={event.id} className="timeline-item">
                          <div className="timeline-date">{formatAge(event.createdAt)}</div>
                          <div className="timeline-status">
                            {event.previousStatus ? STATUS_LABELS[event.previousStatus] : 'Created'} → {STATUS_LABELS[event.newStatus]}
                          </div>
                          {event.note && <div className="timeline-note">{event.note}</div>}
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
              
              {activeTab === 'comments' && (
                <>
                  <div className="detail-section">
                    <h3 className="detail-section-title">Intent Clusters</h3>
                    <div className="cluster-summary">
                      {clusters.slice(0, 4).map((cluster) => (
                        <span key={cluster.intent} className="cluster-pill">
                          {cluster.intent.replace('_', ' ')} <span className="cluster-count">{cluster.count}</span>
                        </span>
                      ))}
                    </div>
                    <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>{intentSummary}</p>
                  </div>
                  
                  <div className="detail-section">
                    <h3 className="detail-section-title">Add Comments</h3>
                    <textarea
                      className="form-textarea"
                      placeholder="Paste comments (one per line)..."
                      value={newComments}
                      onChange={(e) => setNewComments(e.target.value)}
                      style={{ minHeight: '100px' }}
                    />
                    <button 
                      className="btn btn-primary btn-sm" 
                      style={{ marginTop: '8px' }}
                      onClick={handleAddComments}
                      disabled={!newComments.trim()}
                    >
                      Analyze & Add Comments
                    </button>
                  </div>
                  
                  <div className="detail-section">
                    <h3 className="detail-section-title">All Comments ({selectedComments.length})</h3>
                    <div className="comments-section">
                      {selectedComments.map(comment => (
                        <div key={comment.id} className="comment-item">
                          <div className="comment-author">{comment.author}</div>
                          <div className="comment-text">{comment.text}</div>
                          <div className="comment-tags">
                            {comment.intentTags.map(tag => (
                              <span key={tag} className={`intent-tag ${tag}`}>
                                {tag.replace('_', ' ')}
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
              
              {activeTab === 'execution' && (
                <>
                  {risks.length > 0 && (
                    <div className="detail-section">
                      <h3 className="detail-section-title">Risk Notes</h3>
                      {risks.map((risk, i) => (
                        <div key={i} style={{ fontSize: '13px', color: 'var(--accent-warning)', marginBottom: '4px' }}>
                          • {risk}
                        </div>
                      ))}
                    </div>
                  )}
                  
                  <div className="detail-section">
                    <h3 className="detail-section-title">Recommended Reply Angles</h3>
                    {angles.map((angle, i) => (
                      <div key={i} className="angle-card">
                        <div className="angle-type">{angle.type.replace('_', ' ')}</div>
                        <div className="angle-hook">{angle.hook}</div>
                        <div className="angle-details">
                          <div><strong>Opening:</strong> {angle.openingShot}</div>
                          <div><strong>Proof:</strong> {angle.proofElement}</div>
                          <div><strong>CTA:</strong> {angle.ctaStyle}</div>
                        </div>
                        <div className="angle-rationale">{angle.rationale}</div>
                      </div>
                    ))}
                  </div>
                  
                  <div className="detail-section">
                    <h3 className="detail-section-title">Product Settings</h3>
                    <div className="detail-grid">
                      <div className="detail-field">
                        <div className="detail-field-label">Product Fit Score</div>
                        <input 
                          type="number" 
                          className="score-input"
                          value={selectedOpportunity.productFitScore}
                          min={0}
                          max={100}
                          onChange={async (e) => {
                            const newScore = parseInt(e.target.value) || 70;
                            await fetch('/api/opportunities', {
                              method: 'PUT',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ id: selectedOpportunity.id, productFitScore: newScore })
                            });
                            loadDetailData(selectedOpportunity.id);
                            loadOpportunities();
                          }}
                        />
                      </div>
                      <div className="detail-field">
                        <div className="detail-field-label">Execution Ease Score</div>
                        <input 
                          type="number" 
                          className="score-input"
                          value={selectedOpportunity.executionEaseScore}
                          min={0}
                          max={100}
                          onChange={async (e) => {
                            const newScore = parseInt(e.target.value) || 70;
                            await fetch('/api/opportunities', {
                              method: 'PUT',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ id: selectedOpportunity.id, executionEaseScore: newScore })
                            });
                            loadDetailData(selectedOpportunity.id);
                            loadOpportunities();
                          }}
                        />
                      </div>
                      <div className="detail-field">
                        <div className="detail-field-label">Competition (reply videos)</div>
                        <input 
                          type="number" 
                          className="score-input"
                          value={selectedOpportunity.competitionCount}
                          min={0}
                          max={100}
                          onChange={async (e) => {
                            const newCount = parseInt(e.target.value) || 0;
                            await fetch('/api/opportunities', {
                              method: 'PUT',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ id: selectedOpportunity.id, competitionCount: newCount })
                            });
                            loadDetailData(selectedOpportunity.id);
                            loadOpportunities();
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          </>
        )}
      </div>

      <div className={`modal-overlay ${showAddModal ? 'open' : ''}`} onClick={() => setShowAddModal(false)}>
        <div className="modal" onClick={e => e.stopPropagation()}>
          <div className="modal-header">
            <h2 className="modal-title">Add Opportunity</h2>
            <button className="modal-close" onClick={() => setShowAddModal(false)}>×</button>
          </div>
          <AddOpportunityForm 
            onSubmit={handleCreateOpportunity} 
            onCancel={() => setShowAddModal(false)} 
          />
        </div>
      </div>

      <div className={`modal-overlay ${showImportModal ? 'open' : ''}`} onClick={() => setShowImportModal(false)}>
        <div className="modal" onClick={e => e.stopPropagation()}>
          <div className="modal-header">
            <h2 className="modal-title">Import Opportunities</h2>
            <button className="modal-close" onClick={() => setShowImportModal(false)}>×</button>
          </div>
          <div className="modal-body">
            <p style={{ marginBottom: '16px', color: 'var(--text-secondary)', fontSize: '13px' }}>
              Paste CSV data (one opportunity per line):<br/>
              videoUrl, productName, productCategory, creatorHandle
            </p>
            <textarea
              className="import-area"
              placeholder="https://tiktok.com/..., Vitamin C Serum, Skincare, @creator&#10;https://tiktok.com/..., Resistance Bands, Fitness, @gym"
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
            />
          </div>
          <div className="modal-footer">
            <button className="btn btn-secondary" onClick={() => setShowImportModal(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleImport} disabled={!importText.trim()}>
              Import
            </button>
          </div>
        </div>
      </div>

      <div className={`toast ${toast ? 'show' : ''} ${toast?.type}`}>
        {toast?.message}
      </div>
    </div>
  );
}

function AddOpportunityForm({ 
  onSubmit, 
  onCancel 
}: { 
  onSubmit: (data: Partial<Opportunity>) => void;
  onCancel: () => void;
}) {
  const [formData, setFormData] = useState({
    videoUrl: '',
    productName: '',
    productCategory: 'Skincare',
    creatorHandle: '',
    views: 0,
    likes: 0,
    comments: 0,
    shares: 0,
    caption: '',
    hashtags: '',
    competitionCount: 0,
    productFitScore: 70,
    executionEaseScore: 70
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'number' ? parseInt(value) || 0 : value
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      ...formData,
      videoId: formData.videoUrl.match(/\/video\/(\d+)/)?.[1] || '',
      platform: 'tiktok',
      postedAt: new Date().toISOString(),
      status: 'new'
    });
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="modal-body">
        <div className="form-group">
          <label className="form-label">Video URL *</label>
          <input
            type="text"
            name="videoUrl"
            className="form-input"
            value={formData.videoUrl}
            onChange={handleChange}
            required
            placeholder="https://www.tiktok.com/@..."
          />
        </div>
        
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Product Name *</label>
            <input
              type="text"
              name="productName"
              className="form-input"
              value={formData.productName}
              onChange={handleChange}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">Category</label>
            <select 
              name="productCategory" 
              className="form-select"
              value={formData.productCategory}
              onChange={handleChange}
            >
              {CATEGORIES.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>
        </div>
        
        <div className="form-group">
          <label className="form-label">Creator Handle *</label>
          <input
            type="text"
            name="creatorHandle"
            className="form-input"
            value={formData.creatorHandle}
            onChange={handleChange}
            required
            placeholder="@username"
          />
        </div>
        
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Views</label>
            <input
              type="number"
              name="views"
              className="form-input"
              value={formData.views}
              onChange={handleChange}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Likes</label>
            <input
              type="number"
              name="likes"
              className="form-input"
              value={formData.likes}
              onChange={handleChange}
            />
          </div>
        </div>
        
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Comments</label>
            <input
              type="number"
              name="comments"
              className="form-input"
              value={formData.comments}
              onChange={handleChange}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Shares</label>
            <input
              type="number"
              name="shares"
              className="form-input"
              value={formData.shares}
              onChange={handleChange}
            />
          </div>
        </div>
        
        <div className="form-group">
          <label className="form-label">Caption</label>
          <textarea
            name="caption"
            className="form-textarea"
            value={formData.caption}
            onChange={handleChange}
            placeholder="Video caption..."
          />
        </div>
        
        <div className="form-group">
          <label className="form-label">Hashtags</label>
          <input
            type="text"
            name="hashtags"
            className="form-input"
            value={formData.hashtags}
            onChange={handleChange}
            placeholder="#skincare #viral"
          />
        </div>
        
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Product Fit Score (0-100)</label>
            <input
              type="number"
              name="productFitScore"
              className="form-input"
              value={formData.productFitScore}
              onChange={handleChange}
              min={0}
              max={100}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Execution Ease (0-100)</label>
            <input
              type="number"
              name="executionEaseScore"
              className="form-input"
              value={formData.executionEaseScore}
              onChange={handleChange}
              min={0}
              max={100}
            />
          </div>
        </div>
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn-secondary" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn btn-primary">Create Opportunity</button>
      </div>
    </form>
  );
}
