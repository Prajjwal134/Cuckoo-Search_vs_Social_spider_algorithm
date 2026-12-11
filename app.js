const $=id=>document.getElementById(id);
const functions={
 sphere:{name:"Sphere",fn:(x,y)=>x*x+y*y,lo:-5.12,hi:5.12},
 rastrigin:{name:"Rastrigin",fn:(x,y)=>20+x*x-10*Math.cos(2*Math.PI*x)+y*y-10*Math.cos(2*Math.PI*y),lo:-5.12,hi:5.12},
 rosenbrock:{name:"Rosenbrock",fn:(x,y)=>100*Math.pow(y-x*x,2)+Math.pow(1-x,2),lo:-2,hi:2}
};
let activeFunction="sphere", timers={cs:null,sso:null};
const csSteps=[
 ["Initialize host nests","Create host nests containing crow eggs. In the optimization analogy, every nest is a candidate solution and its fitness is evaluated.","Four host nests are ready. Each nest has a different candidate quality.","init"],
 ["Evaluate nests and select a promising host nest","Evaluate the candidate nests and identify a high-quality nest for this illustrative biological story. Standard Cuckoo Search normally selects a nest for a new solution; the best nest is retained as the current best.","The cuckoo inspects the nests. The highlighted nest is selected for this teaching scenario.","select"],
 ["Cuckoo lays a foreign egg","The cuckoo lays its egg in the selected crow nest. The foreign egg represents a newly generated candidate solution.","A blue-green cuckoo egg is now visible beside the crow's eggs.","lay"],
 ["Crow inspects the nest — choose an outcome","The host crow may detect the foreign egg. If detected, it can reject the egg or abandon the nest. If it is not detected, the cuckoo egg can hatch.","Choose whether the crow detects the egg or fails to notice it. This controls the next biological scene.","decision"],
 ["Host response: egg rejected / nest abandoned","The crow recognizes the foreign egg and rejects it, or abandons the nest. In the algorithm analogy, discovered nests are abandoned or replaced with new random nests with probability pa.","The foreign egg is removed and the affected nest is marked for replacement.","reject"],
 ["Cuckoo chick hatches and ejects host eggs","If the foreign egg is not detected, it hatches. In the classic brood-parasitism story, the cuckoo chick ejects the host's eggs from the nest. This is the biological illustration of a successful parasitic candidate surviving.","The cuckoo chick hatches and pushes the crow eggs out of the nest. The nest is now occupied by the cuckoo chick.","hatch"],
 ["Update nests and retain the best solution","After nest discovery/replacement, evaluate candidates and retain the best nest. Repeat the search until the stopping condition is reached.","The algorithm records the best nest and starts another search cycle.","best"]
];
const ssoSteps=[
 ["Initialize the spider colony","Initialize spider positions and divide the population into female and male spiders. Each spider represents a candidate solution.","Female and male spiders are placed on the communal web. In this illustration, 3 are female and 2 are male.","init"],
 ["Evaluate spider weights","The weight of each spider represents solution quality. Better fitness receives a higher normalized weight.","The colony evaluates its spiders. The strongest spider carries the best current solution.","weights"],
 ["Transmit web vibrations","Spiders communicate through vibrations on the communal web. Vibration strength depends on spider weight and distance.","Golden vibration rings spread across the web to communicate position and solution quality.","vibrate"],
 ["Female cooperative operator","Female spiders move by attraction or repulsion according to vibrations from better/nearby spiders and a probability threshold.","Female spiders respond to the vibration signal and move toward or away from other spiders.","female"],
 ["Male cooperative operator","Dominant males move toward nearby females. Non-dominant males move toward the centre of the male population.","Male spiders adjust their positions using the dominant and non-dominant movement rules.","male"],
 ["Mating and replacement","A dominant male mates with nearby females. The offspring is evaluated; if better than the worst spider, it replaces that spider.","A new spider candidate is produced. The colony keeps it only if it improves the current worst solution.","mating"]
];
let csIndex=0,ssoIndex=0,csBest=0,ssoBest=0;
function objective(x,y){return functions[activeFunction].fn(x,y)}
function fmt(v){return Number(v).toExponential(3)}
function setNestEggs(){document.querySelectorAll(".nest-eggs").forEach((el,i)=>{el.innerHTML='<i class="egg"></i><i class="egg"></i>';});}
let crowOutcome=null;
function drawStepConvergence(){
 const canvas=$("stepConvergenceChart"); if(!canvas)return;
 const ctx=canvas.getContext("2d"),w=canvas.width,h=canvas.height;
 ctx.clearRect(0,0,w,h);
 // Values mirror the illustrative fitness values shown in the step panels.
 // CS has 7 teaching stages; SSO has 6.
 const csVals=[14.2,8.8,5.1,5.1,crowOutcome==="reject"?.9:2.4,crowOutcome==="hatch"?.35:2.4,.18];
 const ssoVals=[14.2,8.5,3.4,1.1,.42,.12];
 const csEnd=Math.max(0,Math.min(csIndex,csVals.length-1));
 const ssoEnd=Math.max(0,Math.min(ssoIndex,ssoVals.length-1));
 const shown=[...csVals.slice(0,csEnd+1),...ssoVals.slice(0,ssoEnd+1)];
 const min=Math.max(.05,Math.min(...shown)*.72),max=Math.max(...shown)*1.22;
 const p={l:76,r:30,t:30,b:62},plotW=w-p.l-p.r,plotH=h-p.t-p.b;
 const X=i=>p.l+(i/6)*plotW;
 const Y=v=>p.t+(Math.log(max)-Math.log(Math.max(v,min)))/(Math.log(max)-Math.log(min)||1)*plotH;
 ctx.font="13px Arial";
 // grid and log-scale labels
 for(let k=0;k<5;k++){
  const y=p.t+k*plotH/4;ctx.strokeStyle="#e5ebef";ctx.lineWidth=1;
  ctx.beginPath();ctx.moveTo(p.l,y);ctx.lineTo(w-p.r,y);ctx.stroke();
  const val=Math.exp(Math.log(max)-k*(Math.log(max)-Math.log(min))/4);
  ctx.fillStyle="#738090";ctx.textAlign="right";ctx.fillText(val.toPrecision(3),p.l-10,y+4);
 }
 for(let i=0;i<=6;i++){
  const x=X(i);ctx.strokeStyle="#f0f3f5";ctx.beginPath();ctx.moveTo(x,p.t);ctx.lineTo(x,h-p.b);ctx.stroke();
  ctx.fillStyle="#738090";ctx.textAlign="center";ctx.fillText("Step "+(i+1),x,h-p.b+23);
 }
 ctx.fillStyle="#526273";ctx.textAlign="center";ctx.fillText("Algorithm step",w/2,h-13);
 ctx.save();ctx.translate(18,h/2);ctx.rotate(-Math.PI/2);ctx.fillText("Best fitness (log scale; lower is better)",0,0);ctx.restore();
 function drawLine(values,end,color){
  ctx.beginPath();
  values.slice(0,end+1).forEach((v,i)=>{const x=X(i),y=Y(v);i?ctx.lineTo(x,y):ctx.moveTo(x,y)});
  ctx.strokeStyle=color;ctx.lineWidth=4;ctx.lineJoin="round";ctx.lineCap="round";ctx.stroke();
  values.slice(0,end+1).forEach((v,i)=>{ctx.beginPath();ctx.arc(X(i),Y(v),5,0,Math.PI*2);ctx.fillStyle=color;ctx.fill()});
  if(end>=0){ctx.beginPath();ctx.arc(X(end),Y(values[end]),9,0,Math.PI*2);ctx.strokeStyle=color;ctx.lineWidth=2;ctx.stroke()}
 }
 drawLine(csVals,csEnd,"#b87932");
 drawLine(ssoVals,ssoEnd,"#168477");
 $("stepGraphCS").textContent=csVals[csEnd].toFixed(3)+" · step "+(csIndex+1)+"/7";
 $("stepGraphSSO").textContent=ssoVals[ssoEnd].toFixed(3)+" · step "+(ssoIndex+1)+"/6";
}

