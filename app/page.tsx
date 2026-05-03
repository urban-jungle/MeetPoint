'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const [nickname, setNickname] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  useEffect(() => {
    if (localStorage.getItem('meetpoint_user')) router.replace('/dashboard');
  }, [router]);

  const handleContinue = async () => {
    const trimmed = nickname.trim();
    if (!trimmed) { setError('닉네임을 입력해 주세요.'); return; }
    if (trimmed.length < 2 || trimmed.length > 12) {
      setError('닉네임은 2~12자로 입력해 주세요.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nickname: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || '오류가 발생했습니다.'); return; }
      localStorage.setItem('meetpoint_user', JSON.stringify({ id: data.id, nickname: data.nickname }));
      router.push('/dashboard');
    } catch {
      setError('서버에 연결할 수 없습니다.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: '#6B6B8A' }}>
      {/* Navbar */}
      <nav style={{
        background: 'white',
        padding: '0 48px',
        height: 64,
        display: 'flex',
        alignItems: 'center',
        boxShadow: '0 1px 0 #E5E7EB',
      }}>
        <Logo />
        <div style={{ flex: 1, display: 'flex', justifyContent: 'center', gap: 48 }}>
          {['Home', 'Features', 'About us'].map(item => (
            <span key={item} style={{ fontSize: 15, color: '#374151', cursor: 'pointer', fontWeight: 500 }}>{item}</span>
          ))}
        </div>
        <button className="mp-btn-primary" style={{ padding: '10px 22px', fontSize: 14 }}>
          sign in
        </button>
      </nav>

      {/* Main */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <div className="mp-card animate-fadeUp" style={{ width: '100%', maxWidth: 540, padding: '48px 48px 40px', textAlign: 'center' }}>
          {/* 아이콘 */}
          <div style={{
            width: 72, height: 72, borderRadius: '50%',
            background: '#EDE9FE',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 24px',
          }}>
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
              <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z" fill="#7048E8"/>
              <circle cx="12" cy="9" r="2.5" fill="white"/>
            </svg>
          </div>

          <h1 style={{ fontSize: 30, fontWeight: 900, color: '#1A1A2E', marginBottom: 10, letterSpacing: '-0.5px' }}>
            Welcome to MeetPoint
          </h1>
          <p style={{ fontSize: 16, color: '#9CA3AF', marginBottom: 32 }}>
            Enter your nickname to continue
          </p>

          {/* 입력 */}
          <div style={{ position: 'relative', marginBottom: 16 }}>
            <svg style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)' }}
              width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="2">
              <circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/>
            </svg>
            <input
              className="mp-input"
              placeholder="Enter nickname"
              value={nickname}
              onChange={e => { setNickname(e.target.value); setError(''); }}
              onKeyDown={e => e.key === 'Enter' && handleContinue()}
              maxLength={12}
              style={{ paddingLeft: 44 }}
            />
          </div>

          {error && (
            <p style={{ fontSize: 13, color: '#EF4444', marginBottom: 12, textAlign: 'left' }}>{error}</p>
          )}

          <button
            className="mp-btn-primary"
            onClick={handleContinue}
            disabled={loading}
            style={{ width: '100%', padding: '16px', fontSize: 16, borderRadius: 12 }}
          >
            {loading ? 'Loading...' : 'Continue →'}
          </button>

          <p style={{ fontSize: 13, color: '#C4B5FD', marginTop: 20 }}>
            이미 닉네임이 있으면 자동으로 로그인돼요
          </p>
        </div>
      </div>
    </div>
  );
}

function Logo() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
        <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z" fill="#3B82F6"/>
        <circle cx="12" cy="9" r="2.5" fill="white"/>
      </svg>
      <span style={{ fontSize: 18, fontWeight: 800, color: '#1A1A2E', letterSpacing: '-0.3px' }}>meetpoint</span>
    </div>
  );
}
