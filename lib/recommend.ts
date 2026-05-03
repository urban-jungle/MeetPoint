import { haversineDistance } from './haversine';
import type { PlaceCandidate, Recommendation } from '@/types';

const WEIGHT = 1; // 가중치 (공정성 비중)

/**
 * 장소 후보 목록에 추천 점수를 계산하고 정렬해 반환
 * score = 평균 이동거리 + 거리 편차 × 가중치
 * score가 낮을수록 좋은 장소
 */
export function scoreAndRank(
  places: PlaceCandidate[],
  userA: { lat: number; lng: number },
  userB: { lat: number; lng: number },
  topN = 5
): Recommendation[] {
  const scored = places.map((place) => {
    const placeLat = parseFloat(place.y);
    const placeLng = parseFloat(place.x);

    const distA = haversineDistance(userA.lat, userA.lng, placeLat, placeLng);
    const distB = haversineDistance(userB.lat, userB.lng, placeLat, placeLng);

    const avgDist = (distA + distB) / 2;
    const distDiff = Math.abs(distA - distB);
    const score = avgDist + distDiff * WEIGHT;

    return {
      place_name: place.place_name,
      place_lat: placeLat,
      place_lng: placeLng,
      category: place.category_name,
      score,
      avg_distance: avgDist,
      distance_diff: distDiff,
      distance_a: distA,
      distance_b: distB,
      road_address: place.road_address_name || place.address_name || '',
      phone: place.phone || '',
    } as Recommendation;
  });

  return scored.sort((a, b) => a.score - b.score).slice(0, topN);
}