function updateCS(){
 const s=csSteps[csIndex],pct=(csIndex+1)/csSteps.length*100;
 $("csStepTitle").textContent=`Step ${csIndex+1} · ${s[0]}`;$("csExplanation").textContent=s[1];$("csSceneCaption").textContent=s[2];
 $("csStepCount").textContent=`${csIndex+1} / ${csSteps.length}`;$("csProgress").style.width=pct+"%";$("csStatus").textContent=s[0];
 const bird=$("birdWrap"),nests=[...document.querySelectorAll(".nest")];nests.forEach(n=>{n.classList.remove("selected","rejected","hatched");n.style.opacity=1;n.querySelector(".nest-eggs").innerHTML='<i class="egg"></i><i class="egg"></i>';n.querySelectorAll(".host-ejected,.cuckoo-chick").forEach(e=>e.remove())});
 bird.style.left=["4%","27%","45%","45%","4%","67%","72%"][csIndex];bird.style.top=csIndex===2?"5px":"28px";
 const chosen=nests[1];if(csIndex>=1)chosen.classList.add("selected");
 if(csIndex>=2)chosen.querySelector(".nest-eggs").innerHTML='<i class="egg"></i><i class="egg"></i><i class="egg cuckoo-egg"></i>';
 if(csIndex===3){$("crowDecision").hidden=false;chosen.querySelector(".nest-eggs").innerHTML+='<span class="host-ejected">🐦‍⬛?</span>'}
 else $("crowDecision").hidden=true;
 if(csIndex===4){chosen.classList.add("rejected");chosen.querySelector(".nest-eggs").innerHTML='<i class="egg"></i><i class="egg"></i>';chosen.querySelector(".nest-eggs").insertAdjacentHTML("afterend",'<span class="host-ejected">❌</span>');nests[0].style.opacity=".55"}
 if(csIndex===5){chosen.classList.add("hatched");chosen.querySelector(".nest-eggs").innerHTML='';chosen.insertAdjacentHTML("beforeend",'<span class="cuckoo-chick">🐣</span>');chosen.insertAdjacentHTML("beforeend",'<span class="host-ejected">🥚↘</span>')}
 csBest=[14.2,8.8,5.1,5.1,crowOutcome==="reject"?.9:2.4,crowOutcome==="hatch"?.35:2.4,.18][csIndex];$("csFitness").textContent=fmt(csBest);$("csIteration").textContent=csIndex*8;$("csNests").textContent=csIndex===4?"nest replaced":csIndex===5?"host eggs ejected":"4";
 $("crowDetect").disabled=csIndex!==3;$("crowMisses").disabled=csIndex!==3;
 drawStepConvergence();
}
function updateSSO(){
 const s=ssoSteps[ssoIndex],pct=(ssoIndex+1)/ssoSteps.length*100;
 $("ssoStepTitle").textContent=`Step ${ssoIndex+1} · ${s[0]}`;$("ssoExplanation").textContent=s[1];$("ssoSceneCaption").textContent=s[2];
 $("ssoStepCount").textContent=`${ssoIndex+1} / ${ssoSteps.length}`;$("ssoProgress").style.width=pct+"%";$("ssoStatus").textContent=s[0];
 const spiders=[...document.querySelectorAll(".spider")],pos=[
 [[18,24],[69,21],[31,68],[73,67],[48,43]],
 [[18,24],[69,21],[31,68],[73,67],[48,43]],
 [[18,24],[69,21],[31,68],[73,67],[48,43]],
 [[34,31],[57,30],[42,57],[73,67],[48,43]],
 [[34,31],[57,30],[42,57],[56,49],[48,43]],
 [[34,31],[57,30],[42,57],[50,40],[48,43]]
 ][ssoIndex];
 spiders.forEach((sp,i)=>{sp.style.left=pos[i][0]+"%";sp.style.top=pos[i][1]+"%";sp.classList.toggle("active-spider",ssoIndex===2||ssoIndex===3&&i<3);sp.classList.toggle("mating",ssoIndex===5&&i>=3);});
 $("vibrationWaves").style.opacity=ssoIndex===2?".9":"0";
 ssoBest=[14.2,8.5,3.4,1.1,.42,.12][ssoIndex];$("ssoFitness").textContent=fmt(ssoBest);$("ssoIteration").textContent=ssoIndex*8;
 drawStepConvergence();
}
function setFunction(v){activeFunction=v;csIndex=0;ssoIndex=0;crowOutcome=null;stop("cs");stop("sso");
let compareTimer=null,compareTick=0;
const compareCSLabels=["Host nests initialized","Best host nest selected","Cuckoo lays foreign egg","Host inspection decision","Nest rejected / replaced or cuckoo chick hatches","Best nest retained"];
const compareSSOLabels=["Female/male colony initialized","Spider weights evaluated","Web vibrations transmitted","Female spiders cooperate","Male spiders cooperate","Mating and offspring replacement"];
function compareRender(){let a=Math.min(compareTick,compareCSLabels.length-1),b=Math.min(compareTick,compareSSOLabels.length-1);$("liveCS").textContent=compareCSLabels[a];$("liveSSO").textContent=compareSSOLabels[b];$("liveCSBar").style.width=((a+1)/compareCSLabels.length*100)+"%";$("liveSSOBar").style.width=((b+1)/compareSSOLabels.length*100)+"%"}
$("comparePlay").onclick=()=>{if(compareTimer)clearInterval(compareTimer);compareTick=0;compareRender();compareTimer=setInterval(()=>{if(compareTick<5){compareTick++;compareRender()}else{clearInterval(compareTimer);compareTimer=null}},1100)};
$("comparePause").onclick=()=>{if(compareTimer)clearInterval(compareTimer);compareTimer=null};
$("compareReset").onclick=()=>{if(compareTimer)clearInterval(compareTimer);compareTimer=null;compareTick=0;compareRender()};
setNestEggs();updateCS();updateSSO();}
// Crow decision buttons are wired once on page load (not only after changing benchmark).
$("crowDetect").addEventListener("click",()=>{
 if(csIndex!==3)return;
 crowOutcome="reject";
 $("csSceneCaption").textContent="Crow detects the foreign egg and rejects it / abandons the nest.";
 csIndex=4;updateCS();
});
$("crowMisses").addEventListener("click",()=>{
 if(csIndex!==3)return;
 crowOutcome="hatch";
 $("csSceneCaption").textContent="Crow does not detect the egg. The cuckoo egg can hatch.";
 csIndex=5;updateCS();
});
$("functionSelect").addEventListener("change",e=>{setFunction(e.target.value);$("compareFunction").value=e.target.value;});
$("compareFunction").addEventListener("change",e=>{$("functionSelect").value=e.target.value;setFunction(e.target.value);});
function stop(key){if(timers[key]){clearInterval(timers[key]);timers[key]=null;}}
function speed(){return $("speedSelect").value==="slow"?2200:$("speedSelect").value==="fast"?650:1250}
function play(key){stop(key);timers[key]=setInterval(()=>{if(key==="cs"){if(csIndex===3){stop(key);return}if(csIndex===4||csIndex===5){csIndex=6;updateCS()}else if(csIndex<csSteps.length-1){csIndex++;updateCS()}else stop(key)}else{if(ssoIndex<ssoSteps.length-1){ssoIndex++;updateSSO()}else stop(key)}},speed())}
$("csNext").onclick=()=>{stop("cs");if(csIndex===3&&!crowOutcome){$("csSceneCaption").textContent="Please choose the crow response before continuing.";return}if(csIndex===4||csIndex===5)csIndex=6;else csIndex=Math.min(csIndex+1,csSteps.length-1);updateCS()};
$("csPrev").onclick=()=>{stop("cs");csIndex=Math.max(0,csIndex-1);updateCS()};
$("ssoNext").onclick=()=>{stop("sso");ssoIndex=Math.min(ssoIndex+1,ssoSteps.length-1);updateSSO()};
$("ssoPrev").onclick=()=>{stop("sso");ssoIndex=Math.max(0,ssoIndex-1);updateSSO()};
$("csPlay").onclick=()=>play("cs");$("ssoPlay").onclick=()=>play("sso");
$("playAll").onclick=()=>{play("cs");play("sso")};$("pauseAll").onclick=()=>{stop("cs");stop("sso")};
$("resetAll").onclick=()=>{stop("cs");stop("sso");csIndex=0;ssoIndex=0;crowOutcome=null;setNestEggs();updateCS();updateSSO()};
document.querySelectorAll(".tab").forEach(btn=>btn.onclick=()=>{document.querySelectorAll(".tab").forEach(b=>b.classList.remove("active"));document.querySelectorAll(".tabpage").forEach(p=>p.classList.remove("active"));btn.classList.add("active");$(btn.dataset.tab).classList.add("active")});

