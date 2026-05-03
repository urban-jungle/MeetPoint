'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

export default function MainLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [nickname, setNickname] = useState('');

  useEffect(() => {
    const stored = localStorage.getItem('meetpoint_user');
    if (stored) {
      try { setNickname(JSON.parse(stored).nickname); } catch { router.replace('/'); }
    } else {
      router.replace('/');
    }
  }, [router]);

  const logout = () => {
    localStorage.removeItem('meetpoint_user');
    router.replace('/');
  };

  const NAV_LINKS = [
    { href: '/dashboard', label: 'Home' },
    { href: '/friends', label: 'Features' },
    { href: '#', label: 'About us' },
  ];

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: '#6B6B8A' }}>
      {/* 상단 Navbar */}
      <nav style={{
        background: 'white',
        height: 64,
        padding: '0 48px',
        display: 'flex',
        alignItems: 'center',
        boxShadow: '0 1px 0 #E5E7EB',
        position: 'sticky',
        top: 0,
        zIndex: 100,
        flexShrink: 0,
      }}>
        {/* 로고 */}
        <Link href="/dashboard" style={{ display: 'flex', alignItems: 'center', gap: 8, textDecoration: 'none' }}>
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
            <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z" fill="#3B82F6"/>
            <circle cx="12" cy="9" r="2.5" fill="white"/>
          </svg>
          <span style={{ fontSize: 18, fontWeight: 800, color: '#1A1A2E', letterSpacing: '-0.3px' }}>meetpoint</span>
        </Link>

        {/* 중앙 네비 */}
        <div style={{ flex: 1, display: 'flex', justifyContent: 'center', gap: 48 }}>
          {NAV_LINKS.map(item => {
            const isActive = item.href !== '#' && (pathname === item.href || pathname.startsWith(item.href + '/'));
            return (
              <Link key={item.label} href={item.href} style={{
                fontSize: 15,
                color: isActive ? '#7048E8' : '#374151',
                fontWeight: isActive ? 700 : 500,
                textDecoration: 'none',
                transition: 'color 0.2s',
              }}>
                {item.label}
              </Link>
            );
          })}
        </div>

        {/* 우측 닉네임/로그아웃 */}
        <button
          onClick={logout}
          style={{
            background: 'linear-gradient(135deg, #7048E8, #9B59B6)',
            color: 'white',
            border: 'none',
            borderRadius: 8,
            padding: '10px 20px',
            fontSize: 14,
            fontWeight: 700,
            cursor: 'pointer',
            fontFamily: 'inherit',
            minWidth: 80,
          }}
          title="클릭해서 로그아웃"
        >
          {nickname || '...'}
        </button>
      </nav>

      {/* 페이지 콘텐츠 */}
      <main style={{ flex: 1, overflow: 'auto' }}>
        {children}
      </main>
    </div>
  );
}
