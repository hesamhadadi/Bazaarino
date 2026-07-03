import { slugify } from '@/lib/slug';

const OBJECT_ID_RE = /^[a-f0-9]{24}$/i;
const OBJECT_ID_SUFFIX_RE = /([a-f0-9]{24})$/i;

export function extractAdId(value: string) {
  const raw = String(value || '').trim();
  if (OBJECT_ID_RE.test(raw)) return raw;
  const match = raw.match(OBJECT_ID_SUFFIX_RE);
  return match?.[1] || raw;
}

export function getAdPath(ad: { _id: string | { toString(): string }; title?: string }) {
  const id = String(ad._id);
  const titleSlug = slugify(ad.title || '').slice(0, 80);
  return `/ads/${titleSlug ? `${titleSlug}-` : ''}${id}`;
}
