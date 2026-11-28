// SpaceMAZ Core: a compact first-party, locally trained intent and retrieval model. No pretrained model weights or external AI SDKs.
const MODEL_VERSION = "space-maz-core-1.0";
const TRAINING = [
["greeting","ru","привет доброе утро как дела здравствуй салам"],
["greeting","ru","привет как тебя зовут давай поговорим"],
["greeting","az","salam necəsən sabahın xeyir danışaq"],
["greeting","az","salam necəsən mənə kömək edə bilərsən"],
["greeting","en","hello hi good morning how are you lets talk"],
["greeting","en","hey there how is it going can we chat"],
["greeting","tr","merhaba nasılsın günaydın konuşalım"],
["greeting","tr","selam nasılsın benimle sohbet et"],
["greeting","de","hallo guten morgen wie geht es dir lass uns reden"],
["greeting","de","hi wie läuft es können wir sprechen"],
["greeting","fr","bonjour salut comment ça va parlons ensemble"],
["greeting","fr","salut comment vas tu peux tu discuter avec moi"],
["greeting","es","hola buenos días cómo estás hablemos"],
["greeting","es","buenas qué tal podemos conversar"],
["greeting","pt","olá bom dia como você está vamos conversar"],
["greeting","pt","oi tudo bem vamos falar"],
["greeting","it","ciao buongiorno come stai parliamo"],
["greeting","it","salve come va possiamo parlare"],
["greeting","ar","مرحبا صباح الخير كيف حالك لنتحدث"],
["greeting","ar","أهلا كيف يمكننا التحدث"],
["greeting","hi","नमस्ते सुप्रभात आप कैसे हैं चलो बात करते हैं"],
["greeting","hi","हैलो क्या हम बात कर सकते हैं"],
["greeting","zh","你好 早上好 你好吗 我们聊一聊"],
["greeting","zh","嗨 我们可以聊天吗"],
["greeting","ja","こんにちは おはよう 元気ですか 話しましょう"],
["greeting","ja","やあ 一緒に話せますか"],
["greeting","ko","안녕하세요 좋은 아침이에요 잘 지내세요 이야기해요"],
["greeting","ko","안녕 우리 이야기할까요"],
["greeting","id","halo selamat pagi apa kabar mari berbicara"],
["greeting","id","hai bisakah kita mengobrol"],
["greeting","general","привет здравствуй hello salam merhaba bonjour hola"],
["explain","ru","объясни простыми словами что это значит расскажи как работает"],
["explain","ru","мне нужна понятная инструкция с примером и объяснением"],
["explain","az","bunu sadə sözlərlə izah et necə işlədiyini göstər"],
["explain","az","mənə nümunə ilə addım addım başa sal"],
["explain","en","explain this in simple words and show me an example"],
["explain","en","teach me how it works step by step"],
["explain","tr","bunu basit kelimelerle açıkla ve örnek göster"],
["explain","tr","nasıl çalıştığını adım adım öğret"],
["explain","de","erkläre das einfach und zeige ein beispiel"],
["explain","de","erkläre schritt für schritt wie es funktioniert"],
["explain","fr","explique cela avec des mots simples et un exemple"],
["explain","fr","montre moi étape par étape comment cela fonctionne"],
["explain","es","explícalo con palabras sencillas y dame un ejemplo"],
["explain","es","enséñame paso a paso cómo funciona"],
["explain","pt","explique isso de forma simples e dê um exemplo"],
["explain","pt","mostre passo a passo como funciona"],
["explain","it","spiegalo con parole semplici e fai un esempio"],
["explain","it","insegnami passo dopo passo come funziona"],
["explain","ar","اشرح هذا بكلمات بسيطة وأعطني مثالا"],
["explain","ar","علمني خطوة بخطوة كيف يعمل"],
["explain","hi","इसे आसान शब्दों में समझाइए और उदाहरण दीजिए"],
["explain","hi","मुझे चरण दर चरण सिखाइए"],
["explain","zh","请用简单的话解释这个概念并举例"],
["explain","zh","一步一步教我它是如何工作的"],
["explain","ja","これを簡単な言葉で説明して例を示してください"],
["explain","ja","仕組みを段階的に教えてください"],
["explain","ko","이것을 쉬운 말로 설명하고 예를 들어 주세요"],
["explain","ko","작동 방식을 단계별로 알려 주세요"],
["explain","id","jelaskan dengan kata sederhana dan berikan contoh"],
["explain","id","ajari saya langkah demi langkah cara kerjanya"],
["search","ru","найди в интернете последние новости за сегодня что сейчас происходит"],
["search","ru","какой сегодня курс доллара и что изменилось недавно"],
["search","az","internetdə son xəbərləri tap bu gün nə baş verir"],
["search","az","bu gün dolların məzənnəsi nə qədərdir son məlumatları tap"],
["search","en","search the web for the latest news today and current information"],
["search","en","find the current exchange rate and recent updates online"],
["search","tr","internette bugünün son haberlerini ve güncel bilgileri bul"],
["search","tr","güncel dolar kurunu ve son gelişmeleri ara"],
["search","de","suche die neuesten Nachrichten von heute und aktuelle Informationen"],
["search","de","finde den aktuellen Wechselkurs und neue Meldungen im Internet"],
["search","fr","cherche les dernières nouvelles du jour et les informations actuelles"],
["search","fr","trouve le taux de change actuel sur internet"],
["search","es","busca las últimas noticias de hoy e información actual en internet"],
["search","es","encuentra el tipo de cambio actual en la web"],
["search","pt","pesquise as últimas notícias de hoje e informações atuais na internet"],
["search","pt","encontre a cotação atual na internet"],
["search","it","cerca le ultime notizie di oggi e informazioni aggiornate online"],
["search","it","trova il tasso di cambio attuale sul web"],
["search","ar","ابحث عن آخر أخبار اليوم والمعلومات الحالية على الإنترنت"],
["search","ar","ابحث عن سعر الصرف الحالي"],
["search","hi","आज की ताज़ा खबरें और वर्तमान जानकारी इंटरनेट पर खोजें"],
["search","hi","आज की विनिमय दर खोजें"],
["search","zh","搜索今天的最新新闻和当前信息"],
["search","zh","在网上查找当前汇率和最新动态"],
["search","ja","今日の最新ニュースと現在の情報をインターネットで検索して"],
["search","ja","現在の為替レートをウェブで調べて"],
["search","ko","오늘의 최신 뉴스와 현재 정보를 인터넷에서 검색해 주세요"],
["search","ko","현재 환율을 인터넷에서 찾아 주세요"],
["search","id","cari berita terbaru hari ini dan informasi terkini di internet"],
["search","id","temukan nilai tukar saat ini di web"],
["math","ru","посчитай сколько будет 245 умножить на 18 и объясни"],
["math","ru","реши пример 125 плюс 49 разделить на 2"],
["math","az","hesabla 245 vur 18 neçə edir"],
["math","az","bu riyazi məsələni həll et 125 üstəgəl 49"],
["math","en","calculate 245 multiplied by 18 and show the result"],
["math","en","solve this math expression 125 plus 49 divided by 2"],
["math","tr","245 çarpı 18 kaç eder hesapla"],
["math","tr","bu matematik işlemini çöz 125 artı 49"],
["math","de","rechne 245 mal 18 und zeige das Ergebnis"],
["math","de","löse den mathematischen Ausdruck 125 plus 49"],
["math","fr","calcule 245 multiplié par 18 et montre le résultat"],
["math","fr","résous cette opération mathématique 125 plus 49"],
["math","es","calcula 245 multiplicado por 18 y muestra el resultado"],
["math","es","resuelve esta operación matemática 125 más 49"],
["math","pt","calcule 245 vezes 18 e mostre o resultado"],
["math","pt","resolva esta expressão matemática 125 mais 49"],
["math","it","calcola 245 per 18 e mostra il risultato"],
["math","it","risolvi questa espressione matematica 125 più 49"],
["math","ar","احسب 245 مضروبا في 18 وأظهر النتيجة"],
["math","ar","حل هذه العملية الحسابية 125 زائد 49"],
["math","hi","245 गुणा 18 की गणना करें और परिणाम दिखाएं"],
["math","hi","125 और 49 का गणितीय हल निकालें"],
["math","zh","计算 245 乘以 18 并显示结果"],
["math","zh","求解数学表达式 125 加 49"],
["math","ja","245かける18を計算して結果を表示して"],
["math","ja","125足す49の式を解いて"],
["math","ko","245 곱하기 18을 계산하고 결과를 보여 주세요"],
["math","ko","125 더하기 49의 수학 문제를 풀어 주세요"],
["math","id","hitung 245 dikalikan 18 dan tampilkan hasilnya"],
["math","id","selesaikan operasi matematika 125 ditambah 49"],
["plan","ru","составь план подготовки к экзамену на месяц по шагам"],
["plan","az","imtahana hazırlaşmaq üçün bir aylıq addım addım plan hazırla"],
["plan","en","make a step by step study plan for my exam next month"],
["plan","tr","gelecek ayki sınavım için adım adım çalışma planı hazırla"],
["plan","de","erstelle einen schrittweisen Lernplan für meine Prüfung"],
["plan","fr","prépare un plan d'étude étape par étape pour mon examen"],
["plan","es","crea un plan de estudio paso a paso para mi examen"],
["plan","pt","crie um plano de estudos passo a passo para minha prova"],
["plan","it","crea un piano di studio passo dopo passo per il mio esame"],
["plan","ar","أنشئ خطة دراسة خطوة بخطوة لامتحاني"],
["plan","hi","मेरी परीक्षा के लिए चरणबद्ध अध्ययन योजना बनाएं"],
["plan","zh","为我的考试制定循序渐进的学习计划"],
["plan","ja","試験に向けた段階的な学習計画を作成して"],
["plan","ko","시험을 위한 단계별 학습 계획을 만들어 주세요"],
["plan","id","buat rencana belajar langkah demi langkah untuk ujian saya"],
["business","ru","помоги проверить бизнес идею рынок клиенты конкуренты риски"],
["business","az","biznes ideyamı müştəri bazar rəqib və risklər üzrə təhlil et"],
["business","en","analyze my business idea customers market competitors and risks"],
["business","tr","iş fikrimi müşteriler pazar rakipler ve riskler açısından analiz et"],
["business","de","analysiere meine Geschäftsidee Kunden Markt Wettbewerb und Risiken"],
["business","fr","analyse mon idée commerciale les clients le marché les concurrents et les risques"],
["business","es","analiza mi idea de negocio clientes mercado competidores y riesgos"],
["business","pt","analise minha ideia de negócio clientes mercado concorrentes e riscos"],
["business","it","analizza la mia idea imprenditoriale clienti mercato concorrenti e rischi"],
["business","ar","حلل فكرة عملي والعملاء والسوق والمنافسين والمخاطر"],
["business","hi","मेरे व्यावसायिक विचार ग्राहक बाजार प्रतिस्पर्धियों और जोखिमों का विश्लेषण करें"],
["business","zh","分析我的商业创意客户市场竞争对手和风险"],
["business","ja","ビジネスアイデアの顧客市場競合とリスクを分析して"],
["business","ko","사업 아이디어의 고객 시장 경쟁자와 위험을 분석해 주세요"],
["business","id","analisis ide bisnis saya pelanggan pasar pesaing dan risiko"],
["memory","ru","запомни что я изучаю историю и английский язык что ты помнишь обо мне"],
["memory","az","yadda saxla mən tarix və ingilis dili öyrənirəm"],
["memory","en","remember that I am studying history and English what do you remember about me"],
["memory","tr","tarih ve İngilizce öğrendiğimi hatırla"],
["memory","de","merke dir dass ich Geschichte und Englisch lerne"],
["memory","fr","souviens toi que j'étudie l'histoire et l'anglais"],
["memory","es","recuerda que estudio historia e inglés"],
["memory","pt","lembre que estudo história e inglês"],
["memory","it","ricorda che studio storia e inglese"],
["memory","ar","تذكر أنني أدرس التاريخ واللغة الإنجليزية"],
["memory","hi","याद रखें कि मैं इतिहास और अंग्रेजी पढ़ रहा हूं"],
["memory","zh","记住我正在学习历史和英语"],
["memory","ja","歴史と英語を勉強していることを覚えて"],
["memory","ko","내가 역사와 영어를 공부하고 있다는 것을 기억해 주세요"],
["memory","id","ingat bahwa saya sedang belajar sejarah dan bahasa Inggris"],
["translate","ru","переведи этот текст на английский и объясни перевод"],
["translate","az","bu mətni ingilis dilinə tərcümə et"],
["translate","en","translate this text into English and explain the translation"],
["translate","tr","bu metni İngilizceye çevir"],
["translate","de","übersetze diesen Text ins Englische"],
["translate","fr","traduis ce texte en anglais"],
["translate","es","traduce este texto al inglés"],
["translate","pt","traduza este texto para o inglês"],
["translate","it","traduci questo testo in inglese"],
["translate","ar","ترجم هذا النص إلى الإنجليزية"],
["translate","hi","इस पाठ का अंग्रेजी में अनुवाद करें"],
["translate","zh","把这段文字翻译成英文"],
["translate","ja","この文章を英語に翻訳してください"],
["translate","ko","이 텍스트를 영어로 번역해 주세요"],
["translate","id","terjemahkan teks ini ke bahasa Inggris"]
];
const LANGUAGE_WORDS = {
ru:["и","в","не","что","как","это","для","на","мне","объясни","почему","сегодня"],
az:["və","bir","bu","üçün","mən","sən","necə","hansı","deyil","haqqında","izah","bugün"],
en:["the","and","is","are","what","how","why","today","please","explain","about"],
tr:["ve","bir","bu","için","nasıl","neden","bugün","lütfen","hakkında","açıkla"],
de:["und","der","die","das","ist","wie","warum","heute","bitte","erkläre"],
fr:["le","la","les","et","est","comment","pourquoi","aujourd","merci","explique"],
es:["el","la","los","las","y","es","cómo","porqué","hoy","explica"],
pt:["o","a","os","as","e","é","como","porque","hoje","explique"],
it:["il","lo","la","gli","e","è","come","perché","oggi","spiega"],
ar:["في","من","على","هذا","كيف","لماذا","اليوم","اشرح","مرحبا"],
hi:["और","यह","है","कैसे","क्यों","आज","कृपया","समझाइए"],
zh:["的","是","什么","如何","为什么","今天","请","你好"],
ja:["です","ます","これ","なぜ","今日","説明","お願い","こんにちは"],
ko:["이","그","무엇","어떻게","오늘","왜","설명","안녕하세요"],
id:["dan","yang","ini","untuk","bagaimana","mengapa","hari","jelaskan","tolong"]
};
const STOP = new Set(("the and for with from that this what when where which who why how you your are was were have has had a an to of in on at by is it as be can could please explain tell show about today latest current news search web find internet the dan yang ini itu untuk dengan dari adalah dan bahwa yang و في من على هذا الذي كيف ما هل".split(/\s+/)));
const tokenize = (text) => String(text || "").toLocaleLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
const makeFeatures = (text) => {
  const words = tokenize(text).filter(w => w.length > 1);
  const features = new Set(words.map(w => "w:" + w));
  const compact = String(text || "").toLocaleLowerCase().replace(/\s+/g," ").trim();
  for (const part of words) {
    const chars = " " + part + " ";
    for (let n = 2; n <= 4; n++) for (let i = 0; i <= chars.length - n; i++) features.add("c:" + chars.slice(i,i+n));
  }
  if (compact.length > 4) for (let n = 2; n <= 4; n++) for (let i = 0; i <= compact.length-n; i++) if (!/\s/.test(compact.slice(i,i+n))) features.add("g:" + compact.slice(i,i+n));
  return [...features].slice(0, 900);
};
const clamp = (value,min,max)=>Math.max(min,Math.min(max,value));
export class SpaceMazCore {
  constructor() { this.version=MODEL_VERSION;this.model=null;this.examples=TRAINING.slice(); }
  train(extraExamples=[]) {
    const examples=[...this.examples,...extraExamples.filter(x=>x&&x.text&&x.intent).map(x=>[x.intent,x.lang||"auto",x.text])];
    const labels=new Map(),vocab=new Set();
    for(const [intent,lang,text] of examples){
      const features=makeFeatures(text);
      if(!labels.has(intent))labels.set(intent,{docs:0,counts:new Map(),total:0});
      const item=labels.get(intent);item.docs++;
      for(const feat of features){vocab.add(feat);item.counts.set(feat,(item.counts.get(feat)||0)+1);item.total++;}
    }
    this.model={version:this.version,examples:examples.length,vocabulary:vocab.size,labels:[...labels.entries()].map(([name,x])=>({name,docs:x.docs,total:x.total,counts:[...x.counts.entries()]}))};
    return {examples:examples.length,vocabulary:vocab.size,intents:labels.size};
  }
  loadWeights(weights){if(weights&&weights.version===this.version&&Array.isArray(weights.labels)){this.model=weights;return true;}return false;}
  getWeights(){return this.model;}
  predict(text){
    if(!this.model)this.train();
    const features=makeFeatures(text);
    const V=Math.max(this.model.vocabulary,1);
    const totalDocs=this.model.labels.reduce((s,x)=>s+x.docs,0);
    const scores=this.model.labels.map(item=>{
      let score=Math.log((item.docs+1)/(totalDocs+this.model.labels.length));
      const countMap=new Map(item.counts);
      const denom=item.total+V;
      for(const feat of features)score+=Math.log(((countMap.get(feat)||0)+1)/denom);
      return {intent:item.name,score};
    }).sort((a,b)=>b.score-a.score);
    const max=scores[0]?.score||0;
    const exp=scores.map(x=>Math.exp(clamp(x.score-max,-50,0)));
    const sum=exp.reduce((a,b)=>a+b,0)||1;
    return {intent:scores[0]?.intent||"general",confidence:exp[0]/sum,alternatives:scores.slice(0,3).map((x,i)=>({intent:x.intent,confidence:exp[i]/sum}))};
  }
  detectLanguage(text,preferred="auto"){
    if(preferred&&preferred!=="auto")return preferred;
    const s=String(text||"");
    const scripts=[
      ["zh",/[\u3400-\u9fff]/],["ja",/[\u3040-\u30ff]/],["ko",/[\uac00-\ud7af]/],["ar",/[\u0600-\u06ff]/],["hi",/[\u0900-\u097f]/],["ru",/[а-яё]/i]
    ];
    for(const [lang,re] of scripts)if(re.test(s))return lang;
    const tokens=tokenize(s);
    const scores=Object.entries(LANGUAGE_WORDS).map(([lang,words])=>({lang,score:tokens.reduce((n,t)=>n+(words.includes(t)?1:0),0)})).sort((a,b)=>b.score-a.score);
    return scores[0]?.score>0?scores[0].lang:"en";
  }
  retrieve(query,records=[],limit=5){
    const terms=tokenize(query).filter(x=>!STOP.has(x));
    if(!terms.length)return [];
    const docs=records.map(item=>{
      const title=tokenize(item.title+" "+(item.title_ru||"")).filter(x=>!STOP.has(x));
      const tags=tokenize((item.tags||[]).join(" "));
      const body=tokenize((item.summary||"")+" "+(item.use_in_ai||"")+" "+(item.key_ideas||[]).join(" "));
      const all=[...title,...tags,...body];
      let score=0;
      for(const term of terms){
        if(title.includes(term))score+=4;
        if(tags.includes(term))score+=2.8;
        const exact=body.filter(x=>x===term).length;
        score+=Math.min(3,exact)*1.1;
        if(term.length>3&&all.some(x=>x.startsWith(term.slice(0,4))))score+=.5;
      }
      const coverage=terms.filter(term=>all.includes(term)).length/terms.length;
      return {item,score:score*(.75+.25*coverage),coverage};
    }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score);
    return docs.slice(0,limit).map(x=>({...x.item,_score:x.score,_coverage:x.coverage}));
  }
  calculate(expression){
    const tokens=String(expression).replace(/,/g,".").match(/\d+(?:\.\d+)?|[()+\-*/%^]/g);
    if(!tokens||tokens.join("")!==String(expression).replace(/\s+/g,"").replace(/,/g,"."))return null;
    let i=0;
    const primary=()=>{const t=tokens[i++];if(t==="("){const v=add();if(tokens[i++]!==")")throw new Error("Не закрыта скобка");return v;}if(t==="-")return -primary();if(t==="+")return primary();const n=Number(t);if(!Number.isFinite(n))throw new Error("Неверное число");return n;};
    const power=()=>{let v=primary();if(tokens[i]==="^"){i++;v=Math.pow(v,power());}return v;};
    const mul=()=>{let v=power();while(["*","/","%"].includes(tokens[i])){const op=tokens[i++],b=power();if((op==="/"||op==="%")&&b===0)throw new Error("Деление на ноль");v=op==="*"?v*b:op==="/"?v/b:v%b;}return v;};
    const add=()=>{let v=mul();while(tokens[i]==="+"||tokens[i]==="-"){const op=tokens[i++],b=mul();v=op==="+"?v+b:v-b;}return v;};
    try{const value=add();if(i!==tokens.length||!Number.isFinite(value)||Math.abs(value)>1e100)return null;return value;}catch{return null;}
  }
}
export const SPACE_MAZ_TRAINING_COUNT = TRAINING.length;
