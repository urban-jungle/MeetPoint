'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import type { FriendWithUser } from '@/types';

export default function FriendsPage() {
  const { currentUser, loading } = useCurrentUser();
  const router = useRouter();
  const [friends, setFriends] = useState<FriendWithUser[]>([]);
  const [searchNick, setSearchNick] = useState('');
  const [addLoading, setAddLoading] = useState(false);
  const [addMsg, setAddMsg] = useState('');
  const [addError, setAddError] = useState('');
  const [filterQuery, setFilterQuery] = useState('');

  const fetchFriends = useCallback(async () => {
    if (!currentUser) return;
    const res = await fetch(`/api/friends?userId=${currentUser.id}`);
    if (res.ok) setFriends(await res.json());
  }, [currentUser]);

  useEffect(() => {
    if (currentUser) fetchFriends();
  }, [currentUser, fetchFriends]);

  const addFriend = async () => {
    const nick = searchNick.trim();
    if (!nick) { setAddError('닉네임을 입력해 주세요.'); return; }
    if (nick === currentUser?.nickname) { setAddError('자기 자신은 추가할 수 없어요.'); return; }
    setAddLoading(true);
    setAddError('');
    setAddMsg('');
    const res = await fetch('/api/friends', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: currentUser!.id, friendNickname: nick }),
    });
    const data = await res.json();
    if (!res.ok) {
      setAddError(data.error || '오류가 발생했습니다.');
    } else {
      setAddMsg(`${nick}님을 친구로 추가했어요! 🎉`);
      setSearchNick('');
      fetchFriends();
    }
    setAddLoading(false);
  };

  const removeFriend = async (friendId: string, friendNick: string) => {
    if (!confirm(`${friendNick}님을 삭제할까요?`)) return;
    await fetch('/api/friends', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: currentUser!.id, friendId }),
    });
    fetchFriends();
  };

  const filteredFriends = friends.filter(f =>
    f.friend.nickname.toLowerCase().includes(filterQuery.toLowerCase())
  );

  if (loading || !currentUser) {
    return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh', color: 'white', fontSize: 18 }}>로딩 중...</div>;
  }

  return (
    <div style={{ padding: '32px 48px', maxWidth: 1200, margin: '0 auto' }}>
      <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: 24, alignItems: 'start' }}>

        {/* 왼쪽: 친구 목록 */}
        <div className="mp-card animate-fadeUp" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '24px 24px 16px' }}>
            <h2 style={{ fontSize: 22, fontWeight: 800, color: '#1A1A2E', marginBottom: 16 }}>친구 목록</h2>
            {/* 검색 */}
            <div style={{ position: 'relative' }}>
              <svg style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)' }}
                width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="2">
                <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
              </svg>
              <input
                className="mp-input"
                placeholder="친구 이름 검색"
                value={filterQuery}
                onChange={e => setFilterQuery(e.target.value)}
                style={{ paddingLeft: 40, fontSize: 14 }}
              />
            </div>
          </div>

          {/* 친구 리스트 */}
          <div style={{ maxHeight: 480, overflowY: 'auto' }}>
            {filteredFriends.length === 0 ? (
              <div style={{ padding: '32px 24px', textAlign: 'center', color: '#9CA3AF', fontSize: 14 }}>
                {friends.length === 0 ? '아직 친구가 없어요 👋' : '검색 결과가 없어요'}
              </div>
            ) : (
              filteredFriends.map((f, i) => (
                <div
                  key={f.id}
                  style={{
                    padding: '14px 24px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 14,
                    borderTop: i === 0 ? '1px solid #F3F4F6' : '1px solid #F3F4F6',
                    cursor: 'pointer',
                    transition: 'background 0.15s',
                  }}
                  onMouseEnter={e => (e.currentTarget.style.background = '#F9FAFB')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                >
                  {/* 아바타 */}
                  <div style={{
                    width: 44, height: 44, borderRadius: '50%',
                    background: '#E5E7EB',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 18, color: '#6B7280', fontWeight: 700, flexShrink: 0,
                  }}>
                    {f.friend.nickname[0].toUpperCase()}
                  </div>

                  <span style={{ flex: 1, fontSize: 16, fontWeight: 600, color: '#1A1A2E' }}>
                    {f.friend.nickname}
                  </span>

                  {/* 액션들 */}
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    <button
                      onClick={() => router.push(`/chat/${f.friend.id}`)}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#7048E8', fontSize: 18 }}
                      title="채팅"
                    >💬</button>
                    {f.friend.lat && f.friend.lng && (
                      <button
                        onClick={() => router.push(`/recommend/${f.friend.id}`)}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#10B981', fontSize: 18 }}
                        title="장소 추천"
                      >📍</button>
                    )}
                    <button
                      onClick={() => removeFriend(f.friend.id, f.friend.nickname)}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#D1D5DB', fontSize: 16 }}
                      title="삭제"
                    >✕</button>
                    <span style={{ color: '#9CA3AF', fontSize: 16, marginLeft: 2 }}>›</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* 오른쪽 */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

          {/* 친구 추가하기 */}
          <div className="mp-card animate-fadeUp">
            <h2 style={{ fontSize: 22, fontWeight: 800, color: '#1A1A2E', marginBottom: 8 }}>친구 추가하기</h2>
            <p style={{ fontSize: 14, color: '#9CA3AF', marginBottom: 24 }}>
              닉네임으로 친구를 검색하고 추가해보세요.
            </p>
            <div style={{ display: 'flex', gap: 12 }}>
              <div style={{ flex: 1, position: 'relative' }}>
                <svg style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)' }}
                  width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="2">
                  <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
                </svg>
                <input
                  className="mp-input"
                  placeholder="닉네임을 입력하세요"
                  value={searchNick}
                  onChange={e => { setSearchNick(e.target.value); setAddError(''); setAddMsg(''); }}
                  onKeyDown={e => e.key === 'Enter' && addFriend()}
                  style={{ paddingLeft: 40 }}
                />
              </div>
              <button
                className="mp-btn-primary"
                onClick={addFriend}
                disabled={addLoading}
                style={{ padding: '14px 28px' }}
              >
                {addLoading ? '...' : '검색'}
              </button>
            </div>
            {addError && <p style={{ fontSize: 13, color: '#EF4444', marginTop: 10 }}>{addError}</p>}
            {addMsg && <p style={{ fontSize: 13, color: '#10B981', marginTop: 10 }}>{addMsg}</p>}
          </div>

          {/* 지도로 친구 위치 확인 */}
          <div style={{
            borderRadius: 16,
            background: 'linear-gradient(135deg, #EDE9FE 0%, #DDD6FE 100%)',
            padding: '28px 32px',
            display: 'flex',
            alignItems: 'center',
            gap: 24,
            overflow: 'hidden',
            position: 'relative',
            boxShadow: '0 2px 16px rgba(112,72,232,0.15)',
          }}>
            <div style={{ flex: 1 }}>
              <h3 style={{ fontSize: 22, fontWeight: 800, color: '#1A1A2E', marginBottom: 10 }}>
                지도로 친구 위치 확인하기
              </h3>
              <p style={{ fontSize: 14, color: '#6B7280', marginBottom: 20, lineHeight: 1.6 }}>
                친구들의 현재 위치를 지도에서 확인하고,<br />
                만날 장소를 함께 정해보세요.
              </p>
              <button
                className="mp-btn-primary"
                onClick={() => router.push('/dashboard')}
                style={{ padding: '12px 24px', fontSize: 15 }}
              >
                지도 보기 &gt;
              </button>
            </div>

            {/* 지도 일러스트 */}
            <div style={{ flexShrink: 0, opacity: 0.9 }}>
              <MapIllustration />
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

function MapIllustration() {
  return (
    <svg width="160" height="130" viewBox="0 0 160 130" fill="none">
      {/* 지도 배경 */}
      <rect x="10" y="10" width="140" height="110" rx="12" fill="white" opacity="0.7"/>
      {/* 도로 */}
      <path d="M10 65 L150 65" stroke="#C4B5FD" strokeWidth="6" opacity="0.5"/>
      <path d="M80 10 L80 120" stroke="#C4B5FD" strokeWidth="6" opacity="0.5"/>
      {/* 강 */}
      <path d="M10 90 Q50 80 90 95 Q120 105 150 90" stroke="#93C5FD" strokeWidth="8" fill="none" opacity="0.6"/>
      {/* 중심점 별 */}
      <circle cx="80" cy="65" r="10" fill="#F59E0B"/>
      <text x="80" y="69" textAnchor="middle" fontSize="10" fill="white">★</text>
      {/* 유저 A 마커 */}
      <circle cx="45" cy="45" r="14" fill="white" stroke="#7048E8" strokeWidth="2"/>
      <circle cx="45" cy="42" r="5" fill="#7048E8"/>
      <path d="M37 54 Q45 48 53 54" stroke="#7048E8" strokeWidth="1.5" fill="none"/>
      {/* 유저 B 마커 */}
      <circle cx="120" cy="88" r="14" fill="white" stroke="#7048E8" strokeWidth="2"/>
      <circle cx="120" cy="85" r="5" fill="#EC4899"/>
      <path d="M112 97 Q120 91 128 97" stroke="#EC4899" strokeWidth="1.5" fill="none"/>
      {/* 점선 연결 */}
      <path d="M55 50 Q67 57 78 63" stroke="#7048E8" strokeWidth="1.5" strokeDasharray="3 3" opacity="0.6"/>
      <path d="M112 83 Q97 75 83 66" stroke="#7048E8" strokeWidth="1.5" strokeDasharray="3 3" opacity="0.6"/>
      {/* 위치 핀 A */}
      <circle cx="45" cy="30" r="5" fill="#7048E8"/>
    </svg>
  );
}
