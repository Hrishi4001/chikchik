'use client';

import { useEffect } from 'react';
import { useStore } from '@/context/StoreContext';
import HomePage from '@/app/page';

export default function JackpotAutoOpen() {
  const { setIsJackpotOpen } = useStore();

  useEffect(() => {
    setIsJackpotOpen(true);
  }, [setIsJackpotOpen]);

  return <HomePage />;
}
