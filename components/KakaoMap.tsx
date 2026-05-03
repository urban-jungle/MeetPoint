'use client';

import { useEffect, useRef } from 'react';
import type { User } from '@/types';
import type { Recommendation } from '@/types';

declare global {
  interface Window {
    kakao: any;
  }
}

interface KakaoMapProps {
  myLocation?: { lat: number; lng: number } | null;
  friends?: User[];
  midpoint?: { lat: number; lng: number } | null;
  recommendations?: Recommendation[];
  center?: { lat: number; lng: number };
  onMapReady?: (map: any) => void;
}

const COLORS = {
  me: '#5B6EF5',
  friend: '#F59E0B',
  midpoint: '#10B981',
  place1: '#EF4444',
  place2: '#EC4899',
  place3: '#8B5CF6',
};

export default function KakaoMap({
  myLocation,
  friends = [],
  midpoint,
  recommendations = [],
  center,
  onMapReady,
}: KakaoMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);

  const clearMarkers = () => {
    markersRef.current.forEach((m) => m.setMap(null));
    markersRef.current = [];
  };

  const createCustomMarker = (
    map: any,
    lat: number,
    lng: number,
    color: string,
    emoji: string,
    label?: string
  ) => {
    const content = `
      <div style="
        display:flex; flex-direction:column; align-items:center; gap:2px;
        filter: drop-shadow(0 2px 6px rgba(0,0,0,0.2));
      ">
        <div style="
          width:36px; height:36px; border-radius:50%;
          background:${color}; border:3px solid white;
          display:flex; align-items:center; justify-content:center;
          font-size:16px;
        ">${emoji}</div>
        ${label ? `<div style="
          background:${color}; color:white; font-size:10px; font-weight:700;
          padding:2px 6px; border-radius:4px; white-space:nowrap;
        ">${label}</div>` : ''}
      </div>
    `;
    const position = new window.kakao.maps.LatLng(lat, lng);
    const overlay = new window.kakao.maps.CustomOverlay({
      position,
      content,
      yAnchor: 1,
    });
    overlay.setMap(map);
    return overlay;
  };

  const updateMarkers = (map: any) => {
    clearMarkers();
    const bounds = new window.kakao.maps.LatLngBounds();

    if (myLocation) {
      const m = createCustomMarker(
        map,
        myLocation.lat,
        myLocation.lng,
        COLORS.me,
        '😊',
        '나'
      );
      markersRef.current.push(m);
      bounds.extend(new window.kakao.maps.LatLng(myLocation.lat, myLocation.lng));
    }

    friends.forEach((f) => {
      if (f.lat && f.lng) {
        const m = createCustomMarker(
          map,
          f.lat,
          f.lng,
          COLORS.friend,
          '👤',
          f.nickname
        );
        markersRef.current.push(m);
        bounds.extend(new window.kakao.maps.LatLng(f.lat, f.lng));
      }
    });

    if (midpoint) {
      const m = createCustomMarker(
        map,
        midpoint.lat,
        midpoint.lng,
        COLORS.midpoint,
        '⭐',
        '중심점'
      );
      markersRef.current.push(m);
      bounds.extend(new window.kakao.maps.LatLng(midpoint.lat, midpoint.lng));
    }

    const placeColors = [COLORS.place1, COLORS.place2, COLORS.place3];
    recommendations.slice(0, 3).forEach((rec, i) => {
      const m = createCustomMarker(
        map,
        rec.place_lat,
        rec.place_lng,
        placeColors[i],
        `${i + 1}`,
        rec.place_name.length > 6 ? rec.place_name.slice(0, 6) + '..' : rec.place_name
      );
      markersRef.current.push(m);
      bounds.extend(new window.kakao.maps.LatLng(rec.place_lat, rec.place_lng));
    });

    // 마커가 있으면 자동 줌/센터
    const hasMarkers =
      myLocation ||
      friends.some((f) => f.lat && f.lng) ||
      midpoint ||
      recommendations.length > 0;

    if (hasMarkers && markersRef.current.length > 1) {
      map.setBounds(bounds, 60);
    }
  };

  useEffect(() => {
    const initMap = () => {
      if (!mapContainerRef.current) return;

      const centerLatLng = center
        ? new window.kakao.maps.LatLng(center.lat, center.lng)
        : myLocation
        ? new window.kakao.maps.LatLng(myLocation.lat, myLocation.lng)
        : new window.kakao.maps.LatLng(37.5665, 126.978); // 서울 시청

      const map = new window.kakao.maps.Map(mapContainerRef.current, {
        center: centerLatLng,
        level: 5,
      });

      mapRef.current = map;
      updateMarkers(map);
      onMapReady?.(map);
    };

    if (window.kakao && window.kakao.maps) {
      window.kakao.maps.load(initMap);
    } else {
      // SDK 로드 대기
      const checkInterval = setInterval(() => {
        if (window.kakao && window.kakao.maps) {
          clearInterval(checkInterval);
          window.kakao.maps.load(initMap);
        }
      }, 200);
      return () => clearInterval(checkInterval);
    }
  }, []);

  // 마커 업데이트 (데이터 변경 시)
  useEffect(() => {
    if (mapRef.current) {
      updateMarkers(mapRef.current);
    }
  }, [myLocation, friends, midpoint, recommendations]);

  return (
    <div
      ref={mapContainerRef}
      style={{ width: '100%', height: '100%', borderRadius: 16 }}
    />
  );
}
