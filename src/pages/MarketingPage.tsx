import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { MarketingDashboard } from '../components/MarketingDashboard';
import '../marketing.css';

export default function MarketingPage() {
  const navigate = useNavigate();

  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh' }}>
      <button
        onClick={() => navigate('/')}
        style={{
          position: 'fixed', top: 16, left: 16, zIndex: 9999,
          display: 'flex', alignItems: 'center', gap: 8,
          padding: '8px 16px', background: 'rgba(15,23,42,0.9)',
          border: '1px solid rgba(255,255,255,0.15)', borderRadius: 999,
          color: '#cbd5e1', cursor: 'pointer', backdropFilter: 'blur(8px)',
          fontSize: 14, fontFamily: 'Inter, sans-serif',
          transition: 'all 0.2s',
        }}
        onMouseEnter={e => { e.currentTarget.style.color = '#fff'; e.currentTarget.style.background = 'rgba(30,41,59,0.95)'; }}
        onMouseLeave={e => { e.currentTarget.style.color = '#cbd5e1'; e.currentTarget.style.background = 'rgba(15,23,42,0.9)'; }}
      >
        <ChevronLeft style={{ width: 16, height: 16 }} />
        Volver a UNYKA
      </button>
      <MarketingDashboard isAdmin={true} />
    </div>
  );
}
