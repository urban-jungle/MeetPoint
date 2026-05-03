'use client';

import dynamic from 'next/dynamic';
import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import type { Recommendation, User } from '@/types';
import { calcMidpoint } from '@/lib/haversine';

const KakaoMap = dynamic(() => import('@/components/KakaoMap'), { ssr: false });

const RANK_COLORS = ['#EF4444', '#EC4899', '#8B5CF6', '#F59E0B', '#10B981'];
const RANK_BADGES = ['🥇', '🥈', '🥉', '4위', '5위'];

export default function RecommendPage() {
  const { currentUser, loading } = useCurrentUser();
  const params = useParams();
  const router = useRouter();
  const friendId = params.friendId as string;

  const [friend, setFriend] = useState<User | null>(null);
  const [me, setMe] = useState<User | null>(null);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState('');
  const [midpoint, setMidpoint] = useState<{ lat: number; lng: number } | null>(null);

  useEffect(() => {
    if (!friendId || !currentUser) return;
    Promise.all([
      fetch(`/api/users?id=${friendId}`).then(r => r.json()),
      fetch(`/api/users?id=${currentUser.id}`).then(r => r.json()),
    ]).then(([fData, mData]) => {
      setFriend(fData);
      setMe(mData);
      if (mData.lat && mData.lng && fData.lat && fData.lng)
        setMidpoint(calcMidpoint(mData.lat, mData.lng, fData.lat, fData.lng));
    });
  }, [friendId, currentUser]);

  const getRecommendations = useCallback(async () => {
    if (!currentUser || !friend) return;
    setFetching(true);
    setError('');
    const res = await fetch('/api/recommend', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: currentUser.id, friendId }),
    });
    const data = await res.json();
    if (!res.ok) { setError(data.error || '오류가 발생했습니다.'); }
    else { setRecommendations(data.recommendations || []); if (data.midpoint) setMidpoint(data.midpoint); }
    setFetching(false);
  }, [currentUser, friend, friendId]);

  const noLocation = !me?.lat || !me?.lng || !friend?.lat || !friend?.lng;

  if (loading || !currentUser) {
    return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh', color: 'white', fontSize: 18 }}>로딩 중...</div>;
  }

  return (
    <div style={{ padding: '28px 48px', maxWidth: 1200, margin: '0 auto' }}>
      {/* 헤더 */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 24 }}>
        <button
          onClick={() => router.back()}
          style={{
            background: 'rgba(255,255,255,0.15)', border: 'none', color: 'white',
            borderRadius: 8, padding: '8px 14px', cursor: 'pointer', fontSize: 15, fontFamily: 'inherit',
          }}
        >
          ← 뒤로
        </button>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 900, color: 'white', margin: 0 }}>
            {friend?.nickname || '...'}님과의 중간 장소
          </h1>
          <p style={{ fontSize: 14, color: '#D1D5DB', margin: '4px 0 0' }}>
            두 사람 모두에게 공평한 장소를 추천해 드려요
          </p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: 24, alignItems: 'start' }}>

        {/* 지도 */}
        <div style={{
          background: 'white', borderRadius: 16, overflow: 'hidden',
          height: 480, boxShadow: '0 4px 20px rgba(0,0,0,0.12)',
        }}>
          <KakaoMap
            myLocation={me?.lat && me?.lng ? { lat: me.lat, lng: me.lng } : null}
            friends={friend?.lat && friend?.lng ? [friend] : []}
            midpoint={midpoint}
            recommendations={recommendations}
          />
        </div>

        {/* 오른쪽 패널 */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

          {/* 위치 상태 */}
          <div className="mp-card animate-fadeUp" style={{ padding: 20 }}>
            <h3 style={{ fontSize: 15, fontWeight: 700, color: '#374151', margin: '0 0 14px' }}>위치 현황</h3>
            <div style={{ display: 'flex', gap: 12 }}>
              <LocationChip label="나" user={me} nickname={currentUser.nickname} color="#7048E8" />
              <div style={{ width: 1, background: '#E5E7EB' }} />
              <LocationChip label="친구" user={friend} nickname={friend?.nickname} color="#EC4899" />
            </div>
          </div>

          {/* 추천 버튼 */}
          {!noLocation && (
            <button
              className="mp-btn-primary"
              onClick={getRecommendations}
              disabled={fetching}
              style={{ width: '100%', padding: '16px', fontSize: 16, borderRadius: 12 }}
            >
              {fetching ? '⏳ 장소 검색 중...' : '🔍 중간 장소 추천받기'}
            </button>
          )}

          {noLocation && (
            <div className="mp-card animate-fadeUp" style={{ padding: 20, textAlign: 'center' }}>
              <div style={{ fontSize: 32, marginBottom: 10 }}>📡</div>
              <p style={{ fontSize: 14, fontWeight: 700, color: '#374151', margin: '0 0 6px' }}>위치 공유가 필요해요</p>
              <p style={{ fontSize: 13, color: '#6B7280', margin: '0 0 14px', lineHeight: 1.6 }}>
                {!me?.lat ? `나(${currentUser.nickname}) ` : ''}
                {!me?.lat && !friend?.lat ? '· ' : ''}
                {!friend?.lat ? `${friend?.nickname || '친구'}` : ''}
                의 위치가 없어요.
              </p>
              <button
                className="mp-btn-primary"
                onClick={() => router.push('/dashboard')}
                style={{ padding: '10px 20px', fontSize: 13 }}
              >
                대시보드에서 위치 공유 →
              </button>
            </div>
          )}

          {error && (
            <div style={{ background: '#FEF2F2', borderRadius: 10, padding: '12px 16px' }}>
              <p style={{ fontSize: 13, color: '#EF4444', margin: 0 }}>{error}</p>
            </div>
          )}

          {/* 추천 결과 */}
          {recommendations.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <p style={{ fontSize: 14, fontWeight: 700, color: 'white', margin: 0 }}>
                추천 장소 TOP {recommendations.length}
              </p>
              {recommendations.map((rec, i) => (
                <PlaceCard key={i} rec={rec} rank={i} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function LocationChip({ label, user, nickname, color }: {
  label: string; user: User | null; nickname?: string; color: string;
}) {
  return (
    <div style={{ flex: 1 }}>
      <p style={{ fontSize: 11, color: '#9CA3AF', margin: '0 0 4px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>{label}</p>
      <p style={{ fontSize: 14, fontWeight: 700, color: '#1A1A2E', margin: '0 0 4px' }}>{nickname || '...'}</p>
      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
        <div style={{ width: 8, height: 8, borderRadius: '50%', background: user?.lat ? color : '#D1D5DB' }} />
        <span style={{ fontSize: 12, color: user?.lat ? color : '#9CA3AF', fontWeight: 600 }}>
          {user?.lat ? '위치 공유됨' : '위치 없음'}
        </span>
      </div>
    </div>
  );
}

function PlaceCard({ rec, rank }: { rec: Recommendation; rank: number }) {
  const color = RANK_COLORS[rank] || '#6B7280';
  return (
    <div className="mp-card animate-fadeUp" style={{ padding: '16px', border: rank === 0 ? `2px solid ${color}` : '1px solid #F3F4F6' }}>
      <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
        <div style={{
          width: 40, height: 40, borderRadius: 10,
          background: `${color}18`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 18, flexShrink: 0,
        }}>
          {RANK_BADGES[rank]}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 3, flexWrap: 'wrap' }}>
            <p style={{ fontSize: 15, fontWeight: 800, color: '#1A1A2E', margin: 0 }}>{rec.place_name}</p>
            <span style={{ background: '#F3F4F6', fontSize: 11, color: '#6B7280', padding: '2px 7px', borderRadius: 5, fontWeight: 600, flexShrink: 0 }}>
              {rec.category?.split('>').pop()?.trim() || rec.category}
            </span>
          </div>
          {rec.road_address && (
            <p style={{ fontSize: 12, color: '#6B7280', margin: '0 0 8px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              📌 {rec.road_address}
            </p>
          )}
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <DistBadge label="나까지" dist={rec.distance_a} color="#7048E8" />
            <DistBadge label="친구까지" dist={rec.distance_b} color="#EC4899" />
            <DistBadge label="편차" dist={rec.distance_diff} color={rec.distance_diff < 0.5 ? '#10B981' : '#EF4444'} />
          </div>
        </div>
        <div style={{ textAlign: 'right', flexShrink: 0 }}>
          <p style={{ fontSize: 10, color: '#9CA3AF', margin: '0 0 1px' }}>score</p>
          <p style={{ fontSize: 20, fontWeight: 900, color, margin: 0 }}>{rec.score.toFixed(1)}</p>
        </div>
      </div>
    </div>
  );
}

function DistBadge({ label, dist, color }: { label: string; dist: number; color: string }) {
  return (
    <div style={{ background: `${color}15`, borderRadius: 6, padding: '3px 8px', display: 'flex', alignItems: 'center', gap: 4 }}>
      <span style={{ fontSize: 11, color, fontWeight: 700 }}>{label}</span>
      <span style={{ fontSize: 11, color, fontWeight: 600 }}>
        {dist < 1 ? `${Math.round(dist * 1000)}m` : `${dist.toFixed(1)}km`}
      </span>
    </div>
  );
}
