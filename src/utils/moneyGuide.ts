/**
 * Plain-language guide for the Money Lab app: money basics and the popular methods
 * for budgeting, investing simply, getting out of debt and protecting yourself.
 * Indian examples are used where it helps; rules of thumb are labelled as such.
 */

export type GuideSection = 'basics' | 'budget' | 'invest' | 'debt' | 'protect';

export const GUIDE_SECTIONS: { id: GuideSection; label: string; intro: string }[] = [
  { id: 'basics', label: 'Money basics', intro: 'A few ideas that explain most of personal finance.' },
  { id: 'budget', label: 'Budgeting methods', intro: 'Different ways to give every rupee a job. Pick the one you will actually keep doing.' },
  { id: 'invest', label: 'Simple investing', intro: 'Boring, low-cost and regular beats clever. These methods are popular because they work for ordinary people.' },
  { id: 'debt', label: 'Getting out of debt', intro: 'Stop the debt growing, choose an order, and keep going until it’s gone.' },
  { id: 'protect', label: 'Protect yourself', intro: 'Insurance, safety nets and avoiding scams: the defence that keeps the rest working.' },
];

/** Tab (and tool) a method can be tried in. */
export type ToolLink = 'budget' | 'grow' | 'debt';

export type GuideItem = {
  id: string;
  name: string;
  section: GuideSection;
  by?: string;
  idea: string;
  how?: string[];
  /** A concrete example in rupees. */
  example?: string;
  tool?: ToolLink;
};

