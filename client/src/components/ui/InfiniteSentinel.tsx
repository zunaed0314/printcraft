'use client';
import { useEffect, useRef } from 'react';
import { Spinner } from './Spinner';


export function InfiniteSentinel({ hasMore, loading, onVisible }: { hasMore: boolean; loading: boolean; onVisible: () => void }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node || !hasMore) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !loading) onVisible();
      },
      { rootMargin: '400px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, loading, onVisible]);

  if (!hasMore) return null;
  return (
    <div ref={ref} className="flex justify-center py-6">
      {loading ? <Spinner className="text-primary" /> : <button className="btn btn-outline btn-sm" onClick={onVisible}>Load more</button>}
    </div>
  );
}
