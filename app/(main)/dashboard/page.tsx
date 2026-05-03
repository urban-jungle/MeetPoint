'use client';

import dynamic from 'next/dynamic';
import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import type { FriendWithUser, User } from '@/types';

const KakaoMap = dynamic(() => import('@/components/KakaoMap'), { ssr: false });

export default function DashboardPage() {
  const { currentUser, loading } = useCurrentUser();
  const router = useRouter();
  const [friends, setFriends] = useState<User[]>([]);
  const [myLocation, setMyLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [locationSharing, setLocationSharing] = useState(false);
  const [locationStatus, setLocationStatus] = useState('');
  const [locationAge, setLocationAge] = useState('');

  const fetchFriends = useCallback(async () => {
    if (!currentUser) return;
    const res = await fetch(`/api/friends?userId=${currentUser.id}`);
    if (res.ok) {
      const data: FriendWithUser[] = await res.json();
      setFriends(data.map(f => f.friend));
    }
  }, [currentUser]);

  const fetchMyLocation = useCallback(async () => {
    if (!currentUser) return;
    const res = await fetch(`/api/users?id=${currentUser.id}`);
    if (res.ok) {
      const user: User = await res.json();
      if (user.lat && user.lng) {
        setMyLocation({ lat: user.lat, lng: user.lng });
        if (user.location_updated_at) {
          const diff = Math.floor((Date.now() - new Date(user.location_updated_at).getTime()) / 60000);
          setLocationAge(diff < 1 ? '방금 전' : diff < 60 ? `${diff}분 전` : `${Math.floor(diff / 60)}시간 전`);
        }
      }
    }
  }, [currentUser]);

  useEffect(() => {
    if (!currentUser) return;
    fetchFriends();
    fetchMyLocation();
  }, [currentUser, fetchFriends, fetchMyLocation]);

  const shareLocation = async () => {
    if (!currentUser) return;
    setLocationSharing(true);
    setLocationStatus('📡 위치 확인 중...');
    navigator.geolocation.getCurrentPosition(
      async ({ coords: { latitude: lat, longitude: lng } }) => {
        try {
          const res = await fetch('/api/location', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId: currentUser.id, lat, lng }),
          });
          if (res.ok) {
            setMyLocation({ lat, lng });
            setLocationAge('방금 전');
            setLocationStatus('✅ 위치가 공유되었어요!');
            setTimeout(() => setLocationStatus(''), 3000);
          }
        } catch { setLocationStatus('❌ 오류가 발생했습니다.'); }
        setLocationSharing(false);
      },
      () => { setLocationStatus('❌ 위치 권한을 허용해 주세요.'); setLocationSharing(false); },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  if (loading || !currentUser) {
    return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh', color: 'white', fontSize: 18 }}>로딩 중...</div>;
  }

  const friendsWithLoc = friends.filter(f => f.lat && f.lng);

  return (
    <div style={{ padding: '28px 48px', maxWidth: 1200, margin: '0 auto' }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: 24, alignItems: 'start' }}>

        {/* 지도 */}
        <div>
          <div style={{
            background: 'white',
            borderRadius: 16,
            overflow: 'hidden',
            height: 520,
            boxShadow: '0 4px 20px rgba(0,0,0,0.12)',
            position: 'relative',
          }}>
            <KakaoMap myLocation={myLocation} friends={friendsWithLoc} />

            {/* 지도 위 위치 공유 버튼 */}
            <div style={{
              position: 'absolute',
              bottom: 20,
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 10,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 8,
            }}>
              {(locationStatus || locationAge) && (
                <div style={{
                  background: 'rgba(0,0,0,0.72)',
                  color: 'white',
                  fontSize: 13,
                  padding: '7px 16px',
                  borderRadius: 20,
                  whiteSpace: 'nowrap',
                }}>
                  {locationStatus || `마지막 공유: ${locationAge}`}
                </div>
              )}
              <button
                onClick={shareLocation}
                disabled={locationSharing}
                style={{
                  background: locationSharing
                    ? '#C4B5FD'
                    : 'linear-gradient(135deg, #7048E8, #9B59B6)',
                  color: 'white',
                  border: 'none',
                  borderRadius: 30,
                  padding: '13px 28px',
                  fontSize: 14,
                  fontWeight: 700,
                  cursor: locationSharing ? 'not-allowed' : 'pointer',
                  boxShadow: '0 4px 16px rgba(112,72,232,0.4)',
                  fontFamily: 'inherit',
                  transition: 'all 0.2s',
                }}
              >
                {locationSharing ? '📡 공유 중...' : '📡 내 위치 공유하기'}
              </button>
            </div>
          </div>

          {/* 범례 */}
          <div style={{ display: 'flex', gap: 20, marginTop: 14, padding: '0 4px' }}>
            {[
              { color: '#7048E8', label: '나' },
              { color: '#F59E0B', label: '친구' },
              { color: '#10B981', label: '중심점' },
            ].map(item => (
              <div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div style={{ width: 10, height: 10, borderRadius: '50%', background: item.color }} />
                <span style={{ fontSize: 12, color: '#E5E7EB', fontWeight: 500 }}>{item.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* 사이드바 */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

          {/* 내 상태 카드 */}
          <div className="mp-card animate-fadeUp" style={{ padding: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
              <div style={{
                width: 44, height: 44, borderRadius: '50%',
                background: 'linear-gradient(135deg, #7048E8, #9B59B6)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: 'white', fontSize: 18, fontWeight: 800,
              }}>
                {currentUser.nickname[0].toUpperCase()}
              </div>
              <div>
                <p style={{ fontSize: 15, fontWeight: 700, color: '#1A1A2E', margin: 0 }}>{currentUser.nickname}</p>
                <p style={{ fontSize: 12, color: myLocation ? '#10B981' : '#9CA3AF', margin: '2px 0 0' }}>
                  {myLocation ? `📍 위치 공유됨${locationAge ? ` · ${locationAge}` : ''}` : '📍 위치 미공유'}
                </p>
              </div>
            </div>
          </div>

          {/* 친구 목록 사이드 */}
          <div className="mp-card animate-fadeUp" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ padding: '18px 20px 14px', borderBottom: '1px solid #F3F4F6' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ fontSize: 16, fontWeight: 800, color: '#1A1A2E', margin: 0 }}>친구 위치</h3>
                <button
                  onClick={() => router.push('/friends')}
                  style={{ fontSize: 12, color: '#7048E8', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600 }}
                >
                  친구 추가 +
                </button>
              </div>
            </div>

            {friends.length === 0 ? (
              <div style={{ padding: '24px 20px', textAlign: 'center' }}>
                <p style={{ fontSize: 13, color: '#9CA3AF', margin: 0 }}>
                  👥 친구를 추가하면<br />여기에 표시돼요
                </p>
              </div>
            ) : (
              <div style={{ maxHeight: 320, overflowY: 'auto' }}>
                {friends.map((f, i) => (
                  <div
                    key={f.id}
                    style={{
                      padding: '12px 20px',
                      borderTop: i > 0 ? '1px solid #F9FAFB' : undefined,
                      display: 'flex', alignItems: 'center', gap: 10,
                      cursor: 'pointer', transition: 'background 0.15s',
                    }}
                    onMouseEnter={e => (e.currentTarget.style.background = '#F9FAFB')}
                    onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                    onClick={() => f.lat && f.lng ? router.push(`/recommend/${f.id}`) : undefined}
                  >
                    <div style={{
                      width: 36, height: 36, borderRadius: '50%',
                      background: '#F3F4F6',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 14, fontWeight: 700, color: '#6B7280', flexShrink: 0,
                    }}>
                      {f.nickname[0].toUpperCase()}
                    </div>
                    <div style={{ flex: 1 }}>
                      <p style={{ fontSize: 14, fontWeight: 600, color: '#1A1A2E', margin: 0 }}>{f.nickname}</p>
                      <p style={{ fontSize: 11, color: f.lat ? '#10B981' : '#9CA3AF', margin: '1px 0 0' }}>
                        {f.lat ? '위치 공유됨' : '위치 없음'}
                      </p>
                    </div>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button
                        onClick={e => { e.stopPropagation(); router.push(`/chat/${f.id}`); }}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 16, padding: '2px 4px' }}
                      >💬</button>
                      {f.lat && f.lng && (
                        <button
                          onClick={e => { e.stopPropagation(); router.push(`/recommend/${f.id}`); }}
                          style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 16, padding: '2px 4px' }}
                        >📍</button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 빠른 안내 */}
          <div style={{
            background: 'rgba(255,255,255,0.12)',
            borderRadius: 12,
            padding: '14px 16px',
          }}>
            <p style={{ fontSize: 12, color: '#E5E7EB', margin: '0 0 6px', fontWeight: 600 }}>💡 사용 방법</p>
            <p style={{ fontSize: 12, color: '#D1D5DB', margin: 0, lineHeight: 1.7 }}>
              1. "내 위치 공유하기" 클릭<br/>
              2. 친구 탭에서 친구 추가<br/>
              3. 친구 📍 클릭 → 중간 장소 추천!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
