// Finance Lab v0.1 — standalone deterministic calculation engine.
// Amounts are EUR excluding VAT; rates are percentage points.
// Paid-media CAC excludes non-ad acquisition costs. Gross profit less ads is not net profit.

export function generateCase(seed) {
  if (!Number.isInteger(seed) || seed < 0 || seed > 4294967295) throw new RangeError("Seed must be an unsigned 32-bit integer");
  let state = seed >>> 0;
  const next = (min,max) => {state=(Math.imul(state,1664525)+1013904223)>>>0;return min+state%(max-min+1);};
  const revenue=next(30,150)*1000;
  const cogs=revenue*next(25,110)/100;
  const adSpend=next(4,25)*1000;
  const attributedRevenue=revenue*next(20,85)/100;
  const newCustomers=next(80,650);
  return {id:`finance-v1-${seed}`,revenue,cogs,adSpend,attributedRevenue,newCustomers};
}

export function calculate(data) {
  for(const key of ["revenue","cogs","adSpend","attributedRevenue","newCustomers"]){
    if(typeof data?.[key]!=="number"||!Number.isFinite(data[key])||data[key]<0||data[key]>1e10)throw new RangeError(`Invalid ${key}`);
  }
  if(data.revenue===0||data.adSpend===0||data.newCustomers===0||!Number.isInteger(data.newCustomers)||data.attributedRevenue>data.revenue)throw new RangeError("Invalid denominators or attribution");
  const grossProfit=data.revenue-data.cogs;
  return {grossProfit,grossMarginRate:grossProfit/data.revenue*100,paidMediaCAC:data.adSpend/data.newCustomers,roas:data.attributedRevenue/data.adSpend,grossProfitLessAds:grossProfit-data.adSpend};
}

export function parseAnswer(raw) {
  if(typeof raw!=="string")return null;
  const s=raw.trim();
  if(!/^[+-]?(?:\d+(?:[.,]\d{1,2})?|[.,]\d{1,2})$/.test(s))return null;
  const value=Number(s.replace(",","."));
  return Number.isFinite(value)&&Math.abs(value)<=1e12?value:null;
}

export function round2(value) {
  return Math.sign(value)*Math.round((Math.abs(value)+Number.EPSILON*Math.max(1,Math.abs(value)))*100)/100 || 0;
}

export function grade(data,answers) {
  const values=calculate(data);
  const items=Object.entries(values).map(([key,value])=>{
    const expected=round2(value);
    const answer=parseAnswer(answers?.[key]);
    return {key,expected,answer,status:answer===null?"invalid":Math.abs(answer-expected)<1e-8?"correct":"incorrect"};
  });
  return {items,score:items.filter(i=>i.status==="correct").length,total:items.length,complete:items.every(i=>i.status!=="invalid")};
}
