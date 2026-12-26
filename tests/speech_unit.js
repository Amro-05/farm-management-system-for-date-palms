/* Speech text checks: prints how Yaqob says each sample line (numbers, units, times, palm IDs, dialect marks). Run: node tests/speech_unit.js */
const fs=require('fs');const all=fs.readFileSync(__dirname+'/../src/yaqob.js','utf8');
const A=all.indexOf('/* written text -> what a Jordanian'),B=all.indexOf('function sayFiller');if(A<0||B<A)throw new Error('speech section markers not found in src/yaqob.js');
const src=all.slice(A,B);
const S={},V={},K={},YQ={},SYN=null,TTS=null,YA={},rpick=a=>a[0];
eval(src+';globalThis.T={speechText,speechClean,speechSay,joNum,stripTk,splitSent,joTime}');
const ar=[
 'نخلة F1-03-04 بدها 2 كيلو كمبوست و 0.5 لتر أمينو، والإصابة 15%.',
 'عطيتها 2 لتر. والسعر 2 دينار.',
 'في عندك 1229 نخلة، منهم 250 بمزرعة 2.',
 'رح أسجّل 3 كيلو لكل نخلة، يعني 1.5 طن بالمجموع.',
 'بدي أشوف 12 نخلة بكرة الساعة 7:30 الصبح، وبعدين الساعة 13:45.',
 'هسا بس شوي مش كثير، لسا بدك 2.5 كيلو و 15 لتر و 11 يوم.',
 'سعرها حوالي 3-5 دنانير للكيلو، و 20 JOD للكيس.',
 'رقمه 0791234567 إذا بدك تحكي معه.',
 'التاريخ 2026-12-03، وبالسنة 2026 زرعنا 100 فسيلة.',
 'آه والله، سؤال منيح! 😊 **مهم:** - رش الصبح\n- اسقي بالليل',
 'عطيت 0.25 كيلو و 0.75 لتر و 7 أيام و 3 مرات.',
 'الكمية 2.3 كيلو و 1,250 دينار و ١٥ نخلة.',
 'نص الرسالة جاهز، ونص كيلو كمان.'];
const en=['Palm F2-05-09 needs 2 kg and 50 ml.','Give it 1 kg and 0.5 L, about 15% more, 3-5 days.','That costs 20 JOD.'];
for(const t of ar)console.log(JSON.stringify(t),'\n  →',T.speechText(t,true));
for(const t of en)console.log(JSON.stringify(t),'\n  →',T.speechText(t,false));
console.log('\nnumbers:',[0,1,2,3,10,11,15,19,20,21,99,100,101,115,200,250,999,1000,1001,2000,3000,10000,11000,15000,20000,100000,250000,1000000,2500000].map(n=>n+'='+T.joNum(n)).join(' | '));
console.log('counted:',[3,10,11,15,100,105].map(n=>n+'='+T.joNum(n,true)).join(' | '));
console.log('times:',[[7,0],[7,15],[7,30],[7,45],[13,20],[12,40],[1,5],[0,10],[9,37]].map(([h,m])=>h+':'+m+'='+T.joTime(h,m)).join(' | '));
console.log('strip:',T.stripTk('بِدّي أشوف هَسّا، رَح أجي.'));
console.log('split:',JSON.stringify(T.splitSent(T.speechClean('آه والله. سؤال منيح جداً وبدّه شرح. أول إشي لازم تسقي بالليل عشان الحرارة. وبعدين بتحط السماد. وخلص.'),true)));
