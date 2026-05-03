import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase';

// GET /api/messages?userId=xxx&friendId=xxx
export async function GET(request: NextRequest) {
  const supabase = createServerClient();
  const { searchParams } = new URL(request.url);
  const userId = searchParams.get('userId');
  const friendId = searchParams.get('friendId');

  if (!userId || !friendId) {
    return NextResponse.json({ error: 'userId, friendId가 필요합니다.' }, { status: 400 });
  }

  // 양방향 메시지 조회
  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .or(
      `and(sender_id.eq.${userId},receiver_id.eq.${friendId}),and(sender_id.eq.${friendId},receiver_id.eq.${userId})`
    )
    .order('created_at', { ascending: true });

  if (error) {
    return NextResponse.json({ error: '메시지 조회 실패' }, { status: 500 });
  }

  return NextResponse.json(data);
}

// POST /api/messages
export async function POST(request: NextRequest) {
  const supabase = createServerClient();
  const { senderId, receiverId, content } = await request.json();

  if (!senderId || !receiverId || !content?.trim()) {
    return NextResponse.json({ error: '필수 항목 누락' }, { status: 400 });
  }

  const { data, error } = await supabase
    .from('messages')
    .insert({
      sender_id: senderId,
      receiver_id: receiverId,
      content: content.trim(),
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: '메시지 전송 실패' }, { status: 500 });
  }

  return NextResponse.json(data, { status: 201 });
}
