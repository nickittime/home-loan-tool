import type { HealthResult } from '@hl/engine';
import { api } from './api';
import type { EventName, SurveyAnswers } from './types';

/** Anonymous usage events: fire and forget, failures are ignored. No loan inputs are ever included. */
export function track(name: EventName, result?: HealthResult, survey?: SurveyAnswers): void {
  const body: Record<string, unknown> = { name };
  if (result) {
    body.resultState = result.state;
    if (result.savingsBand) body.savingsBand = result.savingsBand;
    if (result.breakEvenBand) body.breakEvenBand = result.breakEvenBand;
  }
  if (survey && Object.keys(survey).length) body.survey = survey;
  api.event(body).catch(() => {});
}
