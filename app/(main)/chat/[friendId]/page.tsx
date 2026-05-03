'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import type { Message, User } from '@/types';

export default function ChatPage() {
  const { currentUser, loading } = useCurrentUser();
  const params = useParams();
  const router = useRouter();
  const friendId = params.friendId as string;

  const [friend, setFriend] = useState<User | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [content, setContent] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!friendId) return;
    fetch(`/api/users?id=${friendId}`).then(r => r.json()).then(setFriend).catch(console.error);
  }, [friendId]);

  const fetchMessages = useCallback(async () => {
    if (!currentUser || !friendId) return;
    const res = await fetch(`/api/messages?userId=${currentUser.id}&friendId=${friendId}`);
    if (res.ok) setMessages(await res.json());
  }, [currentUser, friendId]);

  useEffect(() => {
    if (!currentUser) return;
    fetchMessages();
    const interval = setInterval(fetchMessages, 3000);
    return () => clearInterval(interval);
  }, [currentUser, fetchMessages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async () => {
    const text = content.trim();
    if (!text || !currentUser) return;
    setSending(true);
    setContent('');
    await fetch('/api/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ senderId: currentUser.id, receiverId: friendId, content: text }),
    });
    await fetchMessages();
    setSending(false);
    inputRef.current?.focus();
  };

  const formatTime = (iso: string) =>
    new Date(iso).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });

  if (loading || !currentUser) {
    return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh', color: 'white', fontSize: 18 }}>로딩 중...</div>;
  }

  return (
    <div style={{ padding: '28px 48px', maxWidth: 900, margin: '0 auto' }}>
      {/* 채팅 헤더 */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 20 }}>
        <button
          onClick={() => router.back()}
          style={{
            background: 'rgba(255,255,255,0.15)', border: 'none', color: 'white',
            borderRadius: 8, padding: '8px 14px', cursor: 'pointer', fontSize: 15, fontFamily: 'inherit',
          }}
        >
          ← 뒤로
        </button>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 44, height: 44, borderRadius: '50%',
            background: 'linear-gradient(135deg, #F59E0B, #D97706)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: 'white', fontSize: 18, fontWeight: 800,
          }}>
            {friend?.nickname?.[0]?.toUpperCase() || '?'}
          </div>
          <div>
            <h1 style={{ fontSize: 20, fontWeight: 800, color: 'white', margin: 0 }}>
              {friend?.nickname || '...'}
            </h1>
            <p style={{ fontSize: 12, color: friend?.lat ? '#6EE7B7' : '#9CA3AF', margin: '2px 0 0' }}>
              {friend?.lat ? '📍 위치 공유됨' : '📍 위치 미공유'}
            </p>
          </div>
        </div>
        {friend?.lat && friend?.lng && (
          <button
            onClick={() => router.push(`/recommend/${friendId}`)}
            style={{
              marginLeft: 'auto',
              background: '#10B981', color: 'white', border: 'none',
              borderRadius: 8, padding: '9px 16px', fontSize: 13, fontWeight: 700,
              cursor: 'pointer', fontFamily: 'inherit',
            }}
          >
            📍 장소 추천받기
          </button>
        )}
      </div>

      {/* 채팅 창 */}
      <div style={{
        background: 'white', borderRadius: 16, overflow: 'hidden',
        boxShadow: '0 4px 20px rgba(0,0,0,0.12)',
        display: 'flex', flexDirection: 'column', height: 520,
      }}>
        {/* 메시지 목록 */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '20px', display: 'flex', flexDirection: 'column', gap: 10, background: '#F9FAFB' }}>
          {messages.length === 0 && (
            <div style={{ textAlign: 'center', color: '#9CA3AF', fontSize: 14, marginTop: 60 }}>
              💬 {friend?.nickname}님에게 첫 메시지를 보내보세요!
            </div>
          )}
          {messages.map(msg => {
            const isMine = msg.sender_id === currentUser.id;
            return (
              <div key={msg.id} style={{ display: 'flex', flexDirection: isMine ? 'row-reverse' : 'row', alignItems: 'flex-end', gap: 8 }}>
                {!isMine && (
                  <div style={{
                    width: 32, height: 32, borderRadius: '50%',
                    background: 'linear-gradient(135deg, #F59E0B, #D97706)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: 'white', fontSize: 13, fontWeight: 800, flexShrink: 0,
                  }}>
                    {friend?.nickname?.[0]?.toUpperCase()}
                  </div>
                )}
                <div style={{ maxWidth: '68%', display: 'flex', flexDirection: isMine ? 'row-reverse' : 'row', alignItems: 'flex-end', gap: 6 }}>
                  <div style={{
                    padding: '10px 14px',
                    borderRadius: isMine ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                    background: isMine ? 'linear-gradient(135deg, #7048E8, #9B59B6)' : 'white',
                    color: isMine ? 'white' : '#1A1A2E',
                    fontSize: 14, lineHeight: 1.5,
                    boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
                    wordBreak: 'break-word',
                  }}>
                    {msg.content}
                  </div>
                  <span style={{ fontSize: 10, color: '#9CA3AF', whiteSpace: 'nowrap', flexShrink: 0 }}>
                    {formatTime(msg.created_at)}
                  </span>
                </div>
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>

        {/* 입력창 */}
        <div style={{ background: 'white', borderTop: '1px solid #E5E7EB', padding: '12px 16px', display: 'flex', gap: 10, alignItems: 'center' }}>
          <input
            ref={inputRef}
            placeholder={`${friend?.nickname || '친구'}에게 메시지 보내기...`}
            value={content}
            onChange={e => setContent(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
            style={{
              flex: 1, padding: '11px 16px', borderRadius: 24,
              border: '1.5px solid #E5E7EB', fontSize: 14, outline: 'none',
              fontFamily: 'inherit', background: '#F9FAFB', transition: 'border-color 0.2s',
            }}
            onFocus={e => (e.target.style.borderColor = '#7048E8')}
            onBlur={e => (e.target.style.borderColor = '#E5E7EB')}
          />
          <button
            onClick={sendMessage}
            disabled={sending || !content.trim()}
            style={{
              width: 44, height: 44, borderRadius: '50%',
              background: content.trim() ? 'linear-gradient(135deg, #7048E8, #9B59B6)' : '#E5E7EB',
              border: 'none', cursor: content.trim() ? 'pointer' : 'not-allowed',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 18, transition: 'background 0.2s', flexShrink: 0,
              color: content.trim() ? 'white' : '#9CA3AF',
            }}
          >
            ➤
          </button>
        </div>
      </div>
    </div>
  );
}
