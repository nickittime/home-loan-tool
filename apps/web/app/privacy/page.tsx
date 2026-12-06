import type { Metadata } from 'next';
import { LeaveWaitlist } from '@/components/LeaveWaitlist';

export const metadata: Metadata = { title: 'Privacy' };

export default function PrivacyPage() {
  return (
    <article className="card prose">
      <p className="draft">Draft, needs legal review.</p>
      <h1>Privacy</h1>
      <h2>What stays on your device</h2>
      <p>The loan health check and offer matching run in your browser. Share links keep your numbers after the # sign, which is not sent to our server.</p>
      <h2>What we receive</h2>
      <ul>
        <li>Your account details, if you register.</li>
        <li>Loan details, only when you save a check or apply to a lender.</li>
        <li>When you apply: your name, mobile number, city, loan amount and tenure, property value, monthly income, other EMIs, age, credit score band and the estimate. They go to the lender you chose, with your consent.</li>
        <li>Anonymous usage events and optional survey answers, which are not linked to you.</li>
        <li>Your email, if you join the waitlist.</li>
      </ul>
      <h2>Your choices</h2>
      <p>You can withdraw consent for an application or delete your account from your account page.</p>
      <h2>Leave the waitlist</h2>
      <LeaveWaitlist />
    </article>
  );
}
