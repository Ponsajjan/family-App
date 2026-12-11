'use client'

import { useState } from "react";
import PopupModal from "@/components/PopupModal";
import { Info } from "@/utils/Icons";

type Help = {
  title: string;
  /** Full form of the abbreviation or term, when there is one. */
  stands?: string;
  what: string;
  /** For calculated metrics: how the value is worked out. */
  how?: string;
  /** For input fields: what the user should type. */
  enter?: string;
  /** For calculated metrics: what a good or bad value looks like. */
  read?: string;
  example?: string;
  tip?: string;
};

export const FIELD_HELP = {
  initialInvestment: {
    title: 'Initial Investment',
    stands: 'One-time setup cost (also called CapEx: Capital Expenditure)',
    what: 'All the money you must spend once, before the business can start selling. It is not repeated every month.',
    enter: 'Total in rupees: machines and equipment, first stock, shop setup/interiors, licences and registration, security deposit, website, etc.',
    example: 'Machine Rs 2,50,000 + first stock Rs 1,00,000 + setup Rs 1,00,000 + licence Rs 50,000 = 500000',
    tip: 'Do not include monthly costs like rent or salary here, they go in Fixed Cost.',
  },
  fixedCost: {
    title: 'Fixed Cost per Month',
    stands: 'Fixed Cost (also called OpEx: Operating Expenses, or overheads)',
    what: 'Costs you pay every month whether you sell 0 units or 10,000 units.',
    enter: 'Monthly total in rupees: rent, salaries, internet, electricity base charge, software subscriptions, insurance, accountant fees.',
    example: 'Rent Rs 15,000 + 1 staff Rs 18,000 + internet & power Rs 4,000 + other Rs 3,000 = 40000',
    tip: 'Marketing spend is entered separately in the Optional section.',
  },
  variableCost: {
    title: 'Variable Cost per Unit',
    stands: 'VC: Variable Cost (also called COGS: Cost of Goods Sold, per unit)',
    what: 'The cost to make or buy ONE unit of what you sell. It goes up as you sell more.',
    enter: 'Rupees per single unit: raw material or purchase price, direct labour per piece, per-unit packaging.',
    example: 'Raw material Rs 100 + packaging Rs 20 = 120',
    tip: 'Delivery and platform commission can be added later in "Other per-sale costs".',
  },
  price: {
    title: 'Selling Price per Unit',
    stands: 'SP: Selling Price',
    what: 'The amount the customer pays you for one unit, after any regular discount you give.',
    enter: 'Rupees per unit, the price you actually expect to collect (exclude GST you pass on to the government).',
    example: '250',
  },
  sales: {
    title: 'Expected Sales per Month',
    what: 'How many units you realistically expect to sell in a normal month once the business is running.',
    enter: 'Number of units (not rupees) per month.',
    example: '20 units a day × 30 days = 600',
    tip: 'Be honest: this single number drives almost every result. If it is a guess, leave the "backed by proof" box unticked.',
  },
  horizon: {
    title: 'Time Horizon for Analysis',
    what: 'The period over which the tool judges the business, used for NPV and IRR.',
    enter: 'Pick 12, 24 or 36 months. 36 months (3 years) is the usual choice for a small business.',
    tip: 'A shorter horizon is stricter: the business must earn its investment back faster to look good.',
  },
  hasSalesProof: {
    title: 'Sales Estimate Backed by Proof',
    what: 'Tells the tool whether your Expected Sales figure is based on real evidence or is an estimate.',
    enter: 'Tick it only if you have pre-orders, past sales records, a signed buyer, or similar proof. Otherwise leave it unticked.',
    tip: 'When unticked, the tool asks for market size and competitor price to check your guess.',
  },
  discountRate: {
    title: 'Discount Rate (for NPV)',
    stands: 'NPV: Net Present Value',
    what: 'Money received in future is worth less than money today. The discount rate is the yearly return you could earn elsewhere (FD, mutual fund, or your expected minimum return). NPV uses it to convert future profits into today\'s rupees.',
    enter: 'A yearly percentage. Leave blank to use 12%.',
    example: '12 (means 12% per year)',
    tip: 'NPV above 0 means the business beats that alternative return.',
  },
  loanRate: {
    title: 'Loan Interest Rate',
    stands: 'Compared against IRR: Internal Rate of Return',
    what: 'The yearly interest rate on the loan (or the cost of your money). The tool checks whether the business earns more than this.',
    enter: 'A yearly percentage from your bank offer. Leave blank to use 12%.',
    example: '11.5',
    tip: 'If IRR is lower than this rate, the business earns less than the loan costs.',
  },
  marketingSpend: {
    title: 'Marketing Spend per Month',
    what: 'Money spent every month to get customers: ads (Instagram, Google, Facebook), flyers, influencers, offers.',
    enter: 'Rupees per month. Leave blank if none (default 0).',
    example: '10000',
    tip: 'Needed to calculate CAC and LTV:CAC.',
  },
  newCustomers: {
    title: 'New Customers per Month from Marketing',
    what: 'How many brand-new customers your marketing spend brings in each month.',
    enter: 'Number of customers per month. Leave blank to assume it equals Expected Sales.',
    example: '200',
    tip: 'CAC (Customer Acquisition Cost) = Marketing Spend ÷ New Customers.',
  },
  repeatPurchases: {
    title: 'Average Repeat Purchases per Customer',
    stands: 'Used for LTV: Lifetime Value',
    what: 'How many times one customer buys from you over their whole relationship with you.',
    enter: 'A number, 1 or more. Leave blank to use 1 (buys only once).',
    example: '4 (buys 4 times in total)',
    tip: 'LTV = Contribution Margin × Repeat Purchases.',
  },
  taxRate: {
    title: 'Tax Rate',
    what: 'Income tax on profit. Applied only when there is a profit, and used for payback, NPV, IRR and ROI.',
    enter: 'A percentage. Leave blank to use 0%.',
    example: '25 (for a company), or your income-tax slab',
    tip: 'This is tax on profit, not GST on sales.',
  },
  growthRate: {
    title: 'Expected Sales Growth',
    what: 'How much you expect monthly sales to grow each year as the business becomes known.',
    enter: 'A yearly percentage. Leave blank to use 0% (no growth, the safest assumption).',
    example: '10 (sales grow 10% per year)',
  },
  loanAmount: {
    title: 'Loan Amount',
    what: 'The money you plan to borrow from a bank or lender.',
    enter: 'Total loan in rupees.',
    example: '300000',
    tip: 'Used to calculate EMI (Equated Monthly Instalment) and cash left after paying it.',
  },
  loanTenure: {
    title: 'Loan Tenure',
    what: 'How long you have to repay the loan.',
    enter: 'Number of months.',
    example: '36 (3 years)',
  },
  peakSales: {
    title: 'Peak-Month Sales',
    what: 'Units sold in a busy month (festival season, wedding season, summer, etc.).',
    enter: 'Units per month during the peak season.',
    example: '900',
  },
  offSales: {
    title: 'Off-Season Sales',
    what: 'Units sold in a slow month.',
    enter: 'Units per month during the off season.',
    example: '400',
  },
  peakMonths: {
    title: 'Peak Months per Year',
    what: 'How many months of the year are busy.',
    enter: 'A number from 0 to 12.',
    example: '3',
    tip: 'The tool works out a year-round average you can use as Expected Sales.',
  },
  marketSize: {
    title: 'Market Size',
    what: 'Total units of this product bought per month by all customers in your area or target segment, from all sellers.',
    enter: 'Units per month (an estimate from competitors, surveys or industry data).',
    example: '10000',
    tip: 'Shows what share of the market you must win. Above 10–20% is hard for a new business.',
  },
  competitorPrice: {
    title: 'Competitor Price',
    what: 'The price a similar product sells for from a main competitor.',
    enter: 'Rupees per unit.',
    example: '230',
  },
  rent: { title: 'Rent', what: 'Monthly rent for shop, office, godown or kitchen.', enter: 'Rupees per month.', example: '15000' },
  salary: { title: 'Salaries', what: 'Total monthly salary for all staff, including your own if you will draw one.', enter: 'Rupees per month.', example: '18000' },
  utilities: { title: 'Internet / Power', what: 'Fixed monthly bills: internet, phone, electricity base charge, water.', enter: 'Rupees per month.', example: '4000' },
  otherFixed: { title: 'Other Fixed Costs', what: 'Any other monthly cost that does not change with sales: software, insurance, accountant, maintenance.', enter: 'Rupees per month.', example: '3000' },
  extraVariableCost: {
    title: 'Delivery + Packaging per Unit',
    what: 'Extra costs you pay on every sale that are not in the product cost: courier/delivery charge, box, bag, labels.',
    enter: 'Rupees per unit sold.',
    example: 'Delivery Rs 40 + box Rs 10 = 50',
  },
  commissionPct: {
    title: 'Platform Commission',
    what: 'Percentage of the selling price taken by a marketplace or payment platform (Amazon, Flipkart, Swiggy, Zomato, payment gateway).',
    enter: 'Percentage of selling price.',
    example: '18 (platform keeps 18% of each sale)',
  },
  scenarioName: {
    title: 'Scenario Name',
    what: 'A label for the current set of inputs so you can compare it with others later.',
    enter: 'Any short name.',
    example: 'Low sales, Base case, High price',
  },

  // ---------- Calculated metrics (Full calculation breakdown) ----------
  mEffectiveVariable: {
    title: 'Effective Variable Cost per Unit',
    stands: 'VC: Variable Cost, including every per-sale cost',
    what: 'The real cost of selling one unit: the product cost plus delivery, packaging and any platform commission.',
    how: 'Variable cost + Delivery & packaging per unit + (Commission % × Selling price)',
    read: 'Lower is better. If it is close to your selling price, you make almost nothing on each sale.',
  },
  mMonthlyCosts: {
    title: 'Monthly Costs (Fixed + Marketing)',
    what: 'Everything you must pay each month before selling a single unit.',
    how: 'Fixed cost per month + Marketing spend per month',
    read: 'This is the hurdle your sales must cross every month. Lower monthly costs mean you break even sooner.',
  },
  mContributionMargin: {
    title: 'Contribution Margin',
    stands: 'CM: Contribution Margin',
    what: 'What each unit sold leaves you after paying for that unit. This money "contributes" towards rent, salary and then profit.',
    how: 'CM = Selling price − Effective variable cost. Margin % = CM ÷ Selling price × 100',
    read: 'Below 30% is thin and risky; 30–50% is healthy; above 50% is strong. If CM is 0 or negative, more sales only increase losses.',
  },
  mBreakEvenUnits: {
    title: 'Break-Even Units per Month',
    stands: 'BEP: Break-Even Point',
    what: 'The number of units you must sell each month to cover all costs. At this point profit is exactly zero.',
    how: 'Monthly costs ÷ Contribution margin per unit (rounded up)',
    read: 'Compare it with Expected Sales. If break-even is well below expected sales, you have a safety cushion. If it is close or above, the plan is risky.',
  },
  mBreakEvenRevenue: {
    title: 'Break-Even Revenue per Month',
    what: 'The sales value in rupees you must reach each month to stop losing money.',
    how: 'Break-even units × Selling price',
    read: 'A useful monthly target: anything above this figure is profit (before tax).',
  },
  mMonthlyRevenue: {
    title: 'Monthly Revenue',
    stands: 'Also called Turnover or Top line',
    what: 'Total money coming in from sales in a month, before paying any costs.',
    how: 'Expected sales × Selling price',
    read: 'Revenue is not profit. A business can have high revenue and still lose money.',
  },
  mProfitBeforeTax: {
    title: 'Monthly Profit (Before Tax)',
    stands: 'PBT: Profit Before Tax',
    what: 'Money left each month after paying for the units sold and all monthly costs.',
    how: '(Expected sales × Contribution margin) − Monthly costs',
    read: 'Must be positive. If negative, the business loses money every month and the verdict is NO-GO.',
  },
  mProfitAfterTax: {
    title: 'Monthly Profit (After Tax)',
    stands: 'PAT: Profit After Tax',
    what: 'What you actually keep each month after income tax. This is the figure used for payback, NPV, IRR and ROI.',
    how: 'Profit before tax × (1 − Tax rate %), only when profit is positive (no tax on a loss)',
    read: 'This is your real monthly earning from the business.',
  },
  mPayback: {
    title: 'Payback Period',
    what: 'How many months it takes for profits to repay your initial investment.',
    how: 'Months until total after-tax profit ≥ Initial investment. With no sales growth this equals Initial investment ÷ Monthly profit.',
    read: 'Under 12 months is excellent; 12–24 months is good; above 24 months is slow and the verdict becomes CAUTION. "Never" means profit is zero or negative.',
  },
  mRoi: {
    title: 'ROI (12 / 24 / 36 Months)',
    stands: 'ROI: Return on Investment',
    what: 'How much you gain over a period compared with what you invested, as a percentage.',
    how: '(Total after-tax profit over the period − Initial investment) ÷ Initial investment × 100',
    read: 'Negative means you have not yet earned back your investment by then. 0% means exactly broke even. 100% means you doubled your money.',
  },
  mNpv: {
    title: 'NPV',
    stands: 'NPV: Net Present Value',
    what: 'The value of all future profits in today\'s rupees, minus what you invest today. It accounts for the fact that Rs 100 next year is worth less than Rs 100 now.',
    how: '−Initial investment + Σ (Monthly profit ÷ (1 + r)^month), where r is the monthly equivalent of the yearly discount rate, over the time horizon.',
    read: 'Above 0: the business earns more than your discount rate, so it is worth doing. Below 0: you would be better off putting the money elsewhere (NO-GO).',
  },
  mIrr: {
    title: 'IRR',
    stands: 'IRR: Internal Rate of Return',
    what: 'The yearly return the business itself produces on your investment. It is the discount rate at which NPV becomes exactly zero.',
    how: 'Solved by trial: find the monthly rate where NPV = 0. Annual IRR = (1 + monthly IRR)^12 − 1.',
    read: 'Compare with your Loan interest rate. IRR above the loan rate means the business earns more than the money costs. Below it gives CAUTION. "Not reached" means the investment is never recovered in the horizon.',
  },
  mCac: {
    title: 'CAC',
    stands: 'CAC: Customer Acquisition Cost',
    what: 'How much marketing money you spend to win one new customer.',
    how: 'Marketing spend per month ÷ New customers per month',
    read: 'Lower is better. Shown as "Not available" until you enter a marketing spend.',
  },
  mLtv: {
    title: 'LTV',
    stands: 'LTV: Customer Lifetime Value',
    what: 'The total contribution one customer brings you over all their purchases.',
    how: 'Contribution margin × Average repeat purchases per customer',
    read: 'Higher is better. Raise it with repeat buyers, subscriptions, or higher-margin products.',
  },
  mLtvCac: {
    title: 'LTV : CAC Ratio',
    stands: 'Lifetime Value to Customer Acquisition Cost',
    what: 'How many rupees a customer earns you for every rupee spent to get them.',
    how: 'LTV ÷ CAC',
    read: 'Below 3 = Weak (marketing is too expensive for what customers bring). 3–5 = Good. Above 5 = Excellent (you may even be under-spending on marketing).',
  },
} satisfies Record<string, Help>;

