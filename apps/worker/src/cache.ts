type Snapshot<T> = {
  value: T | null;
  at: number | null;
  error: boolean;
  retryAt?: number;
};
export async function cached<T>(
  key: string,
  url: string,
  parse: (data: unknown) => T,
) {
  const cache = (caches as CacheStorage & { default: Cache }).default;
  const id = "https://crema-dashboard.invalid/v1/" + encodeURIComponent(key);
  const old = await cache
    .match(id)
    .then((r) => r?.json() as Promise<Snapshot<T>>)
    .catch(() => undefined);
  const now = Date.now();
  if (old && old.retryAt && now < old.retryAt) return old;
  let item: Snapshot<T>;
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(7000) });
    if (!r.ok) throw Error(String(r.status));
    item = {
      value: parse(await r.json()),
      at: now,
      error: false,
      retryAt: now + 1800000,
    };
  } catch {
    const valid = old?.at && now - old.at < 86400000 ? old : null;
    item = {
      value: valid?.value ?? null,
      at: valid?.at ?? null,
      error: true,
      retryAt: now + 300000,
    };
  }
  const ttl = item.at
    ? Math.max(1, 86400 - Math.floor((now - item.at) / 1000))
    : 300;
  await cache
    .put(
      id,
      Response.json(item, {
        headers: { "Cache-Control": "public,max-age=" + ttl },
      }),
    )
    .catch(() => {});
  return item;
}
