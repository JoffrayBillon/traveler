export function normalizeInstructionLink(value: string) {
  const url = value.trim();
  if (!/^https?:\/\//i.test(url)) return;
  try {
    return new URL(url).href;
  } catch {
    return;
  }
}
