export const applicationView = (a: any) => ({
  id: String(a._id), productId: a.productId, lenderId: a.lenderId, lenderName: String(a.lenderName ?? '').replace(/\s*\(demo\)\s*$/i, ''), purpose: a.purpose,
  status: a.status, amount: a.amount, tenureMonths: a.tenureMonths, estimate: a.estimate,
  createdAt: a.createdAt, updatedAt: a.updatedAt, consentVersion: a.consentVersion,
  ...(a.preApproval && a.status === 'pre_approved' ? { preApproval: a.preApproval } : {}),
});

export const partnerView = (a: any) => ({
  ...applicationView(a), applicantName: a.applicantName, phone: a.phone, city: a.city, request: a.request,
});

export const checkView = (c: any) => ({
  id: String(c._id), label: c.label, createdAt: c.createdAt, input: c.input, result: c.result, rateVersion: c.rateVersion,
});
