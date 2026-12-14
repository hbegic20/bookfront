export type Joined<T> = T | T[] | null;

export function one<T>(v: Joined<T>): T | null {
  return Array.isArray(v) ? (v[0] ?? null) : v;
}
