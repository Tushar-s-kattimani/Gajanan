import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** Normalizes local/public/Windows file paths or relative image URLs for browser rendering. */
export function getCleanImageUrl(url: string | undefined): string {
  if (!url) return '';
  let clean = url.trim();

  if (clean.startsWith('public/')) {
    clean = clean.replace('public/', '/');
  }

  const pathMatch = clean.match(/^[a-zA-Z]:\\.*public\\(.*)$/);
  if (pathMatch) {
    clean = '/' + pathMatch[1].replace(/\\/g, '/');
  } else {
    const forwardSlashMatch = clean.match(/^[a-zA-Z]:\/.*public\/(.*)$/);
    if (forwardSlashMatch) {
      clean = '/' + forwardSlashMatch[1];
    }
  }

  if (
    clean &&
    !clean.startsWith('/') &&
    !clean.startsWith('http://') &&
    !clean.startsWith('https://') &&
    !clean.startsWith('data:')
  ) {
    clean = '/' + clean;
  }

  return clean;
}
