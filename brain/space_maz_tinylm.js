// SpaceMAZ TinyLM: first-party byte-level recurrent language model, trained from scratch.
// No pretrained model files, third-party weights or remote inference.
const V=256,H=32,SEQ=32,VERSION="spacemaz-tinylm-1.0";
const enc=new TextEncoder();
const zeros=n=>new Float32Array(n);
function rng(seed){let x=seed>>>0;return()=>{x+=0x6D2B79F5;let t=x;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^t>>>14)>>>0)/4294967296}}
function softmax(logits,out){let max=-Infinity;for(let i=0;i<logits.length;i++)if(logits[i]>max)max=logits[i];let total=0;for(let i=0;i<logits.length;i++){out[i]=Math.exp(Math.max(-30,logits[i]-max));total+=out[i]}for(let i=0;i<out.length;i++)out[i]/=total||1}
function clip(g,limit=1.5){let n=0;for(let i=0;i<g.length;i++)n+=g[i]*g[i];n=Math.sqrt(n);if(n>limit){const s=limit/n;for(let i=0;i<g.length;i++)g[i]*=s}}
function adam(p,g,m,v,t,lr){const b1=1-Math.pow(.9,t),b2=1-Math.pow(.999,t);for(let i=0;i<p.length;i++){m[i]=.9*m[i]+.1*g[i];v[i]=.999*v[i]+.001*g[i]*g[i];p[i]-=lr*(m[i]/b1)/(Math.sqrt(v[i]/b2)+1e-8)}}
function isValid(w){return w?.version===VERSION&&w.Wx?.length===H*V&&w.Wh?.length===H*H&&w.Wy?.length===V*H&&w.bh?.length===H&&w.by?.length===V}
export class SpaceMazTinyLM{
 constructor(){this.version=VERSION;this.Wx=zeros(H*V);this.Wh=zeros(H*H);this.Wy=zeros(V*H);this.bh=zeros(H);this.by=zeros(V);this.trainingSteps=0;this.trainedBytes=0;this.ready=false;const r=rng(20261128);for(let i=0;i<this.Wx.length;i++)this.Wx[i]=(r()-.5)*.12;for(let i=0;i<this.Wh.length;i++)this.Wh[i]=(r()-.5)*.045;for(let i=0;i<this.Wy.length;i++)this.Wy[i]=(r()-.5)*.08}
 load(w){if(!isValid(w))return false;for(const key of ["Wx","Wh","Wy","bh","by"])this[key]=new Float32Array(w[key]);this.trainingSteps=Number(w.trainingSteps)||0;this.trainedBytes=Number(w.trainedBytes)||0;this.ready=this.trainingSteps>0;return this.ready}
 export(){return {version:VERSION,Wx:new Float32Array(this.Wx),Wh:new Float32Array(this.Wh),Wy:new Float32Array(this.Wy),bh:new Float32Array(this.bh),by:new Float32Array(this.by),trainingSteps:this.trainingSteps,trainedBytes:this.trainedBytes,architecture:"byte-level vanilla recurrent neural language model",hiddenSize:H,vocabularySize:V,exportedAt:new Date().toISOString()}}
 get parameterCount(){return this.Wx.length+this.Wh.length+this.Wy.length+this.bh.length+this.by.length}
 step(data,start){
  const states=Array.from({length:SEQ+1},()=>zeros(H)),probs=Array.from({length:SEQ},()=>zeros(V)),logits=zeros(V);
  for(let t=0;t<SEQ;t++){const x=data[start+t],prev=states[t],h=states[t+1];for(let i=0;i<H;i++){let sum=this.bh[i]+this.Wx[i*V+x],off=i*H;for(let j=0;j<H;j++)sum+=this.Wh[off+j]*prev[j];h[i]=Math.tanh(sum)}for(let v=0;v<V;v++){let sum=this.by[v],off=v*H;for(let j=0;j<H;j++)sum+=this.Wy[off+j]*h[j];logits[v]=sum}softmax(logits,probs[t])}
  const gx=zeros(this.Wx.length),gh=zeros(this.Wh.length),gy=zeros(this.Wy.length),gbh=zeros(H),gby=zeros(V),dhNext=zeros(H);let loss=0;
  for(let t=SEQ-1;t>=0;t--){const target=data[start+t+1],p=probs[t],h=states[t+1],prev=states[t];loss-=Math.log(Math.max(1e-9,p[target]));p[target]-=1;const dh=new Float32Array(dhNext);for(let v=0;v<V;v++){const d=p[v],off=v*H;gby[v]+=d;for(let j=0;j<H;j++){gy[off+j]+=d*h[j];dh[j]+=this.Wy[off+j]*d}}dhNext.fill(0);for(let i=0;i<H;i++){const d=dh[i]*(1-h[i]*h[i]),off=i*H;gbh[i]+=d;gx[i*V+data[start+t]]+=d;for(let j=0;j<H;j++){gh[off+j]+=d*prev[j];dhNext[j]+=this.Wh[off+j]*d}}}
  for(const g of [gx,gh,gy,gbh,gby]){for(let i=0;i<g.length;i++)g[i]/=SEQ;clip(g)}
  this.grad={gx,gh,gy,gbh,gby};return loss/SEQ
 }
 async train(text,{steps=1800,onProgress=()=>{},signal=null}={}){
  const data=enc.encode(String(text||"").slice(0,2_000_000));if(data.length<SEQ+2)throw new Error("Для обучения нужно больше текста. Добавь материалы в локальную базу знаний.");
  const r=rng((this.trainingSteps+1)*7919+data.length),m={Wx:zeros(this.Wx.length),Wh:zeros(this.Wh.length),Wy:zeros(this.Wy.length),bh:zeros(H),by:zeros(V)},v={Wx:zeros(this.Wx.length),Wh:zeros(this.Wh.length),Wy:zeros(this.Wy.length),bh:zeros(H),by:zeros(V)};
  let smooth=0,total=0,done=0;
  for(let s=0;s<steps;s++){if(signal?.aborted)throw new Error("Обучение отменено");const start=Math.floor(r()*(data.length-SEQ-1)),loss=this.step(data,start),g=this.grad,t=s+1,lr=.0025/(1+.0005*(this.trainingSteps+t));adam(this.Wx,g.gx,m.Wx,v.Wx,t,lr);adam(this.Wh,g.gh,m.Wh,v.Wh,t,lr);adam(this.Wy,g.gy,m.Wy,v.Wy,t,lr);adam(this.bh,g.gbh,m.bh,v.bh,t,lr);adam(this.by,g.gby,m.by,v.by,t,lr);smooth=smooth?smooth*.97+loss*.03:loss;total+=loss;done++;
   if(done%40===0||done===steps){onProgress({progress:Math.round(done/steps*100),steps:done,totalSteps:steps,loss:Number(smooth.toFixed(3))});await new Promise(resolve=>setTimeout(resolve,0))}
  }
  this.trainingSteps+=done;this.trainedBytes=Math.max(this.trainedBytes,data.length);this.ready=true;this.grad=null;
  return {steps:done,loss:Number((total/done).toFixed(3)),smoothedLoss:Number(smooth.toFixed(3)),bytes:data.length,parameters:this.parameterCount}
 }
 sample(logits,temperature,topK,r){const list=Array.from(logits,(score,index)=>({score:score/Math.max(.15,temperature),index})).sort((a,b)=>b.score-a.score).slice(0,topK),max=list[0]?.score||0;let sum=0;for(const x of list){x.w=Math.exp(Math.max(-25,x.score-max));sum+=x.w}let pick=r()*sum;for(const x of list){pick-=x.w;if(pick<=0)return x.index}return list[0]?.index??32}
 generate(prompt,{maxTokens=420,temperature=.7,topK=12,seed=42}={}){
  if(!this.ready)throw new Error("Локальная языковая модель ещё не обучена.");const input=enc.encode(String(prompt||"").slice(-1200)),r=rng(seed),logits=zeros(V),p=zeros(V);let state=zeros(H);
  const run=token=>{const next=zeros(H);for(let i=0;i<H;i++){let sum=this.bh[i]+this.Wx[i*V+token],off=i*H;for(let j=0;j<H;j++)sum+=this.Wh[off+j]*state[j];next[i]=Math.tanh(sum)}state=next;for(let v=0;v<V;v++){let sum=this.by[v],off=v*H;for(let j=0;j<H;j++)sum+=this.Wy[off+j]*state[j];logits[v]=sum}};
  for(const token of input)run(token);const out=[];let nl=0;for(let i=0;i<maxTokens;i++){softmax(logits,p);const token=this.sample(logits,temperature,topK,r);out.push(token);run(token);nl=token===10?nl+1:0;if(nl>=3&&i>70)break}
  return new TextDecoder().decode(new Uint8Array(out)).replace(/\u0000/g,"").replace(/[ \t]+\n/g,"\n").trim()
 }
}
export const SPACE_MAZ_TINYLM_INFO={name:"SpaceMAZ TinyLM",version:VERSION,architecture:"byte-level recurrent neural language model",hiddenSize:H,vocabularySize:V,sequenceLength:SEQ,parameters:H*V+H*H+V*H+H+V,pretrainedWeights:false,externalModelDownloads:false};
