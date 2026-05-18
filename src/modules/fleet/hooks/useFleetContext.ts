import { useState, useEffect } from 'react';
import { fetchFleetContext, FleetContext } from '../context-fetcher';

export function useFleetContext(room: string): { context: FleetContext | null; loading: boolean; error: string | null; refresh: () => void } {
  const [context, setContext] = useState<FleetContext | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchFleetContext(room).then(c => { if (!cancelled) { setContext(c); setLoading(false); } }).catch(e => { if (!cancelled) { setError(String(e)); setLoading(false); } });
    return () => { cancelled = true; };
  }, [room]);
  return { context, loading, error, refresh: () => setLoading(true) };
}
