// Every exercise generator, by "id@version". Never change what an existing
// version produces: add a new version instead (past attempts keep their
// snapshot either way, but open exercises are regenerated from it).
import * as math from "./math.mjs";
import * as business from "./business.mjs";
import * as acq from "./acquisition.mjs";
import * as sheet from "./sheet.mjs";

export const EXERCISES = {
  "math.share@1": math.shareOfTotal,
  "math.per-unit@1": math.costPerUnit,
  "math.compare@1": math.compareRatios,
  "math.percent-of@1": math.percentOf,
  "math.rate@1": math.rateFromCounts,
  "math.reverse@1": math.reversePercent,
  "math.change@1": math.percentChange,
  "math.successive@1": math.successiveChanges,
  "math.points@1": math.pointsVsPercent,
  "math.headline@1": math.headlineCheck,
  "math.mean@1": math.simpleAverage,
  "math.weighted@1": math.weightedAverage,
  "math.chart@1": math.chartRead,
  "math.table@1": math.tableShare,
  "fin.units-price@1": business.unitsTimesPrice,
  "fin.net-revenue@1": business.netRevenue,
  "fin.vat@1": business.excludingVat,
  "fin.unit-cogs@1": business.unitCogs,
  "fin.landed@1": business.landedCost,
  "fin.inventory@1": business.inventoryCogs,
  "fin.gp@1": business.grossProfitSimple,
  "fin.gp-units@1": business.grossProfitFromUnits,
  "fin.gp-loss@1": business.grossLoss,
  "fin.gmr@1": business.marginRate,
  "fin.gmr-unit@1": business.marginFromPrice,
  "fin.price-margin@1": business.priceForMargin,
  "fin.markup@1": business.markupRate,
  "fin.margin-markup@1": business.marginToMarkup,
  "fin.price-markup@1": business.priceFromMarkup,
  "fin.contribution@1": business.contributionPerOrder,
  "fin.contribution-rate@1": business.contributionRate,
  "fin.operating@1": business.operatingResult,
  "fin.break-even@1": business.breakEvenUnits,
  "fin.break-even-revenue@1": business.breakEvenRevenue,
  "fin.break-even-ads@1": business.breakEvenWithAds,
  "fin.cost-classify@1": business.costClassify,
  "fin.total-cost@1": business.totalCost,
  "fin.average-cost@1": business.averageCost,
  "fin.month@1": business.monthCase,
  "fin.price-cut@1": business.priceCut,
  "acq.ctr@1": acq.ctr,
  "acq.cvr@1": acq.conversionRate,
  "acq.funnel@1": acq.funnel,
  "acq.cpm@1": acq.cpm,
  "acq.cpc-cpa@1": acq.cpcCpa,
  "acq.chain@1": acq.costChain,
  "acq.blended@1": acq.blendedCac,
  "acq.paid-blended@1": acq.paidVsBlended,
  "acq.cpa-cac@1": acq.cpaVsCac,
  "acq.roas@1": acq.roas,
  "acq.mer@1": acq.mer,
  "acq.double@1": acq.doubleCounting,
  "acq.first-order@1": acq.firstOrderProfit,
  "acq.be-roas@1": acq.breakEvenRoas,
  "acq.max-cac@1": acq.maxCac,
  "acq.holdout@1": acq.holdout,
  "acq.incremental@1": acq.incrementalCpa,
  "sheet.margins@1": sheet.sheetMargins,
  "sheet.totals@1": sheet.sheetTotals,
  "sheet.break-even@1": sheet.sheetBreakEven,
};

export function exerciseFor(ref) {
  const make = EXERCISES[`${ref.id}@${ref.version}`];
  if (!make) throw Error(`Unknown exercise ${ref.id}@${ref.version}`);
  return make(ref.seed);
}
