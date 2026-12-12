import { generateCase, calculate, parseAnswer, round2, grade } from "./finance-engine.mjs";

function runTests(api) {
 const {generateCase,calculate,parseAnswer,round2,grade}=api;
 const tests=[];
 function test(name,fn){try{fn();tests.push({name,pass:true});}catch(e){tests.push({name,pass:false,error:String(e)});}}
 function eq(a,b){if(JSON.stringify(a)!==JSON.stringify(b))throw Error(`${JSON.stringify(a)} != ${JSON.stringify(b)}`);}
 function throws(fn){let caught=false;try{fn();}catch(e){caught=e instanceof RangeError;}if(!caught)throw Error("Expected RangeError");}
 const base={revenue:50000,cogs:20000,adSpend:10000,attributedRevenue:30000,newCustomers:200};
 test("Known case, correct attribution and formulas",()=>eq(calculate(base),{grossProfit:30000,grossMarginRate:60,paidMediaCAC:50,roas:3,grossProfitLessAds:20000}));
 test("Negative gross profit",()=>{const r=calculate({...base,cogs:60000});eq(r.grossProfit,-10000);eq(r.grossMarginRate,-20);eq(r.grossProfitLessAds,-20000);});
 for(const key of ["revenue","adSpend","newCustomers"])test("Reject zero "+key,()=>throws(()=>calculate({...base,[key]:0})));
 test("Reject inconsistent attribution",()=>throws(()=>calculate({...base,attributedRevenue:50001})));
 test("Reject fractional customers",()=>throws(()=>calculate({...base,newCustomers:1.5})));
 test("Reject nonfinite and negative input",()=>{throws(()=>calculate({...base,cogs:Infinity}));throws(()=>calculate({...base,cogs:-1}));});
 test("Zero attributed revenue allowed",()=>eq(calculate({...base,attributedRevenue:0}).roas,0));
 test("Seed determinism",()=>eq(generateCase(42),generateCase(42)));
 test("Invalid seeds",()=>{for(const seed of [-1,1.5,4294967296,NaN])throws(()=>generateCase(seed));});
 test("1000 generated cases valid and uniquely identified",()=>{const ids=new Set();for(let i=0;i<1000;i++){const c=generateCase(i);calculate(c);ids.add(c.id);}eq(ids.size,1000);});
 test("Numeric answer parsing",()=>{for(const [raw,want] of [[" 12,34 ",12.34],["-12.34",-12.34],[".5",0.5],["0",0],["",null],["1e3",null],["1,000",null],["12 €",null],["NaN",null],["0x12",null],["1.234",null],["1 000",null]])eq(parseAnswer(raw),want);});
 test("Rounding positive and negative ties",()=>{eq(round2(1.005),1.01);eq(round2(-1.005),-1.01);eq(round2(2/3),0.67);});
 test("All correct",()=>{const r=grade(base,{grossProfit:"30000",grossMarginRate:"60",paidMediaCAC:"50",roas:"3",grossProfitLessAds:"20000"});eq(r.score,5);eq(r.complete,true);});
 test("Wrong and missing answers distinguished",()=>{const r=grade(base,{roas:"5"});eq(r.score,0);eq(r.complete,false);eq(r.items.find(x=>x.key==="roas").status,"incorrect");});
 test("Rounded ratio graded",()=>{const r=grade({...base,newCustomers:300},{paidMediaCAC:"33.33"});eq(r.items.find(x=>x.key==="paidMediaCAC").status,"correct");});
 return tests;
}

const results = runTests({generateCase,calculate,parseAnswer,round2,grade});
for(const t of results) console.log(`${t.pass ? "PASS" : "FAIL"} ${t.name}${t.error ? ": "+t.error : ""}`);
console.log(`${results.filter(t=>t.pass).length}/${results.length} passed`);
if(results.some(t=>!t.pass)) process.exitCode=1;
