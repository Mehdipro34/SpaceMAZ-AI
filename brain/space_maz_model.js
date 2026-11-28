// SpaceMAZ Neural Core 1.0 — first-party model trained in the browser.
const MODEL_VERSION = "1.0.0";
// It is a compact intent/language/retrieval model, not a general-purpose transformer LLM.
const INTENTS = ["greeting","web_search","math","explain","study_plan","business","memory","translate","summarize","general"];
const TRAINING = [
["greeting","ru","привет здравствуй добрый день доброе утро как дела давай поговорим"],
["greeting","ru","салам привет как тебя зовут рад познакомиться"],
["greeting","ru","поговори со мной давай общаться"],
["web_search","ru","найди в интернете свежие новости за сегодня что сейчас происходит"],
["web_search","ru","какой сегодня курс доллара к манату найди актуальные данные"],
["web_search","ru","поищи последние исследования и новые публикации"],
["web_search","ru","что произошло недавно в мире найди источники"],
["math","ru","посчитай 245 умножить на 18 сколько будет"],
["math","ru","реши математическое выражение 125 плюс 49 разделить на 2"],
["math","ru","вычисли процент и покажи формулу"],
["explain","ru","объясни простыми словами что такое фотосинтез приведи пример"],
["explain","ru","расскажи как работает интернет и разложи по шагам"],
["explain","ru","объясни сложную тему для школьника"],
["study_plan","ru","составь план подготовки к экзамену на месяц"],
["study_plan","ru","помоги выучить историю и повторять материал"],
["study_plan","ru","создай расписание обучения на неделю"],
["business","ru","помоги проверить бизнес идею рынок клиенты конкуренты риски"],
["business","ru","разбери стартап и составь бизнес модель"],
["business","ru","как проверить спрос на продукт без бюджета"],
["memory","ru","запомни что я изучаю историю и английский"],
["memory","ru","что ты помнишь обо мне покажи мою память"],
["memory","ru","забудь мою заметку про старую цель"],
["translate","ru","переведи этот текст на английский и объясни перевод"],
["translate","ru","как будет это предложение по азербайджански"],
["summarize","ru","сделай краткое содержание этого текста выдели главное"],
["summarize","ru","суммируй документ и перечисли ключевые идеи"],
["greeting","az","salam necəsən sabahın xeyir danışaq"],
["greeting","az","salam mənimlə söhbət et"],
["web_search","az","internetdə son xəbərləri tap bu gün nə baş verir"],
["web_search","az","bu gün dolların məzənnəsi nə qədərdir son məlumatları tap"],
["math","az","hesabla 245 vur 18 neçə edir"],
["math","az","riyazi məsələni həll et və nəticəni göstər"],
["explain","az","bunu sadə sözlərlə izah et nümunə göstər"],
["explain","az","necə işlədiyini addım addım başa sal"],
["study_plan","az","imtahana hazırlaşmaq üçün bir aylıq plan hazırla"],
["study_plan","az","tarix fənnini öyrənmək üçün cədvəl qur"],
["business","az","biznes ideyamı müştəri bazar rəqib və risklər üzrə təhlil et"],
["business","az","startap məhsulu üçün biznes modeli qur"],
["memory","az","yadda saxla mən tarix və ingilis dili öyrənirəm"],
["memory","az","mənim haqqımda nə xatırlayırsan"],
["translate","az","bu mətni ingilis dilinə tərcümə et"],
["summarize","az","bu mətni qısa xülasə et əsas fikirləri göstər"],
["greeting","en","hello hi good morning how are you lets talk"],
["greeting","en","hey there can we have a conversation"],
["web_search","en","search the web for the latest news today"],
["web_search","en","find current exchange rates and recent updates online"],
["math","en","calculate 245 multiplied by 18 show the answer"],
["math","en","solve this equation and explain each step"],
["explain","en","explain this concept in simple words with an example"],
["explain","en","teach me how it works step by step"],
["study_plan","en","make a study plan for my exam next month"],
["study_plan","en","create a weekly learning schedule"],
["business","en","analyze my business idea customers market competitors risks"],
["business","en","help me validate a startup idea without a budget"],
["memory","en","remember that I am studying history and English"],
["memory","en","what do you remember about me"],
["translate","en","translate this paragraph into English"],
["summarize","en","summarize this document and list key points"],
["greeting","tr","merhaba nasılsın günaydın konuşalım"],
["web_search","tr","internette bugünün son haberlerini ve güncel bilgileri bul"],
["math","tr","245 çarpı 18 kaç eder hesapla"],
["explain","tr","bunu basit kelimelerle açıkla ve örnek göster"],
["study_plan","tr","sınavım için bir aylık çalışma planı hazırla"],
["business","tr","iş fikrimi müşteriler pazar rakipler ve riskler açısından analiz et"],
["memory","tr","tarih ve İngilizce öğrendiğimi hatırla"],
["translate","tr","bu metni İngilizceye çevir"],
["summarize","tr","bu metni özetle ana fikirleri listele"],
["greeting","de","hallo guten morgen wie geht es dir lass uns reden"],
["web_search","de","suche die neuesten Nachrichten von heute im Internet"],
["math","de","rechne 245 mal 18 und zeige das Ergebnis"],
["explain","de","erkläre das einfach und zeige ein beispiel"],
["study_plan","de","erstelle einen Lernplan für meine Prüfung"],
["business","de","analysiere meine Geschäftsidee Kunden Markt und Risiken"],
["memory","de","merke dir dass ich Geschichte lerne"],
["translate","de","übersetze diesen Text ins Englische"],
["summarize","de","fasse dieses Dokument zusammen und nenne die wichtigsten Punkte"],
["greeting","fr","bonjour salut comment ça va parlons ensemble"],
["web_search","fr","cherche les dernières nouvelles et informations actuelles"],
["math","fr","calcule 245 multiplié par 18"],
["explain","fr","explique cela avec des mots simples et un exemple"],
["study_plan","fr","prépare un plan d'étude pour mon examen"],
["business","fr","analyse mon idée commerciale les clients le marché et les risques"],
["memory","fr","souviens toi que j'étudie l'histoire"],
["translate","fr","traduis ce texte en anglais"],
["summarize","fr","résume ce document et liste les idées principales"],
["greeting","es","hola buenos días cómo estás hablemos"],
["web_search","es","busca las últimas noticias de hoy en internet"],
["math","es","calcula 245 multiplicado por 18"],
["explain","es","explícalo con palabras sencillas y dame un ejemplo"],
["study_plan","es","crea un plan de estudio para mi examen"],
["business","es","analiza mi idea de negocio clientes mercado y riesgos"],
["memory","es","recuerda que estudio historia"],
["translate","es","traduce este texto al inglés"],
["summarize","es","resume este documento y enumera las ideas clave"],
["greeting","pt","olá bom dia como você está vamos conversar"],
["web_search","pt","pesquise as últimas notícias de hoje na internet"],
["math","pt","calcule 245 vezes 18 e mostre o resultado"],
["explain","pt","explique isso de forma simples e dê um exemplo"],
["study_plan","pt","crie um plano de estudos para minha prova"],
["business","pt","analise minha ideia de negócio clientes mercado e riscos"],
["memory","pt","lembre que estou estudando história"],
["translate","pt","traduza este texto para inglês"],
["summarize","pt","resuma este documento e liste as ideias principais"],
["greeting","it","ciao buongiorno come stai parliamo"],
["web_search","it","cerca le ultime notizie di oggi su internet"],
["math","it","calcola 245 per 18 e mostra il risultato"],
["explain","it","spiegalo con parole semplici e fai un esempio"],
["study_plan","it","crea un piano di studio per il mio esame"],
["business","it","analizza la mia idea di business clienti mercato e rischi"],
["memory","it","ricorda che studio storia"],
["translate","it","traduci questo testo in inglese"],
["summarize","it","riassumi questo documento ed elenca le idee principali"],
["greeting","ar","مرحبا صباح الخير كيف حالك لنتحدث"],
["web_search","ar","ابحث عن آخر أخبار اليوم والمعلومات الحالية على الإنترنت"],
["math","ar","احسب 245 مضروبا في 18"],
["explain","ar","اشرح هذا بكلمات بسيطة وأعطني مثالا"],
["study_plan","ar","أنشئ خطة دراسة خطوة بخطوة لامتحاني"],
["business","ar","حلل فكرة عملي والعملاء والسوق والمنافسين والمخاطر"],
["memory","ar","تذكر أنني أدرس التاريخ واللغة الإنجليزية"],
["translate","ar","ترجم هذا النص إلى الإنجليزية"],
["summarize","ar","لخص هذا النص وحدد الأفكار الرئيسية"],
["greeting","hi","नमस्ते सुप्रभात आप कैसे हैं चलो बात करते हैं"],
["web_search","hi","आज की ताज़ा खबरें इंटरनेट पर खोजें"],
["math","hi","245 गुणा 18 की गणना करें"],
["explain","hi","इसे आसान शब्दों में समझाइए और उदाहरण दीजिए"],
["study_plan","hi","मेरी परीक्षा के लिए अध्ययन योजना बनाएं"],
["business","hi","मेरे व्यावसायिक विचार का विश्लेषण करें"],
["memory","hi","याद रखें कि मैं इतिहास पढ़ रहा हूं"],
["translate","hi","इस पाठ का अंग्रेजी में अनुवाद करें"],
["summarize","hi","इस पाठ का सारांश और मुख्य विचार बताएं"],
["greeting","zh","你好 早上好 你好吗 我们聊一聊"],
["web_search","zh","搜索今天的最新新闻和当前信息"],
["math","zh","计算 245 乘以 18"],
["explain","zh","请用简单的话解释这个概念并举例"],
["study_plan","zh","为我的考试制定学习计划"],
["business","zh","分析我的商业创意客户市场竞争对手和风险"],
["memory","zh","记住我正在学习历史和英语"],
["translate","zh","把这段文字翻译成英文"],
["summarize","zh","总结这份文件并列出要点"],
["greeting","ja","こんにちは おはよう 元気ですか 話しましょう"],
["web_search","ja","今日の最新ニュースをインターネットで検索して"],
["math","ja","245かける18を計算して"],
["explain","ja","これを簡単な言葉で説明して例を示してください"],
["study_plan","ja","試験に向けた学習計画を作成して"],
["business","ja","ビジネスアイデアの顧客市場競合とリスクを分析して"],
["memory","ja","歴史と英語を勉強していることを覚えて"],
["translate","ja","この文章を英語に翻訳してください"],
["summarize","ja","この文書を要約して主なポイントを挙げて"],
["greeting","ko","안녕하세요 좋은 아침이에요 잘 지내세요 이야기해요"],
["web_search","ko","오늘의 최신 뉴스와 현재 정보를 인터넷에서 검색해 주세요"],
["math","ko","245 곱하기 18을 계산해 주세요"],
["explain","ko","이것을 쉬운 말로 설명하고 예를 들어 주세요"],
["study_plan","ko","시험을 위한 학습 계획을 만들어 주세요"],
["business","ko","사업 아이디어의 고객 시장 경쟁자와 위험을 분석해 주세요"],
["memory","ko","내가 역사를 공부하고 있다는 것을 기억해 주세요"],
["translate","ko","이 텍스트를 영어로 번역해 주세요"],
["summarize","ko","이 문서를 요약하고 핵심 내용을 알려 주세요"],
["greeting","id","halo selamat pagi apa kabar mari berbicara"],
["web_search","id","cari berita terbaru hari ini di internet"],
["math","id","hitung 245 dikalikan 18 dan tampilkan hasilnya"],
["explain","id","jelaskan dengan kata sederhana dan berikan contoh"],
["study_plan","id","buat rencana belajar untuk ujian saya"],
["business","id","analisis ide bisnis saya pelanggan pasar dan risiko"],
["memory","id","ingat bahwa saya sedang belajar sejarah"],
["translate","id","terjemahkan teks ini ke bahasa Inggris"],
["summarize","id","ringkas dokumen ini dan tuliskan gagasan utama"]
];