export type HelpKey = keyof typeof FIELD_HELP;

/** Small (i) button placed next to a field title; opens a popup with the detailed explanation. */
export function InfoButton({ helpKey, live, formula }: {
  helpKey: HelpKey;
  /** Calculation with the user's current numbers. */
  live?: string;
  /** Short symbolic formula, shown as its own block. */
  formula?: string;
}) {
  const [open, setOpen] = useState(false);
  const help: Help = FIELD_HELP[helpKey];

  return (
    <>
      <button
        type="button"
        onClick={e => { e.preventDefault(); e.stopPropagation(); setOpen(true); }}
        aria-label={`What is ${help.title}?`}
        className="inline-flex align-middle ml-1 rounded-full opacity-60 hover:opacity-100 focus-visible:opacity-100 [&_svg]:w-4 [&_svg]:h-4 [&_path]:fill-current"
      >
        <Info />
      </button>
      {open && (
        <PopupModal title={help.title} onClose={() => setOpen(false)}>
          <div className="overflow-y-auto text-sm space-y-3 pb-2 font-normal">
            {help.stands && (
              <div>
                <h3 className="text-xs font-semibold uppercase opacity-60">Stands for</h3>
                <p>{help.stands}</p>
              </div>
            )}
            <div>
              <h3 className="text-xs font-semibold uppercase opacity-60">What it means</h3>
              <p>{help.what}</p>
            </div>
            {help.how && (
              <div>
                <h3 className="text-xs font-semibold uppercase opacity-60">How it is calculated</h3>
                <p>{help.how}</p>
              </div>
            )}
            {formula && (
              <div>
                <h3 className="text-xs font-semibold uppercase opacity-60">Formula</h3>
                <p className="bg-field_color border border-border_color rounded-md px-2 py-1 font-mono text-[0.8125rem]">{formula}</p>
              </div>
            )}
            {live && (
              <div>
                <h3 className="text-xs font-semibold uppercase opacity-60">With your numbers</h3>
                <p className="bg-field_color border border-border_color rounded-md px-2 py-1 tabular-nums">{live}</p>
              </div>
            )}
            {help.enter && (
              <div>
                <h3 className="text-xs font-semibold uppercase opacity-60">What to enter</h3>
                <p>{help.enter}</p>
              </div>
            )}
            {help.read && (
              <div>
                <h3 className="text-xs font-semibold uppercase opacity-60">How to read it</h3>
                <p>{help.read}</p>
              </div>
            )}
            {help.example && (
              <div>
                <h3 className="text-xs font-semibold uppercase opacity-60">Example</h3>
                <p className="bg-field_color border border-border_color rounded-md px-2 py-1">{help.example}</p>
              </div>
            )}
            {help.tip && <p className="text-xs opacity-75">💡 {help.tip}</p>}
          </div>
        </PopupModal>
      )}
    </>
  );
}
