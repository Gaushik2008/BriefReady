# How to read a feasibility estimate

[Feasibility](src/Plan.jsx) compares the full reference with one simulation. Both share rates, capacity and feature ranges. The reference ignores inclusion overrides and uses available client limits. A simulated deadline changes planning pressure while the Evidence tab retains the original wording.

## Decide which work counts

[estimate](src/plan.js) reads the request and subsequent mentions, tracking feature history. Review inferred work such as deployment. Full scope includes current additions and inferred work by default. Minimum release selects essentials. Phase one drops phase-two work. Base work stays included. Switching presets clears inclusion overrides. Review exclusions and deferrals before overriding them.

The graph points from work to prerequisites. Payments require checkout, a provider and order processing. A checked prerequisite records a planning review. It cannot confirm a client statement. Missing linked features, unreviewed prerequisites and cycles block readiness. Links do not schedule work automatically.

## Reproduce the arithmetic

Calculate each endpoint independently. Round each percentage allowance upward to whole hours.

- Sum development hours separately from deployment. Testing defaults to 20% of development. Integration defaults to 15% of development work with prerequisites.
- Add deployment, testing, integration and optional maintenance hours to development. Apply 15% contingency to that subtotal by default.
- Multiply hours by hourly rate, or divide hours by daily capacity and multiply by daily rate. Round cost up. Divide hours by team size times daily capacity and round up to working days. Defaults are one person, six hours per day and 50 currency units per hour.
- With 10–20 development hours, no dependencies or deployment, one maintenance hour, 20% testing and 10% contingency, totals are 15–28 hours. At 500 per five-hour day, two people need 2–3 working days and cost 1,500–2,800. [Regression test](tests/plan.test.js)

## Interpret the result

A limit below the low endpoint means Shortfall. A limit between low and high means At risk. Reaching the upper endpoint means Fits. Unknown calls for clarification. A supported confirmed budget range uses its ceiling. Currency changes never convert money. One week means five working days. Specify working days for a calendar date.

Complexity adds the upper hours divided by 16 rounded up, distinct prerequisite count, open decisions and conflicts. Totals below 10 are Low, 10–19 Moderate and 20 or more High. Planning risk adds five points per blocker to brief risk, capped at 100. Quotation review requires brief readiness and zero planning blockers.

These heuristics assume parallel capacity and omit scheduling overhead, holidays and exchange rates. Adjust the ranges with the delivery team before quoting. See [sample scenarios](demo3/scenarios.json).
