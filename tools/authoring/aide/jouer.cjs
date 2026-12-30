// jouer.cjs <dossier des captures> : joue des cas au format téléphone (serve.cjs doit tourner). Changer la liste : clé, 0 = version A ou 1 = B, bonnes réponses.
const {chromium}=require('playwright');(async()=>{const S=process.argv[2],b=await chromium.launch();
await Promise.all([['js-perf-1:x:25',0,['Each group has gained time','No: nothing here accuses it','Phones: slower, and now the majority']],['js-perf-1:x:27',1,['The CDN gave Lea the page of Tom','Restore the header, then purge the CDN','Shared page frame, private data apart']],['js-perf-1:x:12',1,[]]].map(async([key,seen,A])=>{
const p=await(await b.newContext({viewport:{width:375,height:812}})).newPage(),err=[],n=key.split(':')[2];
p.on('console',m=>m.type()=='error'&&err.push(m.text()));p.on('pageerror',e=>err.push(String(e)));
await p.goto('http://localhost:8123/');await p.waitForTimeout(2000);
await p.evaluate(([key,seen])=>{const s=JSON.parse(localStorage.getItem('progress.v1')||'{"state":{"progress":{}},"version":0}');s.state.progress.questions={[key]:{key,seen,correct:0,streak:0,lastAnswerCorrect:false,lastSeenAt:new Date(Date.now()-9e8).toISOString(),inReview:true}};localStorage.setItem('progress.v1',JSON.stringify(s))},[key,seen]);
await p.goto('http://localhost:8123/session/review');await p.waitForTimeout(3000);await p.screenshot({path:`${S}/p-${n}.png`});
let ok=0;for(const a of A){await p.getByText(a,{exact:true}).click();await p.getByText('Check',{exact:true}).last().click();await p.waitForTimeout(700);ok+=(await p.getByText('Correct!').count())>0;await p.getByText(/^(Next decision|Finish the case)$/).last().click();await p.waitForTimeout(600)}
console.log(n,(await p.evaluate(()=>document.body.innerText)).slice(0,90).replace(/\n/g,' / '),'justes',ok,'/',A.length,'largeur',await p.evaluate(()=>document.documentElement.scrollWidth),'erreurs',err)}));
await b.close()})()