const SCRIPT_LANGUAGE = [
["zh",/[\u3400-\u4dbf\u4e00-\u9fff]/u],["ja",/[\u3040-\u30ff]/u],["ko",/[\uac00-\ud7af]/u],["ar",/[\u0600-\u06ff]/u],["hi",/[\u0900-\u097f]/u],["ru",/[а-яё]/iu]
];
const WORDS={
az:["salam","necəsən","mən","sən","üçün","bugün","necə","haqqında","izah","tap","məlumat","tarix","ingilis","yadda"],
tr:["merhaba","nasılsın","bugün","için","nasıl","hakkında","açıkla","ara","bilgi","tarih"],
de:["hallo","und","ist","wie","warum","heute","bitte","erkläre","suche","geschäft"],
fr:["bonjour","comment","pourquoi","aujourd","merci","explique","cherche","résume","marché"],
es:["hola","cómo","hoy","para","explica","busca","resumen","negocio","mercado"],
pt:["olá","você","hoje","para","explique","pesquise","resumo","negócio","mercado"],
it:["ciao","come","oggi","perché","spiega","cerca","riassumi","mercato"],
id:["halo","bagaimana","hari","untuk","jelaskan","cari","ringkas","bisnis"],
en:["the","and","what","how","today","please","explain","search","business","translate"]
};
const STOP=new Set("the and for with from that this what when where which who why you your are was were have has had a an to of in on at by is it as be can could please explain tell show about today latest current news search web find internet и в во на не что это как для мне ты я он она мы они от до из по с за а но или при уже так же и чтобы менин və bir bu üçün mən sən necə hansı deyil haqqında izah bugün салам".split(/\s+/));
const SIZE=256,HIDDEN=32;
const ACTIVATIONS=()=>0;
const stableHash=(text,seed=2166136261)=>{let h=seed;for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0};
function vectorize(text){
 const s=String(text||"").toLocaleLowerCase().normalize("NFKC");
 const tokens=s.match(/[\p{L}\p{N}]+/gu)||[];
 const counts=new Float32Array(SIZE);
 for(const token of tokens){
  if(token.length<2)continue;
  const words=["w:"+token];
  const padded="^"+token+"$";
  for(let n=2;n<=4;n++)for(let i=0;i+n<=padded.length;i++)words.push("c:"+padded.slice(i,i+n));
  for(const feature of words){const hash=stableHash(feature);const index=hash%SIZE;counts[index]+=(hash&0x80000000)?-.6:1;}
 }
 const norm=Math.sqrt(counts.reduce((a,b)=>a+b*b,0))||1;
 for(let i=0;i<SIZE;i++)counts[i]/=norm;
 return counts;
}
function mulberry32(seed){return function(){let t=seed+=0x6D2B79F5;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}}
function softmax(z){const max=Math.max(...z);const ex=z.map(x=>Math.exp(Math.max(-30,x-max)));const sum=ex.reduce((a,b)=>a+b,0)||1;return ex.map(x=>x/sum)}
export class SpaceMazModel{
 constructor(){this.version="SpaceMAZ-Neural-1.0";this.labels=INTENTS.slice();this.weights=null;this.examples=TRAINING.slice();this.trained=false;}
 train(extra=[]){
  const rows=[...this.examples,...extra.filter(x=>x&&typeof x.text==="string"&&INTENTS.includes(x.intent)).map(x=>[x.intent,x.lang||"auto",x.text])];
  const X=rows.map(x=>vectorize(x[2]));const Y=rows.map(x=>this.labels.indexOf(x[0])).filter(x=>x>=0);
  const rng=mulberry32(424242);
  const W1=new Float32Array(SIZE*HIDDEN),b1=new Float32Array(HIDDEN),W2=new Float32Array(HIDDEN*this.labels.length),b2=new Float32Array(this.labels.length);
  for(let i=0;i<W1.length;i++)W1[i]=(rng()-.5)*.08;
  for(let i=0;i<W2.length;i++)W2[i]=(rng()-.5)*.08;
  let step=0;
  const m1=new Float32Array(W1.length),v1=new Float32Array(W1.length),m2=new Float32Array(W2.length),v2=new Float32Array(W2.length),mb1=new Float32Array(b1.length),vb1=new Float32Array(b1.length),mb2=new Float32Array(b2.length),vb2=new Float32Array(b2.length);
  const adam=(params,grad,m,v,lr)=>{
   for(let i=0;i<params.length;i++){m[i]=.9*m[i]+.1*grad[i];v[i]=.999*v[i]+.001*grad[i]*grad[i];params[i]-=lr*(m[i]/(1-Math.pow(.9,step)))/(Math.sqrt(v[i]/(1-Math.pow(.999,step)))+1e-8);}
  };
  const epochs=34;
  for(let epoch=0;epoch<epochs;epoch++){
   const order=Array.from({length:rows.length},(_,i)=>i);
   for(let i=order.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[order[i],order[j]]=[order[j],order[i]];}
   const gW1=new Float32Array(W1.length),gW2=new Float32Array(W2.length),gb1=new Float32Array(b1.length),gb2=new Float32Array(b2.length);
   for(const index of order){
    const x=X[index],target=Y[index],hidden=new Float32Array(HIDDEN);
    for(let h=0;h<HIDDEN;h++){let sum=b1[h],off=h*SIZE;for(let k=0;k<SIZE;k++)sum+=W1[off+k]*x[k];hidden[h]=Math.tanh(sum);}
    const logits=new Array(this.labels.length);
    for(let c=0;c<this.labels.length;c++){let sum=b2[c],off=c*HIDDEN;for(let h=0;h<HIDDEN;h++)sum+=W2[off+h]*hidden[h];logits[c]=sum;}
    const probs=softmax(logits),dOut=probs;dOut[target]-=1;
    const dHidden=new Float32Array(HIDDEN);
    for(let c=0;c<this.labels.length;c++){gb2[c]+=dOut[c];for(let h=0;h<HIDDEN;h++){gW2[c*HIDDEN+h]+=dOut[c]*hidden[h];dHidden[h]+=W2[c*HIDDEN+h]*dOut[c];}}
    for(let h=0;h<HIDDEN;h++){const d=dHidden[h]*(1-hidden[h]*hidden[h]);gb1[h]+=d;const off=h*SIZE;for(let k=0;k<SIZE;k++)gW1[off+k]+=d*x[k];}
   }
   step++;const lr=.018/Math.sqrt(1+epoch*.06),scale=1/rows.length;
   for(let i=0;i<gW1.length;i++)gW1[i]*=scale;for(let i=0;i<gW2.length;i++)gW2[i]*=scale;
   for(let i=0;i<gb1.length;i++)gb1[i]*=scale;for(let i=0;i<gb2.length;i++)gb2[i]*=scale;
   adam(W1,gW1,m1,v1,lr);adam(W2,gW2,m2,v2,lr);adam(b1,gb1,mb1,vb1,lr);adam(b2,gb2,mb2,vb2,lr);
  }
  this.weights={W1:Array.from(W1),b1:Array.from(b1),W2:Array.from(W2),b2:Array.from(b2),examples:rows.length,epochs,updatedAt:new Date().toISOString()};
  this.trained=true;
  return {examples:rows.length,epochs,intents:this.labels.length,parameters:W1.length+W2.length+b1.length+b2.length};
 }
 load(weights){if(!weights||!Array.isArray(weights.W1)||!Array.isArray(weights.W2)||weights.W1.length!==SIZE*HIDDEN||weights.W2.length!==HIDDEN*this.labels.length)return false;this.weights=weights;this.trained=true;return true;}
 predict(text){
  if(!this.trained)this.train();
  const x=vectorize(text),{W1,b1,W2,b2}=this.weights,hidden=new Float32Array(HIDDEN);
  for(let h=0;h<HIDDEN;h++){let sum=b1[h],off=h*SIZE;for(let k=0;k<SIZE;k++)sum+=W1[off+k]*x[k];hidden[h]=Math.tanh(sum);}
  const logits=this.labels.map((_,c)=>{let sum=b2[c],off=c*HIDDEN;for(let h=0;h<HIDDEN;h++)sum+=W2[off+h]*hidden[h];return sum;});
  const p=softmax(logits),best=p.indexOf(Math.max(...p));
  return {intent:this.labels[best],confidence:p[best],scores:this.labels.map((label,i)=>({intent:label,confidence:p[i]})).sort((a,b)=>b.confidence-a.confidence)};
 }
 detectLanguage(text,preferred="auto"){
  if(preferred&&preferred!=="auto")return preferred;
  const s=String(text||"");
  for(const [lang,re] of SCRIPT_LANGUAGE)if(re.test(s))return lang;
  const words=s.toLowerCase().match(/[\p{L}\p{N}]+/gu)||[];
  const scored=Object.entries(WORDS).map(([lang,items])=>({lang,score:words.reduce((n,w)=>n+(items.includes(w)?1:0),0)})).sort((a,b)=>b.score-a.score);
  return scored[0]?.score>0?scored[0].lang:"en";
 }
 retrieve(query,records=[],limit=5){
  const terms=(String(query).toLowerCase().match(/[\p{L}\p{N}]{2,}/gu)||[]).filter(x=>!STOP.has(x));
  if(!terms.length)return [];
  const docs=records.map(item=>{
   const title=(item.title+" "+(item.title_ru||"")).toLowerCase(),tags=(item.tags||[]).join(" ").toLowerCase(),body=((item.summary||"")+" "+(item.key_ideas||[]).join(" ")+" "+(item.use_in_ai||"")).toLowerCase();
   let score=0;for(const term of terms){if(title.includes(term))score+=6;if(tags.includes(term))score+=3;if(body.includes(term))score+=1.2;}
   const coverage=terms.filter(term=>(title+" "+tags+" "+body).includes(term)).length/terms.length;
   score*=.6+.4*coverage;
   return {item,score,coverage};
  }).filter(x=>x.score>.5).sort((a,b)=>b.score-a.score);
  return docs.slice(0,limit).map(x=>({...x.item,_score:x.score,_coverage:x.coverage}));
 }
 calculate(expression){
  const s=String(expression||"").replace(/,/g,".").replace(/\s+/g,"");
  const tokens=s.match(/\d+(?:\.\d+)?|[()+\-*/%^]/g);
  if(!tokens||tokens.join("")!==s)return null;
  let i=0;
  const primary=()=>{const t=tokens[i++];if(t==="("){const n=add();if(tokens[i++]!==")")throw 0;return n;}if(t==="-")return -primary();if(t==="+")return primary();const n=Number(t);if(!Number.isFinite(n))throw 0;return n;};
  const power=()=>{let n=primary();if(tokens[i]==="^"){i++;n=Math.pow(n,power());}return n;};
  const mul=()=>{let n=power();while(["*","/","%"].includes(tokens[i])){const op=tokens[i++],b=power();if((op==="/"||op==="%")&&b===0)throw 0;n=op==="*"?n*b:op==="/"?n/b:n%b;}return n;};
  const add=()=>{let n=mul();while(tokens[i]==="+"||tokens[i]==="-"){const op=tokens[i++],b=mul();n=op==="+"?n+b:n-b;}return n;};
  try{const n=add();return i===tokens.length&&Number.isFinite(n)&&Math.abs(n)<1e100?n:null;}catch{return null;}
 }
 classify(text,preferredLang="auto"){
  const prediction=this.predict(text),lang=this.detectLanguage(text,preferredLang);
  const q=String(text||"").toLowerCase();
  let intent=prediction.intent;
  if(/запомни|забудь|что ты помнишь|remember|forget|yadda saxla|yaddaş|hatırla|merke dir|souviens.toi|recuerda|lembre|ricorda|تذكر|याद रखें|记住|覚えて|기억해/i.test(q))intent="memory";
  else if(/сегодня|сейчас|последн|новост|курс|актуальн|today|latest|current|news|exchange rate|bugün|son xəb|aktual|heute|neueste|aujourd'hui|hoy|últimas noticias|hoje|oggi|今日|最新|최신|اليوم|आज/i.test(q))intent="web_search";
  else if(/посчитай|вычисли|калькулятор|умножить|разделить|плюс|минус|calculate|compute|multiply|divided by|hesabla|riyazi|calcule|calcula|rechne|計算|계산|احسب/i.test(q)||/^\s*\/(math|calc|счёт)\b/i.test(q))intent="math";
  else if(/переведи|перевод|translate|translation|tərcümə et|çevir|übersetze|traduis|traduce|traduza|traduci|ترجم|अनुवाद|翻译|翻訳|번역/i.test(q))intent="translate";
  else if(/кратко|суммируй|резюме|summary|summarize|summarise|xülasə|özet|zusammenfassen|résume|resume|resumen|resuma|riassumi|لخص|सारांश|总结|要約|요약/i.test(q))intent="summarize";
  else if(/план|расписание|подготов|study plan|schedule|plan my|tədris plan|çalışma planı|lernplan|plan d'étude|plan de estudio|plano de estudos|piano di studio|خطة|योजना|学习计划|学習計画|학습 계획/i.test(q))intent="study_plan";
  else if(/бизнес|стартап|бизнес.?иде|business|startup|market research|biznes|iş fikri|geschäftsidee|idée commerciale|idea de negocio|ideia de negócio|idea imprenditoriale|مشروع|व्यवसाय|商业创意|ビジネス|사업 아이디어/i.test(q))intent="business";
  return {...prediction,intent,language:lang};
 }
}
export const SPACE_MAZ_LANGUAGE_CODES=["ru","az","en","tr","de","fr","es","pt","it","ar","hi","zh","ja","ko","id"];
export const SPACE_MAZ_MODEL_INFO={name:"SpaceMAZ Neural Core",version:MODEL_VERSION,kind:"small supervised intent neural network",downloadsWeights:false,parameters:SIZE*HIDDEN+HIDDEN*thisLabels()+HIDDEN+thisLabels(),languages:SPACE_MAZ_LANGUAGE_CODES};
function thisLabels(){return INTENTS.length}
export const SPACE_MAZ_EXAMPLE_COUNT=TRAINING.length;
