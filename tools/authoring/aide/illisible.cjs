// illisible.cjs <dossier> : la progression ne se lit pas, rien ne doit être effacé
const {chromium}=require('playwright');(async()=>{const S=process.argv[2],b=await chromium.launch(),p=await(await b.newContext({viewport:{width:375,height:812}})).newPage(),err=[];
p.on('pageerror',e=>err.push(String(e)));p.on('dialog',d=>d.accept());await p.goto('http://localhost:8123/');await p.waitForTimeout(2000);
const good=await p.evaluate(()=>{const s=JSON.parse(localStorage['settings.v1']);s.state.onboardingDone=true;s.state.tutorialDone=true;localStorage['settings.v1']=JSON.stringify(s);const g=JSON.parse(localStorage['progress.v1']);g.state.progress.xp=777;localStorage['progress.v1']='{abime';return JSON.stringify(g)});
await p.reload();await p.waitForTimeout(2500);await p.screenshot({path:S+'/unread.png'});console.log((await p.innerText('body')).replace(/\n/g,' / ').slice(0,300));
console.log('disque',await p.evaluate(()=>localStorage['progress.v1']));
await p.evaluate(g=>{localStorage['progress.v1']=g},good);await p.getByText('Try again',{exact:true}).last().click();await p.waitForTimeout(2000);
console.log('après réessai xp',await p.evaluate(()=>JSON.parse(localStorage['progress.v1']).state.progress.xp),(await p.innerText('body')).slice(0,60).replace(/\n/g,' / '));
await p.evaluate(()=>{localStorage['progress.v1']='{abime'});await p.reload();await p.waitForTimeout(2000);await p.getByText('Start from zero',{exact:true}).click();await p.waitForTimeout(1500);console.log('zéro xp',await p.evaluate(()=>JSON.parse(localStorage['progress.v1']).state.progress.xp),'erreurs',err);await b.close()})()