// ---------- Reproducible multi-run optimization benchmark (analysis tab only) ----------
function seededRandom(seed){let a=seed>>>0;return()=>{a+=0x6D2B79F5;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
function gaussian(r){let u=Math.max(1e-12,r()),v=r();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)}
function gammaFn(z){const p=[676.5203681218851,-1259.1392167224028,771.3234287776531,-176.6150291621406,12.507343278686905,-.13857109526572012,9.984369578019572e-6,1.5056327351493116e-7];if(z<.5)return Math.PI/(Math.sin(Math.PI*z)*gammaFn(1-z));z-=1;let x=.9999999999998099;for(let i=0;i<p.length;i++)x+=p[i]/(z+i+1);let t=z+p.length-.5;return Math.sqrt(2*Math.PI)*Math.pow(t,z+.5)*Math.exp(-t)*x}
function levyVector(r,n,beta=1.5){let sigma=Math.pow(gammaFn(1+beta)*Math.sin(Math.PI*beta/2)/(gammaFn((1+beta)/2)*beta*Math.pow(2,(beta-1)/2)),1/beta);return Array.from({length:n},()=>{let u=gaussian(r)*sigma,v=gaussian(r);return u/Math.pow(Math.abs(v)+1e-12,1/beta)})}
function benchmarkValue(x,key){if(key==="sphere")return x.reduce((s,v)=>s+v*v,0);if(key==="rastrigin")return 10*x.length+x.reduce((s,v)=>s+v*v-10*Math.cos(2*Math.PI*v),0);let s=0;for(let i=0;i<x.length-1;i++)s+=100*Math.pow(x[i+1]-x[i]*x[i],2)+Math.pow(1-x[i],2);return s}
function vectorDistance(a,b){let s=0;for(let i=0;i<a.length;i++)s+=(a[i]-b[i])**2;return Math.sqrt(s)}
function popDiversity(pop){let sum=0,n=0;for(let i=0;i<pop.length;i++)for(let j=i+1;j<pop.length;j++){sum+=vectorDistance(pop[i],pop[j]);n++}return n?sum/n:0}
function bestAt(fit){let k=0;for(let i=1;i<fit.length;i++)if(fit[i]<fit[k])k=i;return k}
function runCuckooBenchmark(cfg,seed){
 const r=seededRandom(seed),N=cfg.pop,D=cfg.dim,lo=cfg.lo,hi=cfg.hi,pa=.25,alpha=.01*(hi-lo),pop=Array.from({length:N},()=>Array.from({length:D},()=>lo+r()*(hi-lo)));
 let fit=pop.map(x=>benchmarkValue(x,cfg.fn)),evals=N,best=Math.min(...fit),curve=[best];
 for(let t=0;t<cfg.iter;t++){
  for(let q=0;q<N;q++){let i=Math.floor(r()*N),step=levyVector(r,D),candidate=pop[i].map((v,d)=>Math.max(lo,Math.min(hi,v+alpha*step[d]))),f=benchmarkValue(candidate,cfg.fn);evals++;if(f<fit[i]){pop[i]=candidate;fit[i]=f}}
  let order=fit.map((v,i)=>i).sort((a,b)=>fit[b]-fit[a]),abandon=Math.max(1,Math.floor(pa*N));
  for(let z=0;z<abandon;z++){let i=order[z],candidate=Array.from({length:D},()=>lo+r()*(hi-lo));fit[i]=benchmarkValue(candidate,cfg.fn);evals++;pop[i]=candidate}
  best=Math.min(best,...fit);curve.push(best);
 }
 return{best:Math.min(...fit),evals,curve,diversity:popDiversity(pop)}
}
function runSpiderBenchmark(cfg,seed){
 const r=seededRandom(seed),N=cfg.pop,D=cfg.dim,lo=cfg.lo,hi=cfg.hi,nf=Math.max(1,Math.min(N-1,Math.round(.7*N))),nm=N-nf,PF=.7,ra=.9;
 let pop=Array.from({length:N},()=>Array.from({length:D},()=>lo+r()*(hi-lo))),fit=pop.map(x=>benchmarkValue(x,cfg.fn)),evals=N,globalBest=pop[bestAt(fit)].slice(),globalFit=Math.min(...fit),curve=[globalFit];
 for(let t=0;t<cfg.iter;t++){
  let min=Math.min(...fit),max=Math.max(...fit),weights=fit.map(v=>Math.abs(max-min)<1e-15?1:(max-v)/(max-min+1e-12));
  let dist=Array.from({length:N},(_,i)=>Array.from({length:N},(_,j)=>vectorDistance(pop[i],pop[j])));
  // Female cooperative operator: strongest vibration source, distance attenuation, global best and PF attraction/repulsion.
  for(let i=0;i<nf;i++){let source=-1,strong=-1;for(let j=0;j<N;j++)if(j!==i){let vib=weights[j]*Math.exp(-dist[i][j]/((hi-lo)*.35+1e-12));if(vib>strong){strong=vib;source=j}}
   if(source>=0){let sign=r()<PF?1:-1,a=r(),b=r(),candidate=pop[i].map((v,d)=>Math.max(lo,Math.min(hi,v+sign*a*(pop[source][d]-v)+b*(globalBest[d]-v))));let f=benchmarkValue(candidate,cfg.fn);evals++;if(f<fit[i]){pop[i]=candidate;fit[i]=f}}
  }
  // Recompute male distances and normalized weights after female moves.
  min=Math.min(...fit);max=Math.max(...fit);weights=fit.map(v=>Math.abs(max-min)<1e-15?1:(max-v)/(max-min+1e-12));
  dist=Array.from({length:N},(_,i)=>Array.from({length:N},(_,j)=>vectorDistance(pop[i],pop[j])));
  let mw=weights.slice(nf).sort((a,b)=>a-b),median=mw[Math.floor(mw.length/2)],sum=weights.slice(nf).reduce((a,b)=>a+b,0)+1e-12;
  let center=Array.from({length:D},(_,d)=>{let v=0;for(let i=nf;i<N;i++)v+=pop[i][d]*weights[i];return v/sum});
  for(let i=nf;i<N;i++){let candidate;if(weights[i]>median){let nearest=0,nearD=Infinity;for(let j=0;j<nf;j++)if(dist[i][j]<nearD){nearD=dist[i][j];nearest=j}let a=r();candidate=pop[i].map((v,d)=>Math.max(lo,Math.min(hi,v+a*(pop[nearest][d]-v))))}
   else{let a=r();candidate=pop[i].map((v,d)=>Math.max(lo,Math.min(hi,v+a*(center[d]-v))))}
   let f=benchmarkValue(candidate,cfg.fn);evals++;if(f<fit[i]){pop[i]=candidate;fit[i]=f}
  }
  // Dominant male mating with females inside the mating radius; offspring genes sampled by parent weights.
  min=Math.min(...fit);max=Math.max(...fit);weights=fit.map(v=>Math.abs(max-min)<1e-15?1:(max-v)/(max-min+1e-12));mw=weights.slice(nf).sort((a,b)=>a-b);median=mw[Math.floor(mw.length/2)];
  let dominant=[];for(let i=nf;i<N;i++)if(weights[i]>median)dominant.push(i);
  if(dominant.length){let male=dominant.reduce((a,b)=>weights[a]>weights[b]?a:b),radius=ra*(hi-lo)/2,parents=[male];for(let j=0;j<nf;j++)if(vectorDistance(pop[male],pop[j])<=radius)parents.push(j);
   if(parents.length>1){let total=parents.reduce((s,i)=>s+weights[i],0)+1e-12,child=Array.from({length:D},(_,d)=>{let pick=r()*total,acc=0,chosen=parents[0];for(let id of parents){acc+=weights[id];if(acc>=pick){chosen=id;break}}return Math.max(lo,Math.min(hi,pop[chosen][d]+(r()-.5)*.01*(hi-lo)))}),f=benchmarkValue(child,cfg.fn);evals++;let worst=fit.indexOf(Math.max(...fit));if(f<fit[worst]){pop[worst]=child;fit[worst]=f}}
  }
  let bi=bestAt(fit);if(fit[bi]<globalFit){globalFit=fit[bi];globalBest=pop[bi].slice()}curve.push(globalFit);
 }
 return{best:Math.min(...fit),evals,curve,diversity:popDiversity(pop)}
}
function summarizeRuns(runs){let v=runs.map(x=>x.best).sort((a,b)=>a-b),mean=v.reduce((a,b)=>a+b,0)/v.length,sd=Math.sqrt(v.reduce((s,x)=>s+(x-mean)**2,0)/v.length);return{best:v[0],mean,median:v[Math.floor(v.length/2)],worst:v[v.length-1],sd}}
function avg(a){return a.reduce((s,v)=>s+v,0)/a.length}
function expFmt(v){return Number(v).toExponential(3)}
let comparisonResults=null;
function getCompareConfig(){let key=$("compareFunction").value,dim=+$("dimensionSelect").value,pop=Math.max(10,Math.min(80,+$("populationSelect").value||30)),iter=Math.max(20,Math.min(500,+$("iterationSelect").value||150)),runs=Math.max(5,Math.min(50,+$("runSelect").value||20)),bound=key==="rosenbrock"?2:5.12;return{fn:key,dim,pop,iter,runs,lo:-bound,hi:bound}}
function drawConvergence(data){let c=$("convergenceChart"),ctx=c.getContext("2d"),w=c.width,h=c.height;ctx.clearRect(0,0,w,h);let series=[data.csCurve,data.ssoCurve],all=series.flat(),positive=all.flat().map(v=>Math.log10(Math.max(v,1e-14))),mn=Math.min(...positive),mx=Math.max(...positive);if(mx-mn<1e-9)mx=mn+1;
 ctx.strokeStyle="#dce4e9";ctx.lineWidth=1;for(let i=0;i<5;i++){let y=35+i*65;ctx.beginPath();ctx.moveTo(55,y);ctx.lineTo(w-18,y);ctx.stroke()}
 function line(vals,color){ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=3;vals.forEach((v,i)=>{let x=55+i/(vals.length-1)*(w-75),y=h-35-(Math.log10(Math.max(v,1e-14))-mn)/(mx-mn)*(h-85);i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.stroke()}
 line(data.csCurve,"#b87932");line(data.ssoCurve,"#168477");ctx.fillStyle="#253746";ctx.font="12px Arial";ctx.fillText("log10(mean best-so-far objective)",55,18);ctx.fillStyle="#b87932";ctx.fillText("CS",w-110,18);ctx.fillStyle="#168477";ctx.fillText("SSO",w-75,18)}
function drawDistribution(data){let c=$("distributionChart"),ctx=c.getContext("2d"),w=c.width,h=c.height;ctx.clearRect(0,0,w,h);let all=[...data.csRuns.map(x=>x.best),...data.ssoRuns.map(x=>x.best)],mn=Math.min(...all),mx=Math.max(...all);if(mx-mn<1e-12)mx=mn+1;let y=v=>h-35-(v-mn)/(mx-mn)*(h-80);ctx.strokeStyle="#dce4e9";ctx.beginPath();ctx.moveTo(55,25);ctx.lineTo(55,h-35);ctx.lineTo(w-15,h-35);ctx.stroke();data.csRuns.forEach((v,i)=>{ctx.fillStyle="#b87932";ctx.beginPath();ctx.arc(100+i* Math.min(12,240/data.csRuns.length),y(v.best),4,0,Math.PI*2);ctx.fill()});data.ssoRuns.forEach((v,i)=>{ctx.fillStyle="#168477";ctx.beginPath();ctx.arc(390+i*Math.min(12,240/data.ssoRuns.length),y(v.best),4,0,Math.PI*2);ctx.fill()});ctx.fillStyle="#253746";ctx.font="12px Arial";ctx.fillText("CS independent runs",75,h-10);ctx.fillText("SSO independent runs",365,h-10)}
$("runCompare").onclick=()=>{let cfg=getCompareConfig(),csRuns=[],ssoRuns=[],csTimes=[],ssoTimes=[],csCurves=[],ssoCurves=[];$("runCompare").disabled=true;$("runCompare").textContent="Running experiments…";setTimeout(()=>{try{for(let r=0;r<cfg.runs;r++){let t=performance.now(),a=runCuckooBenchmark(cfg,12000+r);csTimes.push(performance.now()-t);csRuns.push(a);t=performance.now();let b=runSpiderBenchmark(cfg,24000+r);ssoTimes.push(performance.now()-t);ssoRuns.push(b);csCurves.push(a.curve);ssoCurves.push(b.curve)}
 let cs=summarizeRuns(csRuns),sso=summarizeRuns(ssoRuns),csCurve=Array.from({length:cfg.iter+1},(_,i)=>avg(csCurves.map(x=>x[i]))),ssoCurve=Array.from({length:cfg.iter+1},(_,i)=>avg(ssoCurves.map(x=>x[i])));
 comparisonResults={cfg,csRuns,ssoRuns,cs,sso,csTime:avg(csTimes),ssoTime:avg(ssoTimes),csEval:avg(csRuns.map(x=>x.evals)),ssoEval:avg(ssoRuns.map(x=>x.evals)),csDiv:avg(csRuns.map(x=>x.diversity)),ssoDiv:avg(ssoRuns.map(x=>x.diversity)),csCurve,ssoCurve};
 $("compareCS").textContent=expFmt(cs.mean);$("compareSSO").textContent=expFmt(sso.mean);let max=Math.max(cs.mean,sso.mean)||1;$("barCS").style.width=(cs.mean/max*100)+"%";$("barSSO").style.width=(sso.mean/max*100)+"%";
 let quality=cs.mean<sso.mean?"Cuckoo Search":sso.mean<cs.mean?"Social Spider Optimization":"Tie";let stable=cs.sd<sso.sd?"Cuckoo Search":sso.sd<cs.sd?"Social Spider Optimization":"Tie";$("winnerText").textContent=`${quality} achieved the lower mean final objective value on ${functions[cfg.fn].name} (${cfg.dim}D) across ${cfg.runs} runs. ${stable} showed the lower standard deviation. These are results for this experiment configuration only.`;
 let rows=[["Best final fitness",cs.best,sso.best,"Lower is better"],["Mean final fitness",cs.mean,sso.mean,"Lower is better; primary quality comparison"],["Median final fitness",cs.median,sso.median,"Lower is better; typical run"],["Worst final fitness",cs.worst,sso.worst,"Lower is better"],["Standard deviation",cs.sd,sso.sd,"Lower indicates more consistent runs"],["Mean runtime (ms)",comparisonResults.csTime,comparisonResults.ssoTime,"Lower is faster; machine/browser dependent"],["Mean objective evaluations",comparisonResults.csEval,comparisonResults.ssoEval,"Lower uses fewer objective calls"],["Final population diversity",comparisonResults.csDiv,comparisonResults.ssoDiv,"Higher means more population spread"]];
 $("metricTable").innerHTML=rows.map(r=>`<tr><td>${r[0]}</td><td>${expFmt(r[1])}</td><td>${expFmt(r[2])}</td><td>${r[3]}</td></tr>`).join("");
 drawConvergence(comparisonResults);drawDistribution(comparisonResults);$("exportCompare").disabled=false;
 }catch(e){$("winnerText").textContent="Experiment error: "+e.message;console.error(e)}finally{$("runCompare").disabled=false;$("runCompare").textContent="▶ Run fair comparison"}},20)};
$("exportCompare").onclick=()=>{if(!comparisonResults)return;let d=comparisonResults,rows=[["Configuration","Value"],["Function",d.cfg.fn],["Dimensions",d.cfg.dim],["Population",d.cfg.pop],["Iterations",d.cfg.iter],["Independent runs",d.cfg.runs],[],["Algorithm","Best","Mean","Median","Worst","Std deviation","Mean runtime ms","Mean objective evaluations","Mean final diversity"],["Cuckoo Search",d.cs.best,d.cs.mean,d.cs.median,d.cs.worst,d.cs.sd,d.csTime,d.csEval,d.csDiv],["Social Spider Optimization",d.sso.best,d.sso.mean,d.sso.median,d.sso.worst,d.sso.sd,d.ssoTime,d.ssoEval,d.ssoDiv],[],["Run","CS final fitness","SSO final fitness"]];for(let i=0;i<d.cfg.runs;i++)rows.push([i+1,d.csRuns[i].best,d.ssoRuns[i].best]);let csv=rows.map(r=>r.map(v=>String(v??"").includes(",")?`"${v}"`:v??"").join(",")).join("\n"),a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));a.download=`CS_vs_SSO_${d.cfg.fn}_${d.cfg.dim}D.csv`;a.click();URL.revokeObjectURL(a.href)};
let compareTimer=null,compareTick=0;
const compareCSLabels=["Host nests initialized","Candidate nest selected","Cuckoo lays foreign egg / Lévy candidate generated","Host inspection decision","Nest discovery and replacement","Best nest retained"];
const compareSSOLabels=["Female/male colony initialized","Spider fitness weights evaluated","Web vibrations transmitted","Female cooperative operator","Male cooperative operator","Mating and offspring replacement"];
function compareRender(){let a=Math.min(compareTick,compareCSLabels.length-1),b=Math.min(compareTick,compareSSOLabels.length-1);$("liveCS").textContent=compareCSLabels[a];$("liveSSO").textContent=compareSSOLabels[b];$("liveCSBar").style.width=((a+1)/compareCSLabels.length*100)+"%";$("liveSSOBar").style.width=((b+1)/compareSSOLabels.length*100)+"%"}
$("comparePlay").onclick=()=>{if(compareTimer)clearInterval(compareTimer);compareTick=0;compareRender();compareTimer=setInterval(()=>{if(compareTick<5){compareTick++;compareRender()}else{clearInterval(compareTimer);compareTimer=null}},1100)};
$("comparePause").onclick=()=>{if(compareTimer)clearInterval(compareTimer);compareTimer=null};
$("compareReset").onclick=()=>{if(compareTimer)clearInterval(compareTimer);compareTimer=null;compareTick=0;compareRender()};
$("compareFunction").value=activeFunction;
setNestEggs();updateCS();updateSSO();compareRender();
