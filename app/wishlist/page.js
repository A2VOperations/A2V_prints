'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function WishlistPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/drafts');
  }, [router]);

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-8">
      <div className="text-center">
        <p className="text-sm font-bold text-slate-600">Redirecting to Drafts...</p>
      </div>
    </div>
  );
}
