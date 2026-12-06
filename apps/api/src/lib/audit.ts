import { createHash } from 'node:crypto';
import { AuditEntry } from '../models.js';

const digest = (e: { seq: number; at: string; actor: string; action: string; target: string; prevHash: string }) =>
  createHash('sha256').update(JSON.stringify([e.seq, e.at, e.actor, e.action, e.target, e.prevHash])).digest('hex');

/** Append-only, hash-chained log. Retries if two writers pick the same sequence number. */
export async function audit(actor: string, action: string, target: string): Promise<void> {
  for (let attempt = 0; attempt < 10; attempt++) {
    const last = await AuditEntry.findOne().sort({ seq: -1 }).lean();
    const entry = { seq: (last?.seq ?? 0) + 1, at: new Date().toISOString(), actor, action, target, prevHash: last?.hash ?? '' };
    try {
      await AuditEntry.create({ ...entry, hash: digest(entry) });
      return;
    } catch (err) {
      if ((err as { code?: number }).code !== 11000) throw err;
    }
  }
  throw new Error('Could not write the audit log');
}

export async function verifyChain(): Promise<boolean> {
  let prev = '';
  let seq = 0;
  for await (const e of AuditEntry.find().sort({ seq: 1 }).lean().cursor()) {
    seq += 1;
    const fields = { seq: e.seq, at: e.at, actor: e.actor ?? '', action: e.action ?? '', target: e.target ?? '', prevHash: e.prevHash ?? '' };
    if (e.seq !== seq || fields.prevHash !== prev || digest(fields) !== e.hash) return false;
    prev = e.hash ?? '';
  }
  return true;
}
