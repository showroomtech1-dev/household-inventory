/** Small in-memory cache with a time limit and a size cap. */
export class TtlCache<V> {
  private readonly map = new Map<string, { value: V; expires: number }>();
  constructor(
    private readonly ttlMs: number,
    private readonly max = 5000,
  ) {}
  get(key: string): V | undefined {
    const hit = this.map.get(key);
    if (hit && hit.expires > Date.now()) return hit.value;
    if (hit) this.map.delete(key);
    return undefined;
  }
  set(key: string, value: V): void {
    if (this.map.size >= this.max) this.map.delete(this.map.keys().next().value as string);
    this.map.set(key, { value, expires: Date.now() + this.ttlMs });
  }
  deleteWhere(match: (value: V) => boolean): void {
    for (const [key, { value }] of this.map) if (match(value)) this.map.delete(key);
  }
}
