import { SPACE_MAZ_LANGUAGE_CODES } from "./space_maz_model.js";

const WORDS = {
 ru:{
  greeting:"Привет! Я SpaceMAZ — локальный помощник. Могу объяснять темы, искать источники, считать, составлять планы и работать с твоими заметками.",
  empty:"Напиши вопрос подробнее — я попробую найти подходящие материалы в локальной базе знаний.",
  notFound:"В моей установленной базе пока нет достаточно подходящего материала. Можно включить интернет-поиск, чтобы получить источники, или добавить собственную коллекцию знаний.",
  memory:"Я могу хранить заметки на этом устройстве. Напиши «запомни, что…» или открой раздел памяти.",
  math:"Результат вычисления: ",
  mathError:"Не удалось безопасно разобрать выражение. Напиши его в виде 125 * (8 + 2).",
  business:"Разберём идею по пунктам: проблема пользователя, целевая аудитория, альтернативы, расходы, модель дохода, риски и минимальный тест. ",
  plan:"Начни с результата, который хочешь получить. Затем разбей путь на небольшие шаги, поставь сроки и оставь время на повторение. ",
  summary:"Краткое содержание передаёт основные мысли исходного текста. Проверь, не потерялись ли важные исключения и условия. ",
  translation:"Для точного перевода нужен проверенный двуязычный словарь или корпус. Сейчас я могу объяснить структуру фразы и найти справочный контекст, но не буду выдумывать перевод."
 },
 az:{
  greeting:"Salam! Mən SpaceMAZ — cihazında işləyən köməkçiyəm. Mövzuları izah edə, mənbələr axtara, hesablama apara və plan qura bilərəm.",
  empty:"Sualı bir az dəqiqləşdir. Yerli bilik bazasında uyğun material axtarım.",
  notFound:"Hazırkı yerli bilik bazasında kifayət qədər uyğun material yoxdur. İnternet axtarışını aktivləşdirə və ya öz bilik fayllarını əlavə edə bilərsən.",
  memory:"Qeydləri bu cihazda saxlaya bilərəm. «Yadda saxla ki…» yaz və ya yaddaş bölməsini aç.",
  math:"Hesablamanın nəticəsi: ",
  mathError:"İfadəni təhlükəsiz şəkildə hesablamaq mümkün olmadı. Məsələn: 125 * (8 + 2).",
  business:"İdeyanı problem, müştəri, alternativlər, xərclər, gəlir modeli, risklər və kiçik sınaq üzrə təhlil et.",
  plan:"Əvvəlcə məqsədi müəyyən et, sonra onu kiçik addımlara böl, vaxt ayır və təkrara yer saxla.",
  summary:"Xülasə əsas fikirləri göstərir. Vacib istisnaların itmədiyini yoxla.",
  translation:"Dəqiq tərcümə üçün yoxlanılmış ikidilli lüğət lazımdır. Mövcud biliklərlə konteksti izah edə bilərəm, amma tərcümə uydurmayacağam."
 },
 en:{
  greeting:"Hello! I am SpaceMAZ, a local assistant. I can explain topics, search for sources, calculate, plan and work with your notes.",
  empty:"Please add a little context. I will look for relevant material in the local knowledge base.",
  notFound:"The installed local knowledge base does not contain enough relevant material yet. Enable web search or import your own open knowledge collection.",
  memory:"I can keep notes on this device. Write “remember that…” or open the memory section.",
  math:"Calculation result: ",
  mathError:"I could not safely parse that expression. Try a format such as 125 * (8 + 2).",
  business:"Let's evaluate the idea by user problem, audience, alternatives, costs, revenue model, risks and a small validation test.",
  plan:"Start with a clear outcome. Break it into small steps, assign dates and leave time for review.",
  summary:"This summary captures the main ideas of the supplied text. Check that important qualifications are preserved.",
  translation:"Reliable translation requires a verified bilingual lexicon or corpus. I can explain context, but I will not invent a translation."
 },
 tr:{
  greeting:"Merhaba! Ben SpaceMAZ, cihazında çalışan yerel yardımcıyım. Konuları açıklayabilir, kaynak arayabilir, hesaplama yapabilir ve plan hazırlayabilirim.",
  empty:"Sorunu biraz daha açık yaz. Yerel bilgi tabanında uygun içerik arayayım.",
  notFound:"Yerel bilgi tabanında yeterli içerik bulunamadı. İnternet aramasını açabilir veya kendi bilgi dosyanı ekleyebilirsin.",
  memory:"Notlarını bu cihazda saklayabilirim. “Hatırla ki…” yaz veya hafıza bölümünü aç.",
  math:"Hesaplama sonucu: ",
  mathError:"İfade güvenli şekilde çözümlenemedi. Örneğin 125 * (8 + 2) yaz.",
  business:"Fikri kullanıcı sorunu, hedef kitle, alternatifler, maliyet, gelir modeli, riskler ve küçük bir test üzerinden inceleyelim.",
  plan:"Önce hedefi belirle, sonra küçük adımlara böl ve tekrar için zaman ayır.",
  summary:"Özet ana fikirleri aktarır. Önemli koşulların kaybolmadığını kontrol et.",
  translation:"Doğru çeviri için doğrulanmış iki dilli sözlük gerekir. Bağlamı açıklayabilirim, ancak çeviri uydurmayacağım."
 },
 de:{
  greeting:"Hallo! Ich bin SpaceMAZ, ein lokaler Assistent auf deinem Gerät. Ich kann Themen erklären, Quellen suchen, rechnen und Pläne erstellen.",
  empty:"Bitte formuliere deine Frage etwas genauer. Ich suche in der lokalen Wissensbasis.",
  notFound:"Die lokale Wissensbasis enthält noch nicht genügend passende Informationen. Aktiviere die Websuche oder importiere eine eigene Wissenssammlung.",
  memory:"Ich kann Notizen lokal auf diesem Gerät speichern. Schreibe „Merke dir, dass …“ oder öffne den Speicherbereich.",
  math:"Rechenergebnis: ",
  mathError:"Der Ausdruck konnte nicht sicher gelesen werden. Beispiel: 125 * (8 + 2).",
  business:"Wir prüfen Problem, Zielgruppe, Alternativen, Kosten, Erlösmodell, Risiken und einen kleinen Markttest.",
  plan:"Definiere zuerst das Ziel, teile es in kleine Schritte und plane Wiederholungen ein.",
  summary:"Die Zusammenfassung enthält die Hauptgedanken. Prüfe, ob wichtige Einschränkungen erhalten bleiben.",
  translation:"Für eine verlässliche Übersetzung braucht man ein geprüftes zweisprachiges Wörterbuch oder Korpus. Ich werde keine Übersetzung erfinden."
 },
 fr:{
  greeting:"Bonjour ! Je suis SpaceMAZ, un assistant local. Je peux expliquer des sujets, chercher des sources, calculer et organiser des plans.",
  empty:"Ajoute un peu de contexte à ta question. Je vais chercher dans la base locale.",
  notFound:"La base locale ne contient pas encore assez de contenu pertinent. Active la recherche web ou importe ta propre collection de connaissances.",
  memory:"Je peux conserver des notes sur cet appareil. Écris « souviens-toi que… » ou ouvre la mémoire.",
  math:"Résultat du calcul : ",
  mathError:"Je ne peux pas analyser cette expression en toute sécurité. Essaie : 125 * (8 + 2).",
  business:"Examinons le problème, le public, les alternatives, les coûts, les revenus, les risques et un petit test.",
  plan:"Définis le résultat souhaité, divise-le en petites étapes et prévois des révisions.",
  summary:"Ce résumé présente les idées principales. Vérifie que les réserves importantes sont conservées.",
  translation:"Une traduction fiable nécessite un lexique bilingue vérifié. Je peux expliquer le contexte, sans inventer une traduction."
 },
 es:{
  greeting:"¡Hola! Soy SpaceMAZ, un asistente local. Puedo explicar temas, buscar fuentes, calcular y organizar planes.",
  empty:"Añade un poco de contexto a tu pregunta. Buscaré en la base de conocimiento local.",
  notFound:"La base local todavía no contiene suficiente información relevante. Activa la búsqueda web o importa tu propia colección.",
  memory:"Puedo guardar notas en este dispositivo. Escribe «recuerda que…» o abre la memoria.",
  math:"Resultado del cálculo: ",
  mathError:"No pude interpretar esa expresión de forma segura. Prueba: 125 * (8 + 2).",
  business:"Evaluemos el problema, el público, las alternativas, los costes, los ingresos, los riesgos y una pequeña prueba.",
  plan:"Define el resultado, divídelo en pasos pequeños y reserva tiempo para repasar.",
  summary:"El resumen recoge las ideas principales. Comprueba que se mantengan las condiciones importantes.",
  translation:"Una traducción fiable necesita un léxico bilingüe verificado. Puedo explicar el contexto, pero no inventaré traducciones."
 },
 pt:{
  greeting:"Olá! Sou o SpaceMAZ, um assistente local. Posso explicar temas, procurar fontes, calcular e organizar planos.",
  empty:"Adicione um pouco de contexto à pergunta. Vou procurar na base de conhecimento local.",
  notFound:"A base local ainda não tem material suficiente. Ative a pesquisa na web ou importe sua própria coleção de conhecimento.",
  memory:"Posso guardar notas neste dispositivo. Escreva “lembre que…” ou abra a memória.",
  math:"Resultado do cálculo: ",
  mathError:"Não consegui interpretar essa expressão com segurança. Tente: 125 * (8 + 2).",
  business:"Vamos avaliar o problema, o público, as alternativas, os custos, a receita, os riscos e um pequeno teste.",
  plan:"Defina o resultado, divida-o em etapas pequenas e reserve tempo para revisar.",
  summary:"O resumo apresenta as ideias principais. Verifique se as condições importantes foram preservadas.",
  translation:"Uma tradução confiável exige um léxico bilíngue verificado. Posso explicar o contexto, mas não vou inventar traduções."
 },
 it:{
  greeting:"Ciao! Sono SpaceMAZ, un assistente locale. Posso spiegare argomenti, cercare fonti, calcolare e organizzare piani.",
  empty:"Aggiungi un po' di contesto alla domanda. Cercherò nella base di conoscenza locale.",
  notFound:"La base locale non contiene ancora abbastanza materiale. Attiva la ricerca web o importa una tua raccolta.",
  memory:"Posso conservare note su questo dispositivo. Scrivi «ricorda che…» oppure apri la memoria.",
  math:"Risultato del calcolo: ",
  mathError:"Non riesco a interpretare in modo sicuro questa espressione. Prova: 125 * (8 + 2).",
  business:"Valutiamo problema, pubblico, alternative, costi, ricavi, rischi e un piccolo esperimento.",
  plan:"Definisci il risultato, dividilo in piccoli passi e programma il ripasso.",
  summary:"Il riepilogo raccoglie le idee principali. Verifica che le condizioni importanti siano mantenute.",
  translation:"Una traduzione affidabile richiede un lessico bilingue verificato. Posso spiegare il contesto senza inventare traduzioni."
 },
 ar:{
  greeting:"مرحباً! أنا SpaceMAZ، مساعد محلي. أستطيع شرح الموضوعات والبحث عن المصادر والحساب وتنظيم الخطط.",
  empty:"أضف بعض التفاصيل إلى السؤال. سأبحث في قاعدة المعرفة المحلية.",
  notFound:"لا تحتوي قاعدة المعرفة المحلية بعد على معلومات كافية. فعّل البحث عبر الإنترنت أو استورد مجموعة المعرفة الخاصة بك.",
  memory:"يمكنني حفظ الملاحظات على هذا الجهاز. اكتب «تذكّر أن…» أو افتح قسم الذاكرة.",
  math:"نتيجة الحساب: ",
  mathError:"لم أتمكن من تحليل التعبير بأمان. جرّب: 125 * (8 + 2).",
  business:"لنحلل المشكلة والجمهور والبدائل والتكاليف والإيرادات والمخاطر واختباراً صغيراً.",
  plan:"حدد النتيجة أولاً، ثم قسمها إلى خطوات صغيرة وخصص وقتاً للمراجعة.",
  summary:"يلخص هذا النص الأفكار الرئيسية. تحقق من بقاء الشروط المهمة.",
  translation:"تتطلب الترجمة الموثوقة قاموساً ثنائياً موثقاً. يمكنني شرح السياق دون اختراع ترجمة."
 },
 hi:{
  greeting:"नमस्ते! मैं SpaceMAZ हूँ, आपके डिवाइस पर चलने वाला स्थानीय सहायक। मैं विषय समझा सकता हूँ, स्रोत खोज सकता हूँ और योजना बना सकता हूँ।",
  empty:"कृपया थोड़ा और संदर्भ दें। मैं स्थानीय ज्ञान आधार में खोजूँगा।",
  notFound:"स्थानीय ज्ञान आधार में अभी पर्याप्त सामग्री नहीं है। वेब खोज चालू करें या अपनी ज्ञान फ़ाइल आयात करें।",
  memory:"मैं इस डिवाइस पर नोट रख सकता हूँ। “याद रखें कि…” लिखें या स्मृति अनुभाग खोलें।",
  math:"गणना का परिणाम: ",
  mathError:"इस अभिव्यक्ति को सुरक्षित रूप से पढ़ा नहीं जा सका। उदाहरण: 125 * (8 + 2)।",
  business:"समस्या, ग्राहक, विकल्प, लागत, आय, जोखिम और एक छोटे परीक्षण के आधार पर विचार जाँचें।",
  plan:"पहले लक्ष्य तय करें, फिर उसे छोटे चरणों में बाँटें और दोहराने का समय रखें।",
  summary:"यह सारांश मुख्य विचार दिखाता है। महत्वपूर्ण शर्तों को जाँचें।",
  translation:"विश्वसनीय अनुवाद के लिए सत्यापित द्विभाषी शब्दकोश चाहिए। मैं संदर्भ समझा सकता हूँ, पर अनुवाद गढ़ूँगा नहीं।"
 },
 zh:{
  greeting:"你好！我是 SpaceMAZ，本地运行的助手。我可以解释主题、搜索来源、计算并制定计划。",
  empty:"请补充一点问题背景。我会在本地知识库中查找。",
  notFound:"本地知识库目前没有足够相关内容。请启用网络搜索或导入自己的知识文件。",
  memory:"我可以在此设备上保存笔记。输入“记住……”或打开记忆页面。",
  math:"计算结果：",
  mathError:"无法安全解析该表达式。请尝试：125 * (8 + 2)。",
  business:"从用户问题、目标人群、替代方案、成本、收入、风险和小规模测试来分析。",
  plan:"先明确目标，再拆分成小步骤，并安排复习时间。",
  summary:"摘要提取了主要观点。请检查重要条件是否保留。",
  translation:"可靠翻译需要经过验证的双语词典。我可以解释上下文，但不会编造译文。"
 },
 ja:{
  greeting:"こんにちは！私は端末内で動作するローカルアシスタント、SpaceMAZです。説明、検索、計算、計画作成を手伝えます。",
  empty:"質問に少し背景を追加してください。ローカル知識ベースを検索します。",
  notFound:"ローカル知識ベースには、まだ十分な情報がありません。ウェブ検索を有効にするか、知識ファイルを取り込んでください。",
  memory:"この端末にメモを保存できます。「覚えておいて」と入力するか、メモリ画面を開いてください。",
  math:"計算結果：",
  mathError:"式を安全に解析できませんでした。例：125 * (8 + 2)。",
  business:"顧客の課題、対象者、代替案、費用、収益、リスク、小さな検証でアイデアを確認しましょう。",
  plan:"目標を明確にし、小さな手順に分け、復習の時間を作りましょう。",
  summary:"要約は主な考えを示します。重要な条件が残っているか確認してください。",
  translation:"正確な翻訳には検証済みの二言語辞書が必要です。文脈は説明できますが、翻訳を捏造しません。"
 },
 ko:{
  greeting:"안녕하세요! 저는 기기에서 실행되는 로컬 도우미 SpaceMAZ입니다. 주제 설명, 자료 검색, 계산과 계획을 도와드릴 수 있습니다.",
  empty:"질문에 배경을 조금 더 추가해 주세요. 로컬 지식 기반에서 찾아보겠습니다.",
  notFound:"로컬 지식 기반에 아직 충분한 자료가 없습니다. 웹 검색을 켜거나 지식 파일을 가져오세요.",
  memory:"이 기기에 메모를 저장할 수 있습니다. “기억해 줘”라고 쓰거나 메모리 화면을 여세요.",
  math:"계산 결과: ",
  mathError:"이 식을 안전하게 해석하지 못했습니다. 예: 125 * (8 + 2).",
  business:"고객 문제, 대상, 대안, 비용, 수익, 위험 및 작은 검증 실험을 기준으로 살펴보세요.",
  plan:"목표를 정하고 작은 단계로 나누며 복습 시간을 확보하세요.",
  summary:"요약은 주요 아이디어를 담고 있습니다. 중요한 조건이 남아 있는지 확인하세요.",
  translation:"정확한 번역에는 검증된 이중 언어 사전이 필요합니다. 문맥은 설명할 수 있지만 번역을 지어내지는 않습니다."
 },
 id:{
  greeting:"Halo! Saya SpaceMAZ, asisten lokal di perangkat Anda. Saya dapat menjelaskan topik, mencari sumber, menghitung, dan menyusun rencana.",
  empty:"Tambahkan sedikit konteks pada pertanyaan. Saya akan mencari di basis pengetahuan lokal.",
  notFound:"Basis pengetahuan lokal belum memiliki cukup materi. Aktifkan pencarian web atau impor koleksi pengetahuan sendiri.",
  memory:"Saya dapat menyimpan catatan di perangkat ini. Tulis “ingat bahwa…” atau buka bagian memori.",
  math:"Hasil perhitungan: ",
  mathError:"Ekspresi tidak dapat dibaca dengan aman. Coba: 125 * (8 + 2).",
  business:"Tinjau masalah pengguna, audiens, alternatif, biaya, pendapatan, risiko, dan satu tes kecil.",
  plan:"Tentukan hasil, pecah menjadi langkah kecil, dan sediakan waktu untuk mengulang.",
  summary:"Ringkasan ini memuat gagasan utama. Periksa apakah syarat penting tetap ada.",
  translation:"Terjemahan yang andal memerlukan kamus dwibahasa terverifikasi. Saya dapat menjelaskan konteks tanpa mengarang terjemahan."
 }
};

