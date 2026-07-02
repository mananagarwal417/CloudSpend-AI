import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { RefreshCcw, ArrowLeft, CheckCircle, AlertCircle, Clock } from 'lucide-react';

const MAX_POLL_SECONDS = 90; // stop polling after 90 seconds

const Recommendations = ({ analysisId, apiUrl, onReset }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [timedOut, setTimedOut] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const startTimeRef = useRef(Date.now());
  const pollTimeoutRef = useRef(null);

  const fetchAnalysis = async () => {
    const elapsed = Math.floor((Date.now() - startTimeRef.current) / 1000);
    setElapsedSeconds(elapsed);

    // Stop polling after MAX_POLL_SECONDS
    if (elapsed >= MAX_POLL_SECONDS) {
      setTimedOut(true);
      setLoading(false);
      return;
    }

    try {
      const res = await axios.get(`${apiUrl}/analysis/${analysisId}`);
      setData(res.data);
      if (res.data && res.data.status !== 'completed' && res.data.status !== 'failed') {
        pollTimeoutRef.current = setTimeout(fetchAnalysis, 2000);
      } else {
        setLoading(false);
      }
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalysis();
    return () => {
      if (pollTimeoutRef.current) clearTimeout(pollTimeoutRef.current);
    };
  }, [analysisId]);

  // Still loading / processing
  if (loading || !data || data.status === 'processing') {
    return (
      <div style={{ textAlign: 'center', padding: '2rem' }}>
        <RefreshCcw className="upload-icon" style={{ animation: 'spin 2s linear infinite' }} />
        <h3 style={{ marginTop: '1rem' }}>Analyzing your bill...</h3>
        <p style={{ color: 'var(--text-secondary)' }}>
          Our AI is looking for cost optimization opportunities.
        </p>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '0.5rem' }}>
          <Clock size={12} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
          {elapsedSeconds}s elapsed · Times out after {MAX_POLL_SECONDS}s
        </p>
        <style>
          {`@keyframes spin { 100% { transform: rotate(360deg); } }`}
        </style>
      </div>
    );
  }

  // Timed out — never got a result
  if (timedOut) {
    return (
      <div style={{ textAlign: 'center', padding: '2rem' }}>
        <AlertCircle size={48} style={{ color: 'var(--error, #ff5c5c)', marginBottom: '1rem' }} />
        <h3 style={{ color: 'var(--error, #ff5c5c)' }}>Analysis Timed Out</h3>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '0.75rem' }}>
          The backend is taking too long to respond. Common causes:
        </p>
        <ul style={{ color: 'var(--text-secondary)', textAlign: 'left', display: 'inline-block', marginBottom: '1.5rem', fontSize: '0.9rem', lineHeight: '1.8' }}>
          <li>❌ Invalid or missing Gemini API key in <code>.env</code></li>
          <li>❌ The key doesn't start with <code>AIza...</code> (get one from <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" style={{ color: 'var(--accent)' }}>Google AI Studio</a>)</li>
          <li>❌ Backend container can't reach the Gemini API (network issue)</li>
          <li>❌ Check Docker logs: <code>docker logs cloudspend_backend</code></li>
        </ul>
        <button className="btn" onClick={onReset} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', margin: '0 auto' }}>
          <ArrowLeft size={18} /> Try Again
        </button>
      </div>
    );
  }

  // Failed status
  if (data.status === 'failed') {
    return (
      <div style={{ padding: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
          <AlertCircle size={28} style={{ color: 'var(--error, #ff5c5c)', flexShrink: 0 }} />
          <h3 style={{ color: 'var(--error, #ff5c5c)', margin: 0 }}>Analysis Failed</h3>
        </div>
        <div style={{ whiteSpace: 'pre-wrap', background: 'rgba(255,92,92,0.08)', border: '1px solid rgba(255,92,92,0.3)', padding: '1.25rem', borderRadius: '8px', fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
          {data.recommendations || 'An unknown error occurred.'}
        </div>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '1.5rem' }}>
          💡 Check that your <code>GEMINI_API_KEY</code> in <code>.env</code> is valid and starts with <code>AIza...</code>.<br />
          Run <code>docker logs cloudspend_backend</code> for detailed error information.
        </p>
        <button className="btn" onClick={onReset} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <ArrowLeft size={18} /> Try Again
        </button>
      </div>
    );
  }

  // Success
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <h2>Optimization Recommendations</h2>
        <span className={`status-badge ${data.status}`}>
          {data.status === 'completed'
            ? <><CheckCircle size={14} style={{ marginRight: '4px', verticalAlign: 'middle' }} />Analysis Complete</>
            : data.status}
        </span>
      </div>

      <div className="recommendations-content" style={{ whiteSpace: 'pre-wrap', background: 'rgba(0,0,0,0.2)', padding: '1.5rem', borderRadius: '8px', border: '1px solid var(--card-border)', marginBottom: '1.5rem' }}>
        {data.recommendations || 'No recommendations found.'}
      </div>

      <button className="btn" onClick={onReset} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <ArrowLeft size={18} /> Analyze Another Bill
      </button>
    </div>
  );
};

export default Recommendations;
