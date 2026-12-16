const AVATAR_PALETTE = [
  ['#7bb8ff', '#5856d6'],
  ['#ffc36b', '#ff9500'],
  ['#7be0a5', '#248a3d'],
  ['#d7a1ff', '#8944ab'],
  ['#ff9e9a', '#d70015'],
];

export const avatarColors = (name: string): [string, string] => {
  let hash = 0;
  for (const char of String(name || '?')) {
    hash = (hash * 31 + (char.codePointAt(0) ?? 0)) >>> 0;
  }
  const [a, b] = AVATAR_PALETTE[hash % AVATAR_PALETTE.length];
  return [a, b];
};

export const randomString = (length: number): string => {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  const bytes = new Uint8Array(length);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let index = 0; index < length; index += 1) bytes[index] = Math.floor(Math.random() * 256);
  }
  return Array.from(bytes, (byte) => chars[byte % chars.length]).join('');
};

export const previewOf = (raw: string): string => {
  const text = String(raw || '').replace(/\s+/g, ' ').trim();
  return text.length > 42 ? `${text.slice(0, 34)}…${text.slice(-6)}` : text;
};

export const isValidHttpUrl = (value: string): boolean => {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
};

export const copyText = async (text: string): Promise<boolean> => {
  if (!text) return false;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    throw new Error('clipboard unavailable');
  } catch {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;';
    document.body.appendChild(textarea);
    textarea.select();
    try {
      const copied = document.execCommand('copy');
      textarea.remove();
      return copied;
    } catch {
      textarea.remove();
      return false;
    }
  }
};

export const minutesAgo = (minutes: number): string =>
  new Date(Date.now() - minutes * 60000).toISOString();
export const hoursAgo = (hours: number): string => minutesAgo(hours * 60);
export const daysAgo = (days: number): string => hoursAgo(days * 24);

export const makeId = (prefix: string, length = 12): string =>
  `${prefix}_${Date.now().toString(36)}${randomString(length)}`;
