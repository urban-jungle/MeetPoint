import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase';

// GET /api/friends?userId=xxx
export async function GET(request: NextRequest) {
  const supabase = createServerClient();
  const { searchParams } = new URL(request.url);
  const userId = searchParams.get('userId');

  if (!userId) {
    return NextResponse.json({ error: 'userId가 필요합니다.' }, { status: 400 });
  }

  const { data, error } = await supabase
    .from('friends')
    .select(`
      *,
      friend:users!friends_friend_id_fkey (*)
    `)
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json({ error: '친구 목록 조회 실패' }, { status: 500 });
  }

  return NextResponse.json(data);
}

// POST /api/friends - 닉네임으로 친구 추가
export async function POST(request: NextRequest) {
  const supabase = createServerClient();
  const { userId, friendNickname } = await request.json();

  if (!userId || !friendNickname) {
    return NextResponse.json({ error: '필수 항목이 누락되었습니다.' }, { status: 400 });
  }

  // 친구 사용자 찾기
  const { data: friendUser, error: findError } = await supabase
    .from('users')
    .select('id, nickname')
    .eq('nickname', friendNickname.trim())
    .single();

  if (findError || !friendUser) {
    return NextResponse.json({ error: `'${friendNickname}' 닉네임의 사용자를 찾을 수 없어요.` }, { status: 404 });
  }

  if (friendUser.id === userId) {
    return NextResponse.json({ error: '자기 자신은 추가할 수 없어요.' }, { status: 400 });
  }

  // 이미 친구인지 확인
  const { data: existing } = await supabase
    .from('friends')
    .select('id')
    .eq('user_id', userId)
    .eq('friend_id', friendUser.id)
    .single();

  if (existing) {
    return NextResponse.json({ error: '이미 친구로 등록된 사용자예요.' }, { status: 409 });
  }

  // 친구 관계 생성 (양방향)
  const { error: insertError } = await supabase.from('friends').insert([
    { user_id: userId, friend_id: friendUser.id },
    { user_id: friendUser.id, friend_id: userId },
  ]);

  if (insertError) {
    return NextResponse.json({ error: '친구 추가 실패' }, { status: 500 });
  }

  return NextResponse.json({ message: '친구가 추가되었습니다.', friend: friendUser }, { status: 201 });
}

// DELETE /api/friends - 친구 삭제
export async function DELETE(request: NextRequest) {
  const supabase = createServerClient();
  const { userId, friendId } = await request.json();

  if (!userId || !friendId) {
    return NextResponse.json({ error: '필수 항목 누락' }, { status: 400 });
  }

  // 양방향 삭제
  await supabase
    .from('friends')
    .delete()
    .or(`and(user_id.eq.${userId},friend_id.eq.${friendId}),and(user_id.eq.${friendId},friend_id.eq.${userId})`);

  return NextResponse.json({ message: '친구가 삭제되었습니다.' });
}
