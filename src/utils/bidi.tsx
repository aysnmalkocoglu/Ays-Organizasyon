import { Fragment, type ReactNode } from 'react';

/**
 * Pure visual BiDi isolation for known LTR tokens inside localized UI strings
 * (brand domain, international phone numbers, URLs, resolutions, file extensions,
 * technical format codes, and locale route paths).
 *
 * IMPORTANT: Never injects Unicode directional control characters into text values,
 * URLs, filenames, clipboard payloads, or user data — isolation exists strictly at
 * React DOM render time via <bdi dir="ltr">.
 */
const KNOWN_LTR_TOKEN_REGEX =
  /(https?:\/\/[^\s)»"']+|\+\d[\d\s-]{7,}\d|\b\d{3,4}\s*[×x]\s*\d{3,4}(?:\s*PNG)?\b|Aysiva\.com|Edremit\s*\/\s*Balıkesir|\/(?:tr|en|de|es|it|ar|ru)(?:\/[^\s)»"']*)?|\b(?:PNG|JPG|JPEG|ICS|MP3|M4A|WAV|OGG|AAC|WebM)(?:\s*\/\s*(?:PNG|JPG|JPEG|ICS|MP3|M4A|WAV|OGG|AAC|WebM))+\b|\.(?:ics|png|jpg|jpeg|mp3|m4a|wav|ogg|aac|webm)\b|(?<![\w:])(?:[01]?\d|2[0-3]):[0-5]\d(?![\w:])|\b(?:PNG|JPG|JPEG|ICS|MP3|M4A|WAV|OGG|AAC|WebM|KVKK)\b)/g;

export function renderBidiText(text: string): ReactNode {
  if (!text) return text;
  const parts = text.split(KNOWN_LTR_TOKEN_REGEX);
  if (parts.length <= 1) return text;

  return parts.map((part, idx) => {
    if (!part) return null;
    if (idx % 2 === 1) {
      return (
        <bdi key={idx} dir="ltr">
          {part}
        </bdi>
      );
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
}
