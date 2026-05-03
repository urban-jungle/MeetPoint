import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase';

// GET /api/users?id=xxx 또는 /api/users?nickname=xxx
export async function GET(request: NextRequest) {
  const supabase = createServerClient();
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  const nickname = searchParams.get('nickname');

  if (id) {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', id)
      .single();

    if (error) return NextResponse.json({ error: '사용자를 찾을 수 없습니다.' }, { status: 404 });
    return NextResponse.json(data);
  }

  if (nickname) {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('nickname', nickname)
      .single();

    if (error) return NextResponse.json({ error: '사용자를 찾을 수 없습니다.' }, { status: 404 });
    return NextResponse.json(data);
  }

  return NextResponse.json({ error: 'id 또는 nickname 파라미터가 필요합니다.' }, { status: 400 });
}

// POST /api/users - 닉네임으로 사용자 생성 또는 조회
export async function POST(request: NextRequest) {
  const supabase = createServerClient();
  const { nickname } = await request.json();

  if (!nickname || typeof nickname !== 'string') {
    return NextResponse.json({ error: '닉네임이 필요합니다.' }, { status: 400 });
  }

  const trimmed = nickname.trim();
  if (trimmed.length < 2 || trimmed.length > 10) {
    return NextResponse.json({ error: '닉네임은 2~10자여야 합니다.' }, { status: 400 });
  }

  // 기존 사용자 조회
  const { data: existing } = await supabase
    .from('users')
    .select('*')
    .eq('nickname', trimmed)
    .single();

  if (existing) {
    return NextResponse.json(existing);
  }

  // 신규 생성
  const { data, error } = await supabase
    .from('users')
    .insert({ nickname: trimmed })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: '사용자 생성에 실패했습니다.' }, { status: 500 });
  }

  return NextResponse.json(data, { status: 201 });
}
