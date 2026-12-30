// tour.cjs <dossier> : ouvre 15 pages, profil neuf, petit écran sombre, puis grosse progression (<dossier>/audit.txt.json, voir audit.ts.txt)
const {chromium}=require('playwright');(async()=>{const S=process.argv[2],b=await chromium.launch(),D=process.argv[3];
const st=async(ctx,done)=>{const p=await ctx.newPage();await p.goto('http://localhost:8123/');await p.waitForTimeout(2500);const s=await p.evaluate(()=>({...localStorage}));await p.close();return s};
const go=async(name,path,opt={})=>{const ctx=await b.newContext({viewport:{width:opt.w||375,height:812},colorScheme:opt.dark?'dark':'light'}),err=[];
 if(opt.onb!==false)await ctx.addInitScript(x=>{for(const k in x)if(!localStorage.getItem(k))localStorage.setItem(k,x[k])},global.seed||{});
 const p=await ctx.newPage();p.on('console',m=>['error','warning'].includes(m.type())&&err.push(m.text().slice(0,160)));p.on('pageerror',e=>err.push('PAGE '+String(e).slice(0,200)));
 const t=Date.now();await p.goto('http://localhost:8123'+path);await p.waitForFunction(()=>document.body.innerText.trim().length>20,null,{timeout:15000}).catch(()=>err.push('VIDE'));const ms=Date.now()-t;await p.waitForTimeout(1800);
 const o=await p.evaluate(()=>{const W=innerWidth,small=[],noname=[];for(const e of document.querySelectorAll('[role=button],button,a,[role=link],[role=radio],[role=tab]')){const r=e.getBoundingClientRect();if(!r.width)continue;if(r.height<30)small.push((e.innerText||e.ariaLabel||'?').slice(0,20)+' '+Math.round(r.width)+'x'+Math.round(r.height));if(!(e.innerText||'').trim()&&!e.getAttribute('aria-label'))noname.push(e.outerHTML.slice(0,80))}
  const out=[...document.querySelectorAll('div,span')].filter(e=>e.children.length==0&&e.innerText&&e.getBoundingClientRect().right>W+2&&e.getBoundingClientRect().left<W).map(e=>e.innerText.slice(0,30)).slice(0,4);return{sw:document.documentElement.scrollWidth,small:small.slice(0,6),noname:noname.slice(0,4),out,url:location.pathname}});
 await p.screenshot({path:`${S}/t-${name}.png`});console.log(name,ms+'ms',JSON.stringify(o),[...new Set(err)]);await ctx.close()};
module.exports;global.seed={'settings.v1':JSON.stringify({state:{onboardingDone:true,haptics:true,reminders:false,reminderHour:19,sound:false,assistant:'gemini',favoriteSubject:'js',subjects:null,tutorialDone:true,placements:{}},version:4})};
const big=require('fs').readFileSync(S+'/audit.txt.json','utf8');
const P=[['home','/'],['deck','/deck'],['profile','/profile'],['daily','/daily'],['cards','/deck/review'],['review','/session/review'],['blitz','/session/blitz'],['duels','/session/duels'],['sandbox','/sandbox'],['privacy','/privacy'],['place','/placement/js'],['free','/session/free?subjectId=js'],['mixed','/session/mixed?subjectId=js'],['mauvais','/session/inconnue'],['404','/nimporte']];
const run=async(tag,opt)=>{for(let i=0;i<P.length;i+=5)await Promise.all(P.slice(i,i+5).map(([n,u])=>go(tag+n,u,opt)))};
await run('neuf-',{});await run('petit-',{w:320,dark:true});
global.seed={...global.seed,'progress.v1':big};await run('gros-',{});
await b.close()})()
