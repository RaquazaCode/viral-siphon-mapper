'use client';

import { useState, useEffect } from 'react';
import { ScoringWeights, DEFAULT_SCORING_WEIGHTS, DEFAULT_INTENT_KEYWORDS, IntentKeywords } from '@/types';

export default function SettingsPage() {
  const [weights, setWeights] = useState<ScoringWeights>(DEFAULT_SCORING_WEIGHTS);
  const [intentKeywords, setIntentKeywords] = useState<IntentKeywords>(DEFAULT_INTENT_KEYWORDS);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/settings')
      .then(res => res.json())
      .then(data => {
        setWeights(data.scoringWeights || DEFAULT_SCORING_WEIGHTS);
        setIntentKeywords(data.intentKeywords || DEFAULT_INTENT_KEYWORDS);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const totalWeight = Object.values(weights).reduce((sum, v) => sum + v, 0);
  const isValid = totalWeight === 100;

  const handleSave = async () => {
    await fetch('/api/settings?action=save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ scoringWeights: weights, intentKeywords })
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleReset = async () => {
    await fetch('/api/settings?action=reset', {
      method: 'POST'
    });
    setWeights(DEFAULT_SCORING_WEIGHTS);
    setIntentKeywords(DEFAULT_INTENT_KEYWORDS);
  };

  const handleExportData = async () => {
    const res = await fetch('/api/settings?action=export');
    const data = await res.json();
    
    const blob = new Blob([JSON.stringify(data.opportunities, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'viral-siphon-export.json';
    a.click();
  };

  const handleImportData = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,.csv';
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      
      const text = await file.text();
      let opportunities;
      
      if (file.name.endsWith('.json')) {
        opportunities = JSON.parse(text);
      } else {
        const lines = text.trim().split('\n');
        opportunities = lines.slice(1).map(line => {
          const [videoUrl, productName, productCategory, creatorHandle] = line.split(',');
          return { videoUrl, productName, productCategory, creatorHandle };
        });
      }
      
      await fetch('/api/settings?action=import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ opportunities })
      });
      
      window.location.reload();
    };
    input.click();
  };

  const handleClearData = async () => {
    if (confirm('Are you sure you want to clear all data? This cannot be undone.')) {
      await fetch('/api/settings?action=clear', { method: 'POST' });
      window.location.reload();
    }
  };

  if (loading) {
    return <div className="main-content">Loading...</div>;
  }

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
          <a href="/" className="nav-item">
            <span className="nav-item-icon">📊</span>
            Dashboard
          </a>
          <a href="#" className="nav-item active">
            <span className="nav-item-icon">⚙️</span>
            Settings
          </a>
        </nav>
      </aside>

      <main className="main-content">
        <div className="page-header">
          <h1 className="page-title">Settings</h1>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button className="btn btn-secondary" onClick={handleReset}>Reset to Defaults</button>
            <button className="btn btn-primary" onClick={handleSave} disabled={!isValid}>
              {saved ? 'Saved!' : 'Save Changes'}
            </button>
          </div>
        </div>

        <div className="settings-section">
          <h2 className="settings-title">Scoring Weights</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '16px', fontSize: '13px' }}>
            Adjust how each factor contributes to the opportunity score. Weights must sum to 100.
          </p>
          
          {Object.entries(weights).map(([key, value]) => (
            <div key={key} className="weight-slider">
              <div className="weight-slider-header">
                <span className="weight-slider-label">
                  {key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}
                </span>
                <span className="weight-slider-value">{value}%</span>
              </div>
              <input
                type="range"
                className="weight-slider-input"
                min={0}
                max={50}
                value={value}
                onChange={(e) => setWeights(prev => ({ ...prev, [key]: parseInt(e.target.value) }))}
              />
            </div>
          ))}
          
          <div className={`weight-total ${isValid ? 'valid' : 'invalid'}`}>
            <span>Total Weight</span>
            <span style={{ fontWeight: 600, fontFamily: 'IBM Plex Mono, monospace' }}>{totalWeight}%</span>
          </div>
          
          {!isValid && (
            <p style={{ color: 'var(--accent-danger)', fontSize: '13px', marginTop: '8px' }}>
              Weights must sum to 100% to save
            </p>
          )}
        </div>

        <div className="settings-section">
          <h2 className="settings-title">Data Management</h2>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button className="btn btn-secondary" onClick={handleExportData}>
              Export All Data
            </button>
            <button className="btn btn-secondary" onClick={handleImportData}>
              Import Data
            </button>
            <button className="btn btn-danger" onClick={handleClearData}>
              Clear All Data
            </button>
          </div>
        </div>

        <div className="settings-section">
          <h2 className="settings-title">Intent Keywords</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '16px', fontSize: '13px' }}>
            Keywords used to automatically tag comments with intent categories.
          </p>
          
          {Object.entries(intentKeywords).map(([intent, keywords]) => (
            <div key={intent} className="form-group">
              <label className="form-label">
                {intent.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
              </label>
              <input
                type="text"
                className="form-input"
                value={keywords.join(', ')}
                onChange={(e) => setIntentKeywords(prev => ({
                  ...prev,
                  [intent]: e.target.value.split(',').map(k => k.trim()).filter(Boolean)
                }))}
              />
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
