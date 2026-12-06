import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Terms' };

export default function TermsPage() {
  return (
    <article className="card prose">
      <p className="draft">Draft, needs legal review.</p>
      <h1>Terms</h1>
      <p>This service provides estimates and indicative offers to help you compare options. It is not financial advice and it is not a lender.</p>
      <p>Figures depend on what you enter and on rate information that may be out of date. A lender decides whether to lend and on what terms; confirm every figure with the lender in writing.</p>
      <p>Keep your account password private and give accurate information when you apply.</p>
    </article>
  );
}
