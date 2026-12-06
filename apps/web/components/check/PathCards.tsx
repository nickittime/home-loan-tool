import type { HealthInput, HealthResult, SavingScenario } from '@hl/engine';
import { duration, percent, rupees } from '@/lib/format';
import { breakEvenText } from '@/lib/text';
import { Stats } from '../ui';

const saving = (n: number) => (n >= 0 ? rupees(n) : `Costs ${rupees(-n)} more`);

function ScenarioStats({ s, incomplete }: { s: SavingScenario; incomplete?: boolean }) {
  return (
    <>
      <Stats items={[
        ['Rate', percent(s.rate)],
        ['Monthly repayment', rupees(s.newEmi)],
        ['Monthly saving', saving(s.monthlySaving)],
        [incomplete ? 'Known one-time costs' : 'One-time cost', rupees(s.cost)],
        [incomplete ? 'Net saving before unknown costs' : 'Net saving over the loan', saving(s.netSaving)],
        ['Net saving in today’s money', saving(s.discountedSaving)],
        ['Break-even', incomplete ? 'Not known yet' : breakEvenText(s.breakEvenMonth)],
      ]} />
      {s.shorterTenure && (
        <p className="hint">
          Or keep paying {rupees(s.oldEmi)} a month: finish {duration(s.shorterTenure.monthsSaved)} sooner, with a net
          saving of {saving(s.shorterTenure.netSaving)}.
        </p>
      )}
    </>
  );
}

export function PathCards({ input, result }: { input: HealthInput; result: HealthResult }) {
  const { switching, repricing, prepay, state } = result;
  const highlight = state === 'ask_lender_first' ? 'reprice' : state === 'stay' ? ((repricing?.netSaving ?? 0) > 0 ? 'reprice' : 'stay')
    : state === 'switch_worth_exploring' ? 'switch' : null;
  const cls = (id: string) => (highlight === id ? 'card path highlight' : 'card path');

  return (
    <div className="paths">
      <section className={cls('stay')} aria-labelledby="path-stay">
        <h3 id="path-stay">Stay</h3>
        <Stats items={[
          ['Rate', percent(input.currentRate)],
          ['Calculated monthly repayment', rupees(result.currentEmi)],
          ['Time left', duration(input.monthsLeft)],
          ['Interest still to pay', rupees(result.totalInterestIfStay)],
        ]} />
      </section>

      <section className={cls('reprice')} aria-labelledby="path-reprice">
        <h3 id="path-reprice">Ask your lender to reprice</h3>
        {repricing ? (
          <>
            <ScenarioStats s={repricing} />
            {input.repricingFee === undefined && <p className="hint">No repricing fee was entered, so none is counted.</p>}
          </>
        ) : (
          <p>Add the rate your lender offers (under optional details) to see numbers. The letter below helps you ask.</p>
        )}
      </section>

      <section className={cls('prepay')} aria-labelledby="path-prepay">
        <h3 id="path-prepay">Prepay</h3>
        {prepay ? (
          <Stats items={[
            ['One-time payment', rupees(input.prepayLumpSum ?? 0)],
            ['Extra each month', rupees(input.prepayMonthlyExtra ?? 0)],
            ['Interest saved', rupees(prepay.interestSaved)],
            ['Time saved', duration(prepay.monthsSaved)],
            ['New time left', duration(prepay.newMonths)],
          ]} />
        ) : (
          <p>Add a one-time or monthly extra payment (under optional details) to see what it saves.</p>
        )}
      </section>

      <section className={cls('switch')} aria-labelledby="path-switch">
        <h3 id="path-switch">Switch lender</h3>
        {switching && <ScenarioStats s={switching} incomplete={result.excludedCosts.length > 0} />}
      </section>
    </div>
  );
}
