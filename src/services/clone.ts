// App records are JSON backup data, so this clone strips Vue proxies before saving or editing drafts.
export function cloneData<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}