function sentences(text){
 return String(text||"").replace(/\s+/g," ").split(/(?<=[.!?。！？])\s+/u).map(x=>x.trim()).filter(x=>x.length>25);
}
function summarizeExtractive(text,limit=4){
 const parts=sentences(text).slice(0,180);if(parts.length<=limit)return parts.join("\n\n");
 const freq=new Map();
 for(const s of parts)for(const token of (s.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu)||[])){if(!["что","это","как","для","the","and","that","with","this","from","yang","dan","untuk"].includes(token))freq.set(token,(freq.get(token)||0)+1);}
 const scored=parts.map((s,i)=>{const words=s.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu)||[];const score=words.reduce((n,w)=>n+(freq.get(w)||0),0)/Math.sqrt(words.length||1);return {s,i,score};});
 return scored.sort((a,b)=>b.score-a.score).slice(0,limit).sort((a,b)=>a.i-b.i).map(x=>x.s).join("\n\n");
}
function safeText(text,max=15000){return String(text||"").replace(/\u0000/g,"").slice(0,max);}
export function getLanguage(model,text,preferred="auto"){return model.detectLanguage(text,preferred);}
export function createAnswer({model,query,records=[],memories=[],attachment="",mode="study",preferredLanguage="auto",context=""}){
 const classification=model.classify(query,preferredLanguage);
 const lang=classification.language in WORDS?classification.language:"en";
 const w=WORDS[lang];
 const q=String(query||"").trim();
 const intent=classification.intent;
 if(intent==="greeting")return {intent,language:lang,confidence:classification.confidence,text:w.greeting,knowledge:[],followups:lang==="ru"?["Объясни одну тему","Найди актуальные источники","Помоги составить план"]:[]};
 if(intent==="memory"){
  const remember=/запомни|remember|yadda saxla|hatırla|merke dir|souviens|recuerda|lembre|ricorda|تذكر|याद रखें|记住|覚えて|기억해/i.test(q);
  const forget=/забудь|forget|unut|vergiss|oublie|olvida|esquece|dimentica|انسى|भूल|忘记|忘れて|잊어/i.test(q);
  if(remember)return {intent,language:lang,confidence:.9,text:lang==="ru"?"Понял. Выдели конкретный факт, который следует сохранить, в разделе «Моя память». Я не сохраняю чувствительные данные автоматически.":w.memory,knowledge:[]};
  if(forget)return {intent,language:lang,confidence:.9,text:lang==="ru"?"Открой «Моя память», найди соответствующую запись и удали её.":w.memory,knowledge:[]};
  const list=memories.slice(0,12).map((x,i)=>(i+1)+". "+x.text).join("\n");
  return {intent,language:lang,confidence:.95,text:lang==="ru"?(list?"В локальной памяти сохранено:\n"+list:"Пока в памяти нет записей."):(list||w.memory),knowledge:[]};
 }
 if(intent==="math"){
  const expression=q.toLowerCase()
   .replace(/\b(multiplied by|multiply by|times|multiply|помножить на|умножить на|умножить|плюс|минус|разделить на|делить на|плюс|üstəgəl|vur|böl|topla|çıx)\b/giu,match=>{
    const word=match.toLowerCase();
    if(/multiplied|multiply|times|помножить|умножить|vur/.test(word))return "*";
    if(/divided|divide|разделить|делить|böl/.test(word))return "/";
    if(/minus|минус|çıx/.test(word))return "-";
    return "+";
   })
   .replace(/[^0-9.,()+\-*/%^]/g," ")
   .replace(/\s+/g," ").trim();
  const result=model.calculate(expression);
  return {intent,language:lang,confidence:result===null?.35:.99,text:result===null?w.mathError:w.math+result+"\n\n"+expression+" = "+result,knowledge:[]};
 }
 if(intent==="summarize"&&attachment){
  return {intent,language:lang,confidence:.78,text:summarizeExtractive(safeText(attachment),5),knowledge:[]};
 }
 const retrievalQuery=[context,q].filter(Boolean).join(" ");
 const knowledge=model.retrieve(retrievalQuery,records,5);
 if(knowledge.length){
  const best=knowledge[0];
  const text=(lang==="ru"?"Нашёл подходящий материал в локальной базе знаний:\n\n":"I found related material in the local knowledge base:\n\n")
   +"**"+(best.title_ru||best.title)+"**\n"+safeText(best.summary||best.description||"",7000)
   +(best.key_ideas?.length?"\n\nКлючевые идеи:\n"+best.key_ideas.map(x=>"• "+x).join("\n"):"")
   +(best.source_url?"\n\nИсточник для проверки: "+best.source_url:"")
   +(knowledge.length>1?"\n\nТакже связаны: "+knowledge.slice(1,4).map(x=>x.title_ru||x.title).join("; "):"");
  return {intent,language:lang,confidence:Math.min(.9,.45+best._coverage*.35),text,knowledge};
 }
 if(intent==="study_plan")return {intent,language:lang,confidence:.75,text:w.plan+"\n\n1. Определи темы и их сложность.\n2. Раздели материал на короткие занятия.\n3. Чередуй изучение и самостоятельное воспроизведение.\n4. Проверяй себя заданиями.\n5. Повторяй трудные темы через интервалы.",knowledge:[]};
 if(intent==="business")return {intent,language:lang,confidence:.73,text:w.business+"\n\n1. Какую конкретную проблему решает идея?\n2. Кто сталкивается с ней чаще всего?\n3. Как люди решают её сейчас?\n4. Какие расходы неизбежны?\n5. Как проверить спрос небольшим тестом?",knowledge:[]};
 if(intent==="translate")return {intent,language:lang,confidence:.45,text:w.translation,knowledge:[]};
 if(intent==="summarize"&&!attachment)return {intent,language:lang,confidence:.45,text:"Прикрепи текстовый файл, чтобы я мог выделить основные предложения. "+w.empty,knowledge:[]};
 if(intent==="explain"||intent==="general"){
  const mem=memories.slice(0,4).map(x=>x.text).join("; ");
  return {intent,language:lang,confidence:.35,text:w.notFound+"\n\n"+(mode==="study"?"Могу объяснить найденный материал по схеме: определение → простое объяснение → пример → проверочный вопрос.":"Могу разделить вопрос на известные факты, предположения и пункты, которые ещё нужно проверить.")+(mem?"\n\nУчёл локальные заметки: "+mem:""),knowledge:[]};
 }
 return {intent,language:lang,confidence:classification.confidence,text:w.notFound,knowledge:[]};
}
export { SPACE_MAZ_LANGUAGE_CODES };


