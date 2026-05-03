import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase';
import { calcMidpoint } from '@/lib/haversine';
import { scoreAndRank } from '@/lib/recommend';
import type { PlaceCandidate } from '@/types';

const KAKAO_REST_KEY = process.env.KAKAO_REST_API_KEY;
const SEARCH_QUERIES = ['카페', '식당', '음식점'];
const SEARCH_RADIUS = 1500; // 1.5km

async function searchKakaoPlaces(
  query: string,
  lat: number,
  lng: number
): Promise<PlaceCandidate[]> {
  if (!KAKAO_REST_KEY) return [];

  const url = new URL('https://dapi.kakao.com/v2/local/search/keyword.json');
  url.searchParams.set('query', query);
  url.searchParams.set('x', String(lng));
  url.searchParams.set('y', String(lat));
  url.searchParams.set('radius', String(SEARCH_RADIUS));
  url.searchParams.set('size', '15');
  url.searchParams.set('sort', 'distance');

  const res = await fetch(url.toString(), {
    headers: { Authorization: `KakaoAK ${KAKAO_REST_KEY}` },
  });

  if (!res.ok) return [];
  const json = await res.json();
  return json.documents || [];
}

// POST /api/recommend
export async function POST(request: NextRequest) {
  const supabase = createServerClient();
  const { userId, friendId } = await request.json();

  if (!userId || !friendId) {
    return NextResponse.json({ error: 'userId, friendId가 필요합니다.' }, { status: 400 });
  }

  // 두 사용자 위치 조회
  const [{ data: userA }, { data: userB }] = await Promise.all([
    supabase.from('users').select('*').eq('id', userId).single(),
    supabase.from('users').select('*').eq('id', friendId).single(),
  ]);

  if (!userA?.lat || !userA?.lng) {
    return NextResponse.json({ error: '내 위치가 공유되지 않았습니다. 대시보드에서 위치를 공유해 주세요.' }, { status: 400 });
  }
  if (!userB?.lat || !userB?.lng) {
    return NextResponse.json({ error: '친구 위치가 공유되지 않았습니다.' }, { status: 400 });
  }

  // 중심점 계산
  const midpoint = calcMidpoint(userA.lat, userA.lng, userB.lat, userB.lng);

  let allPlaces: PlaceCandidate[] = [];

  if (KAKAO_REST_KEY) {
    // Kakao Local API로 장소 후보 검색
    const results = await Promise.all(
      SEARCH_QUERIES.map((q) => searchKakaoPlaces(q, midpoint.lat, midpoint.lng))
    );
    // 중복 제거 (place id 기준)
    const seen = new Set<string>();
    for (const places of results) {
      for (const p of places) {
        if (!seen.has(p.id)) {
          seen.add(p.id);
          allPlaces.push(p);
        }
      }
    }
  } else {
    // Kakao API 키 없을 때 mock 데이터 (개발/테스트용)
    allPlaces = getMockPlaces(midpoint.lat, midpoint.lng);
  }

  if (allPlaces.length === 0) {
    return NextResponse.json({ error: '주변에 추천할 장소가 없습니다.' }, { status: 404 });
  }

  // 점수 계산 및 순위 정렬
  const recommendations = scoreAndRank(
    allPlaces,
    { lat: userA.lat, lng: userA.lng },
    { lat: userB.lat, lng: userB.lng },
    5
  );

  // 추천 결과 DB 저장
  const insertRows = recommendations.map((rec) => ({
    user_id: userId,
    friend_id: friendId,
    midpoint_lat: midpoint.lat,
    midpoint_lng: midpoint.lng,
    place_name: rec.place_name,
    place_lat: rec.place_lat,
    place_lng: rec.place_lng,
    category: rec.category,
    score: rec.score,
  }));

  await supabase.from('recommendations').insert(insertRows);

  return NextResponse.json({ recommendations, midpoint });
}

/** 카카오 API 키 없을 때 사용할 더미 데이터 */
function getMockPlaces(centerLat: number, centerLng: number): PlaceCandidate[] {
  const offsets = [
    [0.002, 0.003],
    [-0.001, 0.004],
    [0.004, -0.002],
    [-0.003, -0.001],
    [0.001, -0.003],
    [0.003, 0.001],
    [-0.002, 0.002],
    [0.000, 0.005],
  ];
  const names = [
    { name: '스타벅스 중간점점', cat: '음료 > 카페' },
    { name: '이디야커피 미팅점', cat: '음료 > 카페' },
    { name: '한솥도시락 센터점', cat: '음식점 > 도시락' },
    { name: '맥도날드 중앙점', cat: '음식점 > 패스트푸드' },
    { name: '할리스커피 공원점', cat: '음료 > 카페' },
    { name: '빕스 중간점', cat: '음식점 > 뷔페' },
    { name: '파리바게뜨 역점', cat: '음료 > 베이커리' },
    { name: 'GS25 편의점', cat: '편의점' },
  ];
  return offsets.map(([dLat, dLng], i) => ({
    id: `mock-${i}`,
    place_name: names[i].name,
    category_name: names[i].cat,
    x: String(centerLng + dLng),
    y: String(centerLat + dLat),
    road_address_name: '서울특별시 (mock 데이터)',
    address_name: '서울특별시',
    phone: '',
  }));
}
