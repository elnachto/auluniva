import { BadRequestException } from '@nestjs/common';
import type { PoolClient } from 'pg';
import { fields } from '../teaching/teaching.input.js';

export const ROSTER_LIMIT = 200;
export type RosterIssue = 'name' | 'email' | 'duplicate' | 'taken';
export interface RosterEntry {
  index: number;
  name: string;
  email: string;
  issue: RosterIssue | null;
}
const emailPattern = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?\.[a-z]{2,}$/i;
const unsafeName = /[\p{Cc}\u202a-\u202e\u2066-\u2069]/u;

export function validName(value: string) {
  const name = value.trim();
  return name.length >= 2 && name.length <= 160 && !unsafeName.test(name);
}
export function normalEmail(value: string) {
  const email = value.trim().toLowerCase();
  return email.length <= 254 && emailPattern.test(email) ? email : null;
}
export function parseRoster(value: unknown) {
  const v = fields(value, ['rows', 'dryRun']);
  if (
    typeof v.dryRun !== 'boolean' ||
    !Array.isArray(v.rows) ||
    v.rows.length < 1 ||
    v.rows.length > ROSTER_LIMIT
  )
    throw new BadRequestException();
  const rows = v.rows.map((row) => {
    const r = fields(row, ['name', 'email']);
    if (typeof r.name !== 'string' || typeof r.email !== 'string') throw new BadRequestException();
    if (r.name.length > 400 || r.email.length > 400) throw new BadRequestException();
    return { name: r.name, email: r.email };
  });
  return { rows, dryRun: v.dryRun };
}
export function checkRoster(rows: { name: string; email: string }[]): RosterEntry[] {
  const seen = new Set<string>();
  return rows.map((row, index) => {
    const email = normalEmail(row.email);
    const name = row.name.trim();
    let issue: RosterIssue | null = null;
    if (!validName(row.name)) issue = 'name';
    else if (!email) issue = 'email';
    else if (seen.has(email)) issue = 'duplicate';
    if (email) seen.add(email);
    return { index, name, email: email ?? row.email.trim(), issue };
  });
}
export async function markTaken(c: PoolClient, entries: RosterEntry[]) {
  const pending = entries.filter((e) => !e.issue).map((e) => e.email);
  if (!pending.length) return entries;
  const taken = new Set(
    (
      await c.query<{ email: string }>(
        'SELECT email FROM auluniva.users WHERE email=ANY($1::text[])',
        [pending],
      )
    ).rows.map((r) => r.email),
  );
  return entries.map((e) =>
    !e.issue && taken.has(e.email) ? { ...e, issue: 'taken' as const } : e,
  );
}
