import Link from 'next/link';
import { WaitlistForm } from '@/components/home/WaitlistForm';
import { CheckLoanIcon, NewHomeIcon, TransferIcon } from '@/components/icons';
import { Story } from '@/components/spatial/Story';
import { TiltCard } from '@/components/spatial/TiltCard';

const GOALS = [
  { href: '/check', title: 'Check my current home loan', text: 'See whether to stay, reprice, prepay or switch.', Icon: CheckLoanIcon },
  { href: '/offers?purpose=balance_transfer', title: 'Transfer my loan', text: 'Compare indicative balance transfer offers.', Icon: TransferIcon },
  { href: '/offers?purpose=new_purchase', title: 'Find a loan for a new home', text: 'Estimate what you could afford and compare.', Icon: NewHomeIcon },
];

const FACTS = [
  ['No sign-up', 'to check a loan or compare'],
  ['4 paths', 'stay, reprice, prepay, switch'],
  ['By APR', 'how indicative offers are ordered'],
];

const STEPS = [
  ['Enter', 'Your balance, rate and months left. Anything you do not know is listed, not treated as zero.'],
  ['Compare', 'Switching costs, break-even and the option of simply staying, worked out on your own device.'],
  ['Decide', 'Write to your lender, or apply to another one. You consent before anything is shared.'],
];

const FAQ = [
  ['Does this cost anything?', 'The health check and the comparison on this site are free to use.'],
  ['Is an estimate a loan offer?', 'No. Everything calculated here is an estimate or an indicative offer. Only a lender can decide whether to lend and on what terms.'],
  ['Where do my numbers go?', 'The check and the matching run in your browser. Loan details are sent to our server only if you save a check or apply to a lender.'],
  ['Do I need an account?', 'Only to save a check or to apply.'],
];

export default function HomePage() {
  return (
    <>
      <Story />

      <ul className="facts">
        {FACTS.map(([big, small]) => (
          <li key={big}><strong>{big}</strong><span>{small}</span></li>
        ))}
      </ul>

      <section className="band reveal">
        <p className="kicker">Start here</p>
        <h2>What would you like to do?</h2>
        <ul className="tiles">
          {GOALS.map(({ href, title, text, Icon }, i) => (
            <li key={href}>
              <TiltCard>
                <Link href={href} className="tile">
                  <span className="tile-no" aria-hidden="true">0{i + 1}</span>
                  <Icon />
                  <span className="tile-title">{title}</span>
                  <span className="tile-text">{text}</span>
                </Link>
              </TiltCard>
            </li>
          ))}
        </ul>
      </section>

      <section className="band reveal">
        <p className="kicker">How it works</p>
        <h2>Enter. Compare. Decide.</h2>
        <ol className="steps">
          {STEPS.map(([title, text], i) => (
            <li key={title} className="card" style={{ ['--depth' as string]: i }}>
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="card reveal">
        <h2>Why us</h2>
        <ul>
          <li><strong>Private by design.</strong> Your numbers are worked out on your own device.</li>
          <li><strong>The whole picture.</strong> Switching costs, break-even and the option of simply staying.</li>
          <li><strong>Plain ranking.</strong> Indicative offers are ordered by APR, the annual cost including fees.</li>
          <li><strong>Honest gaps.</strong> A cost you do not know is listed, not treated as zero.</li>
        </ul>
      </section>

      <section className="card reveal">
        <h2>Questions</h2>
        {FAQ.map(([q, a]) => (
          <details key={q}>
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
      </section>

      <section className="card reveal">
        <h2>Join the waitlist</h2>
        <p>Hear from us when more is available.</p>
        <WaitlistForm />
      </section>
    </>
  );
}
