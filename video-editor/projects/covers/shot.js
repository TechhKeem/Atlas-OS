const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});
for(const k of ['4pct','tsp','fed']){await p.goto('file://'+process.cwd()+'/c_'+k+'.html');await p.evaluate(()=>document.fonts.ready);
const ok=await p.evaluate(()=>document.fonts.check('800 40px Outfit'));const w=await p.evaluate(()=>document.querySelector('.t').getBoundingClientRect().width);
console.log(k,ok,w);await p.screenshot({path:'cover_'+k+'.png'});}await b.close();})();
