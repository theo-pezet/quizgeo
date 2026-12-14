import { round2 } from "./finance-engine.mjs";

// A number can suggest several approaches. Offer checks, never infer intent.
export function coach(item, data) {
  if (item.status !== "incorrect") return "";
  const { revenue, adSpend, newCustomers, attributedRevenue, cogs } = data;
  const matches = (n) => item.answer === round2(n);
  switch (item.key) {
    case "paidMediaCAC":
      if (matches(newCustomers / adSpend))
        return "Check the order. Buyers divided by euros gives buyers per euro. You need euros per buyer.";
      if (matches(attributedRevenue / newCustomers))
        return "Check the numerator. Sales credited to ads measure revenue. Use the amount you paid for those ads.";
      return "Multiply your answer by the number of new buyers. Before rounding, you should recover the advertising budget.";
    case "grossMarginRate":
      if (matches((revenue - cogs) / revenue))
        return "Convert the fraction to percentage points. For example, 0.4 means 40%.";
      return "Use sales as the base. Dividing by product cost would give markup.";
    case "roas":
      return matches(revenue / adSpend)
        ? "Total store sales include other channels. Use only revenue credited to ads."
        : "For each euro spent on ads, how many euros of attributed sales came back? Keep the result as a multiple.";
    case "grossProfit":
      return "Subtract product costs first. The advertising budget belongs in the last calculation.";
    case "grossProfitLessAds":
      return "Start from store gross profit and deduct ad spend once. A negative result means gross profit fell short of that budget.";
    default:
      return "";
  }
}
