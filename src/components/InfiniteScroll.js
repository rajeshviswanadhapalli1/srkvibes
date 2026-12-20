import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../store/api';
import { Spinner } from './Busy';

export const PAGE_SIZE = 24;
export const TABLE_PAGE_SIZE = 40;
const EMPTY_PARAMS = {};

function scrollParent(node) {
  let current = node?.parentElement;
  while (current) {
    const style = window.getComputedStyle(current);
    if (/(auto|scroll)/.test(style.overflowY)) return current;
    current = current.parentElement;
  }
  return null;
}

function queryString(params, skip, limit) {
  const search = new URLSearchParams();
  Object.entries(params || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') search.set(key, String(value));
  });
  search.set('skip', String(skip));
  search.set('limit', String(limit));
  return search.toString();
}

export function usePagedList({ path, role = 'public', params = EMPTY_PARAMS, limit = PAGE_SIZE, pick = 'items', enabled = true }) {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [skip, setSkip] = useState(0);
  const [pageLimit, setPageLimit] = useState(limit);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(Boolean(enabled));
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [extra, setExtra] = useState({});
  const sentinel = useRef(null);
  const loadingRef = useRef(false);
  const requestId = useRef(0);
  const paramsKey = useMemo(() => JSON.stringify(params || EMPTY_PARAMS), [params]);
  const signature = useMemo(() => JSON.stringify({ path, role, paramsKey, limit, enabled }), [path, role, paramsKey, limit, enabled]);

  const load = useCallback(async (nextSkip, append) => {
    if (!enabled || !path) return;
    const id = requestId.current + 1;
    requestId.current = id;
    loadingRef.current = true;
    if (append) setLoadingMore(true);
    else setLoading(true);
    setError('');
    try {
      const data = await api(`${path}?${queryString(JSON.parse(paramsKey), nextSkip, limit)}`, { role });
      if (id !== requestId.current) return;
      const list = data[pick] || data.items || [];
      setItems((current) => (append ? [...current, ...list] : list));
      setTotal(Number(data.total) || list.length);
      setSkip(Number(data.skip) || nextSkip);
      setPageLimit(Number(data.limit) || limit);
      setHasMore(Boolean(data.hasMore) || ((Number(data.skip) || nextSkip) + list.length < (Number(data.total) || 0)));
      setExtra(data);
    } catch (err) {
      if (id !== requestId.current) return;
      setError(err.message || 'Could not load this list.');
      if (!append) {
        setItems([]);
        setTotal(0);
        setHasMore(false);
      }
    } finally {
      if (id === requestId.current) {
        setLoading(false);
        setLoadingMore(false);
        loadingRef.current = false;
      }
    }
  }, [enabled, path, role, paramsKey, limit, pick]);

  useEffect(() => {
    setItems([]);
    setTotal(0);
    setSkip(0);
    setHasMore(false);
    load(0, false);
  }, [signature, load]);

  const loadMore = useCallback(() => {
    if (!hasMore || loadingRef.current) return;
    load(skip + pageLimit, true);
  }, [hasMore, load, skip, pageLimit]);

  useEffect(() => {
    const node = sentinel.current;
    if (!node) return undefined;
    const observer = new IntersectionObserver((entries) => {
      if (entries[0]?.isIntersecting) loadMore();
    }, { root: scrollParent(node), rootMargin: '280px' });
    observer.observe(node);
    return () => observer.disconnect();
  }, [loadMore, items.length, hasMore]);

  const reload = useCallback(() => load(0, false), [load]);

  return {
    items,
    total,
    skip,
    limit: pageLimit,
    hasMore,
    loading,
    loadingMore,
    error,
    extra,
    sentinel,
    shown: items.length,
    reload,
    loadMore,
  };
}

export function useInfinite(items, size = PAGE_SIZE) {
  const list = useMemo(() => items || [], [items]);
  return {
    visible: list,
    loading: false,
    loadingMore: false,
    hasMore: false,
    sentinel: { current: null },
    shown: list.length,
    total: list.length,
    items: list,
  };
}

export function InfiniteStatus({ loading, loadingMore, hasMore, shown, total, sentinel, error }) {
  return (
    <div className="py-4 text-center text-sm text-rose-900/55" ref={sentinel}>
      {error ? (
        <span className="font-semibold text-rose-700">{error}</span>
      ) : loading || loadingMore ? (
        <span className="inline-flex items-center gap-2 font-semibold text-maroon"><Spinner /> Loading more…</span>
      ) : hasMore ? (
        <span>Scroll for more</span>
      ) : total > 0 ? (
        <span>Showing {shown} of {total}</span>
      ) : null}
    </div>
  );
}

export function InfiniteGrid({ items, render, className, empty }) {
  if (!items?.length) return empty || null;
  return <div className={className}>{items.map(render)}</div>;
}
