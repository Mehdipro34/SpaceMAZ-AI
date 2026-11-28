import { SpaceMazTinyLM } from "../../brain/space_maz_tinylm.js";

const model=new SpaceMazTinyLM();
const jobs=new Map();
self.onmessage=async(event)=>{
 const msg=event.data||{};
 const id=msg.id;
 try{
  if(msg.type==="load"){
   const loaded=model.load(msg.weights);
   self.postMessage({id,type:"loaded",loaded,steps:model.trainingSteps,parameters:model.parameterCount});
   return;
  }
  if(msg.type==="train"){
   const result=await model.train(msg.corpus||"",{
    steps:Math.max(100,Math.min(12000,Number(msg.steps)||1800)),
    onProgress:progress=>self.postMessage({id,type:"progress",progress})
   });
   const weights=model.export();
   self.postMessage({id,type:"trained",result,weights});
   return;
  }
  if(msg.type==="generate"){
   if(!model.ready)throw new Error("Модель ещё не обучена на локальном корпусе.");
   const text=model.generate(msg.prompt||"",{
    maxTokens:Math.max(80,Math.min(900,Number(msg.maxTokens)||420)),
    temperature:Math.max(.2,Math.min(1.2,Number(msg.temperature)||.7)),
    topK:Math.max(2,Math.min(32,Number(msg.topK)||12)),
    seed:Number(msg.seed)||42
   });
   self.postMessage({id,type:"generated",text});
   return;
  }
  if(msg.type==="status"){
   self.postMessage({id,type:"status",ready:model.ready,steps:model.trainingSteps,parameters:model.parameterCount});
   return;
  }
  throw new Error("Неизвестная команда локальной модели.");
 }catch(error){
  self.postMessage({id,type:"error",error:String(error?.message||error)});
 }
};
