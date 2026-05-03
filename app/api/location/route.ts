import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase';

// PATCH /api/location - 사용자 위치 업데이트
export async function PATCH(request: NextRequest) {
  const supabase = createServerClient();
  const { userId, lat, lng } = await request.json();

  if (!userId || lat === undefined || lng === undefined) {
    return NextResponse.json({ error: 'userId, lat, lng가 필요합니다.' }, { status: 400 });
  }

  if (typeof lat !== 'number' || typeof lng !== 'number') {
    return NextResponse.json({ error: '좌표값이 올바르지 않습니다.' }, { status: 400 });
  }

  const { data, error } = await supabase
    .from('users')
    .update({
      lat,
      lng,
      location_updated_at: new Date().toISOString(),
    })
    .eq('id', userId)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: '위치 업데이트 실패' }, { status: 500 });
  }

  return NextResponse.json({ message: '위치가 업데이트되었습니다.', user: data });
}
