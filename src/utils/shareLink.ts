import { AcrptAppState } from '../types/acrpt';

const HASH_PREFIX = '#acrpt=';

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(b64url: string): Uint8Array {
  const padded = b64url.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64url.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function gzipCompress(data: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([data as unknown as BlobPart]).stream().pipeThrough(new CompressionStream('gzip'));
  const buffer = await new Response(stream).arrayBuffer();
  return new Uint8Array(buffer);
}

async function gzipDecompress(data: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([data as unknown as BlobPart]).stream().pipeThrough(new DecompressionStream('gzip'));
  const buffer = await new Response(stream).arrayBuffer();
  return new Uint8Array(buffer);
}

export async function encodeStateToShareUrl(state: AcrptAppState): Promise<string> {
  const json = JSON.stringify({
    examinees: state.examinees,
    settings: state.settings,
  });
  const utf8 = new TextEncoder().encode(json);

  let token: string;
  if (typeof CompressionStream !== 'undefined') {
    const gz = await gzipCompress(utf8);
    token = `gz.${toBase64Url(gz)}`;
  } else {
    token = `b64.${toBase64Url(utf8)}`;
  }

  return `${window.location.origin}${window.location.pathname}${window.location.search}${HASH_PREFIX}${token}`;
}

export async function decodeStateFromHash(hash: string): Promise<AcrptAppState | null> {
  if (!hash || !hash.startsWith(HASH_PREFIX)) return null;
  try {
    const token = hash.slice(HASH_PREFIX.length).trim();
    if (!token) return null;

    let bytes: Uint8Array;
    if (token.startsWith('gz.')) {
      if (typeof DecompressionStream === 'undefined') return null;
      bytes = await gzipDecompress(fromBase64Url(token.slice(3)));
    } else if (token.startsWith('b64.')) {
      bytes = fromBase64Url(token.slice(4));
    } else {
      bytes = fromBase64Url(token);
    }

    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as AcrptAppState;
    if (!parsed || !Array.isArray(parsed.examinees) || !parsed.settings) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function copyTextToClipboard(text: string): Promise<void> {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {
      // Fallback below for sandboxed iframes (e.g., Google Apps Script)
    }
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.left = '-9999px';
  document.body.appendChild(textarea);
  textarea.select();
  const ok = document.execCommand('copy');
  document.body.removeChild(textarea);
  if (!ok) {
    throw new Error('Clipboard copy failed');
  }
}

export const SUPABASE_SYNC_SQL = `alter table public.acrpt_examinees
  add column if not exists client_id text unique,
  add column if not exists isoc_unit text,
  add column if not exists scores jsonb default '{}'::jsonb;

create table if not exists public.acrpt_settings (
  id text primary key,
  settings jsonb not null,
  updated_at timestamptz default now()
);

alter table public.acrpt_examinees enable row level security;
alter table public.acrpt_settings enable row level security;

drop policy if exists "Allow public access" on public.acrpt_examinees;
create policy "Allow public access" on public.acrpt_examinees
  for all to anon, authenticated using (true) with check (true);

drop policy if exists "Allow public access" on public.acrpt_settings;
create policy "Allow public access" on public.acrpt_settings
  for all to anon, authenticated using (true) with check (true);

alter publication supabase_realtime add table public.acrpt_examinees;
alter publication supabase_realtime add table public.acrpt_settings;`;
