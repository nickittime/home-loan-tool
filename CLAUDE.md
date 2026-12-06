# Project guide

- Stack is fixed: Next.js, Node.js + Express, MongoDB. Discuss major architecture changes with the team first.
- Read `README.md` and `docs/api.md` before changing behaviour; keep the contract and both sides in step.
- Run `npm test`, `npm run typecheck` and `npm run build` before committing.
- Never present a platform estimate as a lender's offer. Never add real bank names or rates to demo data.
- Loan inputs stay in the browser unless the borrower saves or applies.
- Work on feature branches with pull requests. Never commit `.env`.