export function synthesizeWebSources(query,sources=[],language="ru",limit=7){
 const STOP_WORDS=new Set(["что","это","как","для","или","при","когда","почему","where","what","with","from","that","this","have","will","about","then","they","their","which","when","were","been","also","more","than"]);
 const terms=(String(query||"").toLowerCase().match(/[\p{L}\p{N}]{3,}/gu)||[]).filter(x=>!STOP_WORDS.has(x));
 const candidates=[];
 for(const source of sources){
  const text=String(source.content||source.snippet||"");
  const sentences=text.replace(/\s+/g," ").split(/(?<=[.!?。！？])\s+/u).map(x=>x.trim()).filter(x=>x.length>35&&x.length<700);
  for(const sentence of sentences){
   const lower=sentence.toLowerCase();
   const matched=terms.filter(term=>lower.includes(term));
   const coverage=terms.length?matched.length/Math.min(terms.length,8):0;
   const score=(matched.length*2)+(matched.length?coverage:0)+(sentence.length>75&&sentence.length<320?.4:0);
   if(score>0)candidates.push({sentence,score,source});
  }
 }
 candidates.sort((a,b)=>b.score-a.score);
 const selected=[];
 const seen=new Set();
 for(const candidate of candidates){
  const key=candidate.sentence.toLowerCase().slice(0,100);
  if(seen.has(key))continue;
  seen.add(key);selected.push(candidate);
  if(selected.length>=limit)break;
 }
 if(!selected.length){
  const first=sources.filter(x=>x.snippet).slice(0,3);
  if(language==="ru")return "Поиск нашёл страницы, но не удалось извлечь достаточно содержательных предложений для надёжного ответа. Ниже доступны фрагменты и ссылки на источники.";
  return "The search found pages, but not enough usable text could be extracted for a grounded synthesis. Open the source links below.";
 }
 const intro=language==="ru"
  ?"Я просмотрел доступные фрагменты найденных страниц. Ниже — предложения, наиболее связанные с вопросом. Это извлечение из источников, а не независимая проверка фактов:"
  :"I reviewed the available text from the retrieved pages. These are the sentences most relevant to your question; this is source extraction, not independent fact verification:";
 return intro+"\n\n"+selected.map((item,i)=>"["+ (sources.indexOf(item.source)+1)+"] "+item.sentence).join("\n\n")
  +"\n\n"+(language==="ru"?"Проверь даты, контекст и методы в самих публикациях; рейтинг домена не гарантирует точность каждой страницы.":"Check dates, context, and methods in the original publications; a domain label does not guarantee every page is accurate.");
}
