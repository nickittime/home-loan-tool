import type { SurveyAnswers, SurveyQuestion } from '@/lib/types';

export const SURVEY_TEXT: Record<SurveyQuestion, string> = {
  knowsSpread: 'Did you already know your spread over the benchmark?',
  knowsMonthsLeft: 'Did you know your months left without looking it up?',
  askedReprice: 'Have you asked your lender to reprice in the last 12 months?',
};

const CHOICES: { label: string; value: boolean | undefined }[] = [
  { label: 'Yes', value: true },
  { label: 'No', value: false },
  { label: 'Skip', value: undefined },
];

export function SurveyQuestions({ value, onChange }: { value: SurveyAnswers; onChange: (v: SurveyAnswers) => void }) {
  return (
    <fieldset className="card survey">
      <legend>Three quick questions (optional)</legend>
      <p className="hint">
        Anonymous and not linked to you. Your answers do not change the estimate and are not saved with it or shared in your link.
      </p>
      {(Object.keys(SURVEY_TEXT) as SurveyQuestion[]).map((q) => (
        <fieldset key={q} className="question">
          <legend>{SURVEY_TEXT[q]}</legend>
          <div className="row">
            {CHOICES.map((c) => (
              <label key={c.label} className="checkbox">
                <input type="radio" name={`survey-${q}`} checked={value[q] === c.value}
                  onChange={() => {
                    const next = { ...value };
                    if (c.value === undefined) delete next[q];
                    else next[q] = c.value;
                    onChange(next);
                  }} />
                <span>{c.label}</span>
              </label>
            ))}
          </div>
        </fieldset>
      ))}
    </fieldset>
  );
}