export const GUIDE: GuideItem[] = [
  // ───────────── Basics ─────────────
  {
    id: 'compounding', name: 'Compounding', section: 'basics', tool: 'grow',
    idea: 'Returns earn returns of their own. Growth is slow at first and very fast later, so time matters more than the amount.',
    example: '₹5,000 a month at 12% a year: about ₹11 L after 10 years, ₹46 L after 20, ₹1.5 Cr after 30.',
  },
  {
    id: 'inflation', name: 'Inflation', section: 'basics', tool: 'grow',
    idea: 'Prices rise every year, so money that sits still loses value. At 6% inflation, prices double in about 12 years.',
    example: 'A savings account paying 3% while prices rise 6% makes you about 3% poorer each year.',
  },
  {
    id: 'rule-72', name: 'Rule of 72', section: 'basics', tool: 'grow',
    idea: 'Divide 72 by the yearly rate to see roughly how many years it takes to double. Works for debts and inflation too.',
    example: 'At 8%, money doubles in about 9 years. A credit card at 36% doubles what you owe in about 2 years.',
  },
  {
    id: 'opportunity-cost', name: 'Opportunity cost', section: 'basics',
    idea: 'Every rupee spent is a rupee that can’t grow. Not a reason to never spend, but a way to choose what is worth it.',
    example: '₹2,000 a month on unused subscriptions, invested at 12% instead, is about ₹4.5 L in 10 years.',
  },
  {
    id: 'risk-return', name: 'Risk and return', section: 'basics',
    idea: 'Higher possible returns come with bigger ups and downs. Shares (equity) swing a lot but have grown most over long periods; deposits and bonds are steadier but grow less.',
    how: ['Money needed within 3 years: keep it safe (deposits, liquid funds).', 'Money for 7+ years away: can take more equity risk.'],
  },
  {
    id: 'liquidity', name: 'Liquidity', section: 'basics',
    idea: 'How quickly you can turn something into cash without losing value. A savings account is liquid; land and PPF are not.',
  },
  {
    id: 'diversification', name: 'Diversification', section: 'basics', tool: 'grow',
    idea: 'Don’t keep all your eggs in one basket. Spread money across many companies and a few kinds of assets so one failure can’t sink you.',
  },
  {
    id: 'credit-score', name: 'Credit score', section: 'basics', tool: 'debt',
    idea: 'A number from 300 to 900 (CIBIL and other bureaus) that lenders use to judge you. Above about 750 usually gets better loan rates.',
    how: ['Pay every EMI and card bill on time: the biggest factor.', 'Use less than about 30% of your card limit.', 'Don’t apply for many loans at once.', 'Check your report free once a year and dispute errors.'],
  },
  // ───────────── Budgeting ─────────────
  {
    id: '50-30-20', name: 'The 50/30/20 rule', section: 'budget', tool: 'budget', by: 'Elizabeth Warren and Amelia Warren Tyagi, 2005',
    idea: 'Split take-home pay: 50% for needs (including minimum EMIs), 30% for wants, 20% for savings and extra debt payments.',
    example: 'On ₹60,000: ₹30,000 needs, ₹18,000 wants, ₹12,000 saved.',
  },
  {
    id: '70-20-10', name: 'The 70/20/10 rule', section: 'budget', tool: 'budget',
    idea: '70% to live on, 20% saved and invested, 10% for paying off debt or giving.',
  },
  {
    id: 'pay-yourself-first', name: 'Pay yourself first', section: 'budget', tool: 'budget', by: 'George S. Clason, The Richest Man in Babylon, 1926',
    idea: '“A part of all you earn is yours to keep.” Save first, on payday, automatically, and spend what is left without guilt.',
    how: ['Set an auto-debit (SIP or RD) for the day after salary arrives.', 'Start with 10% if 20% feels impossible, and raise it with every pay rise.'],
  },
  {
    id: 'zero-based', name: 'Zero-based budget', section: 'budget', tool: 'budget',
    idea: 'Give every rupee of income a job until nothing is left unassigned: spending, saving or debt. Income minus plan equals zero.',
    how: ['List income.', 'List every expense, saving and debt payment.', 'Adjust until the difference is ₹0.'],
  },
  {
    id: 'envelopes', name: 'Envelope system', section: 'budget',
    idea: 'Put each month’s cash for a category into its own envelope. When the envelope is empty, spending in that category stops. Today this can be separate bank accounts or UPI wallets.',
  },
  {
    id: 'six-jars', name: 'Six jars', section: 'budget', by: 'T. Harv Eker',
    idea: 'Split income into six jars: 55% necessities, 10% long-term savings, 10% financial freedom (investing), 10% education, 10% play, 5% giving.',
  },
  {
    id: 'kakeibo', name: 'Kakeibo', section: 'budget', by: 'Hani Motoko, Japan, 1904',
    idea: 'A Japanese household account book. Each month write: How much do I have? How much do I want to save? How much am I spending? How can I improve?',
  },
  {
    id: 'sinking-funds', name: 'Sinking funds', section: 'budget',
    idea: 'Save a little each month for big costs you know are coming: insurance premiums, school fees, festivals, a new phone. They stop being emergencies.',
    example: 'A ₹24,000 yearly premium becomes ₹2,000 a month in its own account.',
  },
  {
    id: 'emergency-fund', name: 'Emergency fund', section: 'budget', tool: 'budget',
    idea: 'Keep 3 to 6 months of essential costs in a safe, easy-to-reach place. It is what stops a job loss or hospital bill from becoming debt.',
    how: ['Start with one month, then build up.', 'Keep it in a savings account, sweep FD or liquid fund, not in shares.', 'Self-employed or single income? Aim for 6–12 months.'],
  },
  // ───────────── Investing ─────────────
  {
    id: 'sip', name: 'SIP and rupee-cost averaging', section: 'invest', tool: 'grow',
    idea: 'Invest a fixed amount every month (a Systematic Investment Plan). You buy more units when prices are low and fewer when high, and never have to guess the right time.',
  },
  {
    id: 'step-up', name: 'Step-up SIP', section: 'invest', tool: 'grow',
    idea: 'Raise your monthly investment every year, say by 10%, in line with your salary. It makes a huge difference to the final amount.',
  },
  {
    id: 'index-funds', name: 'Index funds', section: 'invest', tool: 'grow', by: 'John C. Bogle, Vanguard, 1976',
    idea: 'Instead of picking winners, buy the whole market (for example the Nifty 50 or Sensex) at very low cost. Most actively managed funds fail to beat their index over long periods once fees are counted.',
    how: ['Look for low expense ratios (well under 0.5% for index funds).', 'Prefer direct plans over regular plans: no commission.'],
  },
  {
    id: 'asset-allocation', name: 'Asset allocation by age', section: 'invest', tool: 'grow',
    idea: 'A simple rule of thumb: keep about (100 − your age)% in equity and the rest in safer debt. Variants use 110 or 120 for people who can handle more ups and downs.',
    example: 'At 30: about 70% equity, 30% debt. At 55: about 45% equity.',
  },
  {
    id: 'three-fund', name: 'Three-fund portfolio', section: 'invest', by: 'Popularised by the Bogleheads community',
    idea: 'Own just three low-cost funds: a home-country stock index fund, an international stock fund and a bond (debt) fund. Simple, diversified, cheap.',
  },
  {
    id: 'rebalancing', name: 'Rebalancing', section: 'invest',
    idea: 'Once a year, move money back to your target mix. It makes you sell a little of what went up and buy what went down, automatically.',
  },
  {
    id: 'time-in-market', name: 'Time in the market, not timing', section: 'invest', tool: 'grow',
    idea: 'Nobody reliably predicts the market. Missing just a few of the best days can cut long-term returns sharply, and the best days often come right after the worst.',
  },
  {
    id: 'goal-buckets', name: 'Goal-based buckets', section: 'invest',
    idea: 'Give each goal its own pot, matched to its timeline: short-term goals in deposits, long-term goals in equity.',
    how: ['Under 3 years: FD, RD, liquid or short-term debt funds.', '3–7 years: a balanced mix.', '7+ years (retirement, child’s education): mostly equity index funds.'],
  },
  {
    id: 'tax-advantaged', name: 'PPF, EPF, NPS and ELSS', section: 'invest',
    idea: 'Government-backed or tax-advantaged long-term savings. PPF (15-year lock-in, government-set rate), EPF (from salary), NPS (retirement), ELSS (equity funds with a 3-year lock-in).',
    how: ['Section 80C deductions only apply under the old tax regime; check which regime suits you.', 'Rates and limits change: check the current numbers before investing.'],
  },
  {
    id: 'fire', name: 'FIRE and the 4% rule', section: 'invest', tool: 'grow', by: 'William Bengen, 1994; the Trinity study, 1998',
    idea: 'Financial Independence, Retire Early. US studies found a portfolio could usually support withdrawing 4% a year (adjusted for inflation) for 30 years, so the target is 25× yearly expenses. Many Indian planners suggest 30–33× because of higher inflation and longer retirements.',
  },
  // ───────────── Debt ─────────────
  {
    id: 'stop-digging', name: 'Stop digging first', section: 'debt', tool: 'budget',
    idea: 'Before any payoff plan, stop new debt: pause card spending, delete saved cards from shopping apps, and avoid buy-now-pay-later.',
    how: ['Build a small emergency fund (even ₹10,000) so surprises don’t go on the card.'],
  },
  {
    id: 'avalanche', name: 'Debt avalanche', section: 'debt', tool: 'debt',
    idea: 'Pay minimums on everything, then put every spare rupee on the debt with the highest interest rate. Mathematically the cheapest way out.',
  },
  {
    id: 'snowball', name: 'Debt snowball', section: 'debt', tool: 'debt', by: 'Popularised by Dave Ramsey',
    idea: 'Pay minimums on everything, then attack the smallest balance first. Each quick win frees its payment for the next debt, which keeps you motivated.',
  },
  {
    id: 'snowflaking', name: 'Snowflaking', section: 'debt',
    idea: 'Throw every small windfall at debt the day it arrives: cashback, a bonus, a gift, money saved by skipping a takeaway.',
  },
  {
    id: 'consolidation', name: 'Consolidation and balance transfer', section: 'debt',
    idea: 'Replace several expensive debts with one cheaper loan, or move a card balance to a lower-rate offer. Only helps if you stop using the old cards.',
    how: ['Compare the total cost including processing fees.', 'A gold loan or loan against FD can be far cheaper than a credit card.'],
  },
  {
    id: 'prepay', name: 'Prepay costly loans', section: 'debt', tool: 'debt',
    idea: 'Extra payments go straight to the principal and cut total interest sharply, especially early in a loan.',
    how: ['Under RBI rules, banks generally can’t charge individuals a penalty for prepaying floating-rate loans; check fixed-rate loans.', 'Ask the bank to reduce the tenure, not the EMI, to save the most interest.'],
  },
  {
    id: 'minimum-due', name: 'The minimum-due trap', section: 'debt', tool: 'debt',
    idea: 'Paying only a credit card’s minimum due (often 5% of the balance) keeps you in debt for years at around 36–45% a year.',
  },
  {
    id: 'foir', name: 'Keep EMIs under control', section: 'debt',
    idea: 'Lenders look at your EMIs as a share of income (FOIR). A common rule of thumb is to keep all EMIs under 30–40% of take-home pay.',
  },
  {
    id: '20-4-10', name: 'The 20/4/10 car rule', section: 'debt',
    idea: 'When buying a car: at least 20% down payment, a loan of no more than 4 years, and total vehicle costs (EMI, fuel, insurance) under 10% of income.',
  },
  {
    id: 'talk-to-lender', name: 'Talk to your lender early', section: 'debt',
    idea: 'If you can’t pay, call before you miss payments. Banks may restructure, extend tenure or offer a plan. A “settlement” ends the debt but marks your credit report for years, so treat it as a last resort.',
  },
  // ───────────── Protection ─────────────
  {
    id: 'term-insurance', name: 'Term life insurance', section: 'protect',
    idea: 'If anyone depends on your income, a pure term plan is the cheapest way to protect them. A common rule of thumb is cover of 10–15× your yearly income, plus any loans.',
  },
  {
    id: 'health-insurance', name: 'Health insurance', section: 'protect',
    idea: 'One hospital stay can wipe out years of saving. Have your own family floater policy, not only the one from your employer, which ends when the job does.',
  },
  {
    id: 'dont-mix', name: 'Don’t mix insurance and investment', section: 'protect',
    idea: 'Endowment and money-back policies usually give low returns and too little cover. Buying term insurance and investing the difference separately is often better.',
  },
  {
    id: 'scams', name: 'Spot a scam', section: 'protect',
    idea: 'Guaranteed high returns, pressure to act now, “tips” on WhatsApp or Telegram groups, and anyone asking for OTPs or remote access are red flags.',
    how: ['Check that an adviser or broker is registered with SEBI.', 'Never share OTPs or PINs; banks never ask for them.', 'If it sounds too good to be true, it is.'],
  },
  {
    id: 'nominee', name: 'Nominees and a will', section: 'protect',
    idea: 'Add nominees to every bank account, investment and policy, and keep a simple list of where everything is so your family can find it.',
  },
];
