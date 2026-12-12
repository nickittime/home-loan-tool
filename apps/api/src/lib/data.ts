import { DEFAULT_RULES, type LenderProduct, type Rules } from '@hl/engine';
import { createHash } from 'node:crypto';
import { Product, RuleVersion } from '../models.js';

export async function currentRules(): Promise<Rules> {
  const latest = await RuleVersion.findOne().sort({ createdAt: -1, _id: -1 }).lean();
  return (latest?.rules as Rules) ?? DEFAULT_RULES;
}

export async function currentProducts(): Promise<LenderProduct[]> {
  const docs = await Product.find().sort({ pid: 1 }).lean();
  return docs.map((d) => {
    const p = d.data as LenderProduct;
    return { ...p, lenderName: plainName(p.lenderName) };
  });
}

/** Lender names were seeded with a "(demo)" suffix; the product shows the plain name. */
export function plainName(name: string): string {
  return name.replace(/\s*\(demo\)\s*$/i, '');
}

export function rateVersionOf(products: LenderProduct[]): string {
  const latest = products.map((p) => p.capturedAt).sort().at(-1) ?? 'none';
  return `${latest}-${createHash('sha256').update(JSON.stringify(products)).digest('hex').slice(0, 6)}`;
}
