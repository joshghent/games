export function load<T>(key: string, fallback: T): T {
  const text = localStorage.getItem(key);
  return text === null ? fallback : (JSON.parse(text) as T);
}

export function save(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value));
}
