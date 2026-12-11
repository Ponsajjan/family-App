> *GOAL:* User enters their business numbers, tool instantly calculates if the business is worth doing, and then suggests what extra data to collect to improve weak spots.
>
> *STEP 1 - INPUTS TO COLLECT*
>
> *Mandatory Inputs:*
> - Initial Investment / One-time Setup Cost (number, Rs)
> - Fixed Cost per Month - rent, salary, internet, etc. (number)
> - Variable Cost per Unit - cost to make/buy 1 unit (number)
> - Selling Price per Unit (number)
> - Expected Sales per Month (number)
> - Time Horizon for Analysis (dropdown: 12 / 24 / 36 months, default 36)
>
> *Optional Inputs (with default values if left blank):*
> - Discount Rate % per year for NPV (default 12%)
> - Loan Interest Rate % per year (default 12%, for IRR comparison)
> - Marketing Spend per Month (default 0)
> - Number of New Customers per Month from Marketing (default = Expected Sales)
> - Average Repeat Purchases per Customer (default 1)
> - Tax Rate % (default 0)
> - Expected Sales Growth % per year (default 0)
>
> Show a clear Mandatory vs Optional section. If optional is blank, use default and show a small note "Using default: X".
>
> *STEP 2 - CALCULATIONS TO SHOW*
>
> Calculate and display all of these with formulas shown on hover / small text:
> 1. Contribution Margin = Price - Variable Cost, and Margin %
> 2. Break-Even Units (monthly) = Fixed Cost / Contribution Margin
> 3. Break-Even Revenue = Break-Even Units x Price
> 4. Monthly Profit = (Sales x Contribution Margin) - Fixed Cost
> 5. Monthly Revenue = Sales x Price
> 6. Payback Period (months) = Initial Investment / Monthly Profit
> 7. ROI for 12, 24, 36 months = (Total Profit / Initial Investment) x 100
> 8. NPV for Time Horizon = -Initial + sum of discounted monthly profits using Discount Rate
> 9. IRR (annual) - solve for rate where NPV = 0, show monthly and annual
> 10. CAC = Marketing Spend / New Customers
> 11. LTV = Contribution Margin x Repeat Purchases
> 12. LTV:CAC Ratio = LTV / CAC, and verdict if <3 = Weak, 3-5 = Good, >5 = Excellent
> 13. Sensitivity Analysis Table:
> - Base case
> - Sales -20%, Sales -30%, Sales +30%
> - Variable Cost +30%
> - Price -20%
> - Worst Case (Sales -20% + Variable Cost +30%)
> - Show Monthly Profit for each
>
> *STEP 3 - RESULTS DASHBOARD*
>
> Show at top:
> - Big Verdict Card: GO / CAUTION / NO-GO with color green / yellow / red. Logic: GO if NPV > 0 AND Payback < 24 months AND LTV:CAC > 3 (if CAC available). CAUTION if NPV > 0 but Payback > 24 months or IRR < Loan Rate. NO-GO if NPV < 0 or Monthly Profit < 0.
> - Key Cards: Monthly Profit, Break-Even Units, Payback, NPV, IRR, ROI (36 months)
> - Chart 1: Line chart Monthly Profit vs Sales (0 to 2x Expected Sales), show break-even point
> - Chart 2: Bar chart for Sensitivity Analysis
> - Table: Full calculation breakdown with formulas
>
> *STEP 4 - WEAK SPOT DETECTION + ADDITIONAL INPUTS TO ASK*
>
> After results, automatically detect weak spots and show a section called "Improve Your Analysis - Give Me These To Get Sharper Results":
>
> - If Payback > 24 months: Ask for "Can you reduce Initial Investment? What is it for? Breakdown: Machines / Stock / Setup / Licence" and "Can you start smaller with lower investment?"
> - If NPV < 0: Ask for "Realistic sales proof: Pre-orders, festival demand, competitor sales" and "Can you increase Price or reduce Variable Cost?"
> - If IRR < Loan Interest Rate: Ask for "Loan amount, EMI, tenure" to calculate real cash flow after EMI
> - If Contribution Margin < 30%: Ask for "Supplier cost breakdown, bulk discount options, alternative suppliers"
> - If CAC is missing or LTV:CAC < 3: Ask for "Marketing Spend, Ad platform, Conversion Rate, Repeat Purchase Rate"
> - If Sensitivity Worst Case still profitable but low: Ask for "Seasonality: Sales in Peak vs Off Season months"
> - If Sales is just a guess: Ask for "Market size, Competitor price, How will you get first 100 customers?"
> - Always ask for: "Fixed cost breakdown" and "Any other monthly costs like delivery, packaging, platform commission?"
>
> For each weak spot, show a short input field where user can enter the new value and recalculate instantly.
>
> *STEP 5 - EXTRAS*
> - Export / Print Report button (summary PDF style)
> - Save multiple scenarios and compare side by side (e.g. Low / Base / High sales)
> - All numbers in Rs with Indian formatting (1,00,000)
> - No backend needed, everything in browser. Use clean cards, no clutter.
>
> Build it now and show me the working tool.
