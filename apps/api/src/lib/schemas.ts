import { z } from 'zod';

const money = z.number().finite().min(0).max(1_000_000_000);
const rate = z.number().finite().min(0.1).max(30);
const creditBand = z.enum(['750+', '700-749', 'below-700']);
const purpose = z.enum(['balance_transfer', 'new_purchase']);
const age = z.number().int().min(18).max(90);
const cost = money.nullable();

export const healthInput = z.object({
  balance: money.positive(),
  currentRate: rate,
  monthsLeft: z.number().int().min(1).max(480),
  targetRate: rate,
  propertyValue: money.positive(),
  netMonthlyIncome: money.positive(),
  otherEmis: money,
  age,
  creditBand,
  emisPaid: z.number().int().min(0).max(480),
  missedPayments12m: z.number().int().min(0).max(12),
  costs: z.object({ processingFee: cost, legal: cost, valuation: cost, stampDuty: cost, foreclosure: cost }).strict(),
  currentEmi: money.optional(),
  repricingRate: rate.optional(),
  repricingFee: money.optional(),
  prepayLumpSum: money.optional(),
  prepayMonthlyExtra: money.optional(),
  discountRate: rate.optional(),
}).strict();

export const offerRequest = z.object({
  purpose,
  amount: money.positive(),
  tenureMonths: z.number().int().min(12).max(360),
  propertyValue: money.positive(),
  netMonthlyIncome: money.positive(),
  otherEmis: money,
  age,
  creditBand,
}).strict();

export const lenderProduct = z.object({
  id: z.string().min(1).max(80),
  lenderId: z.string().min(1).max(60),
  lenderName: z.string().min(1).max(100),
  purpose,
  rates: z.object({ '750+': rate.optional(), '700-749': rate.optional(), 'below-700': rate.optional() }).strict(),
  processingFeePct: z.number().min(0).max(5),
  processingFeeCap: money,
  legalAndValuation: money,
  minLoan: money,
  maxLoan: money,
  maxTenureMonths: z.number().int().min(12).max(480),
  maxIncomeShare: z.number().min(0.1).max(0.9),
  maxAgeAtEnd: z.number().int().min(40).max(90),
  minMonthlyIncome: money,
  penalCharges: z.string().min(1).max(300),
  sourceLabel: z.string().min(1).max(200),
  capturedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
}).strict();

const share = z.number().min(0).max(1);
export const rules = z.object({
  version: z.string().min(1).max(40),
  gstPct: z.number().min(0).max(40),
  maxBreakEvenMonths: z.number().int().min(1).max(360),
  marginalBreakEvenMonths: z.number().int().min(1).max(360),
  marginalNetSaving: money,
  repriceShareOfSwitch: share,
  repriceMinSaving: money,
  minEmisPaid: z.number().int().min(0).max(120),
  foirPass: share,
  foirBorderline: share,
  agePass: z.number().int().min(30).max(90),
  ageBorderline: z.number().int().min(30).max(100),
  ltvSlabs: z.array(z.object({ upTo: money.nullable(), cap: share })).min(1).max(10),
}).strict();
