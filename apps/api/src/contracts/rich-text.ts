import { BadRequestException } from '@nestjs/common';
import sanitizeHtml from 'sanitize-html';

export type ContentFormat = 'plain' | 'html';

export function contentFormat(value: unknown): ContentFormat {
  if (value === undefined || value === 'plain') return 'plain';
  if (value === 'html') return 'html';
  throw new BadRequestException();
}

export function sanitizeRichHtml(value: string): string {
  return sanitizeHtml(value, {
    allowedTags: [
      'p',
      'br',
      'strong',
      'em',
      'u',
      's',
      'ul',
      'ol',
      'li',
      'a',
      'pre',
      'code',
      'blockquote',
      'h2',
      'h3',
      'img',
    ],
    allowedAttributes: {
      a: ['href', 'title', 'rel'],
      img: ['src', 'alt', 'title'],
      code: ['class'],
    },
    allowedClasses: { code: [/^language-[a-z0-9-]{1,32}$/] },
    allowedSchemes: ['https', 'http', 'mailto'],
    allowedSchemesByTag: { img: ['https'] },
    allowProtocolRelative: false,
    disallowedTagsMode: 'discard',
    transformTags: {
      a: (_tag, attrs) => ({ tagName: 'a', attribs: { ...attrs, rel: 'noopener noreferrer' } }),
    },
    exclusiveFilter: (frame) =>
      frame.tag === 'img' &&
      (!frame.attribs.alt?.trim() || !/^https:\/\//i.test(frame.attribs.src ?? '')),
  });
}

export function richText(value: unknown, format: ContentFormat): string {
  if (typeof value !== 'string' || value.length > 8000) throw new BadRequestException();
  const controls =
    /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u;
  if (controls.test(value)) throw new BadRequestException();
  const result = format === 'html' ? sanitizeRichHtml(value).trim() : value.trim();
  const text =
    format === 'html'
      ? sanitizeHtml(result, { allowedTags: [], allowedAttributes: {} })
          .replace(/&nbsp;/g, ' ')
          .trim()
      : result;
  if (!result || result.length > 8000 || (!text && !result.includes('<img ')))
    throw new BadRequestException();
  return result;
}

export function readRichText(value: string, format: ContentFormat): string {
  return format === 'html' ? sanitizeRichHtml(value) : value;
}
