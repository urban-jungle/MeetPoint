'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { CurrentUser } from '@/types';

export function useCurrentUser() {
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const stored = localStorage.getItem('meetpoint_user');
    if (!stored) {
      router.replace('/');
    } else {
      try {
        setCurrentUser(JSON.parse(stored));
      } catch {
        localStorage.removeItem('meetpoint_user');
        router.replace('/');
      }
    }
    setLoading(false);
  }, [router]);

  const logout = () => {
    localStorage.removeItem('meetpoint_user');
    router.replace('/');
  };

  return { currentUser, loading, logout };
}
