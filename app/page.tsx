'use client';

import dynamic from 'next/dynamic';

const HockeyGame = dynamic(() => import('@/components/HockeyGame'), { ssr: false });

export default function Home() {
  return <HockeyGame />;
}
