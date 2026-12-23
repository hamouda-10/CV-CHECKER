import type { ResumeDraft } from '../types';
import { EMPTY_DRAFT } from './storage';

function utf8ToBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToUtf8(b64url: string): string {
  const b64 = b64url.replace(/-/g, '+').replace(/_/g, '/');
  const padded = b64 + '==='.slice((b64.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function encodeShareDraft(draft: ResumeDraft): string {
  const payload = JSON.stringify({ v: 1, d: draft });
  return utf8ToBase64Url(payload);
}

export function buildShareUrl(draft: ResumeDraft): string {
  const token = encodeShareDraft(draft);
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}#share=${token}`;
}

export function decodeShareDraftFromHash(hash = window.location.hash): ResumeDraft | null {
  if (!hash || !hash.includes('share=')) return null;
  try {
    const raw = hash.split('share=')[1]?.split('&')[0];
    if (!raw) return null;
    const parsed = JSON.parse(base64UrlToUtf8(raw)) as { v?: number; d?: Partial<ResumeDraft> };
    if (!parsed?.d || typeof parsed.d !== 'object') return null;
    return {
      ...structuredClone(EMPTY_DRAFT),
      ...parsed.d,
      experience: Array.isArray(parsed.d.experience) && parsed.d.experience.length
        ? parsed.d.experience
        : structuredClone(EMPTY_DRAFT.experience),
      education: Array.isArray(parsed.d.education) && parsed.d.education.length
        ? parsed.d.education
        : structuredClone(EMPTY_DRAFT.education),
      projects: Array.isArray(parsed.d.projects) ? parsed.d.projects : [],
      sectionOrder: Array.isArray(parsed.d.sectionOrder) && parsed.d.sectionOrder.length
        ? parsed.d.sectionOrder
        : [...EMPTY_DRAFT.sectionOrder],
    };
  } catch {
    return null;
  }
}
