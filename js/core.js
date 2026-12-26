export const DIFF={easy:{min:2,max:4,mult:1},normal:{min:4,max:6,mult:1.15},hard:{min:6,max:10,mult:1.35},extreme:{min:8,max:15,mult:1.6}};
export const RANKS=[['F','BEGINNER',0],['E','ROOKIE',500],['D','TYPER',1500],['C','EXPERT',4000],['B','MASTER',10000],['A','ELITE',25000],['S','LEGEND',60000],['SS','OVERDRIVE',150000],['SSS','AWAKENED',400000]];
export const ACH=[['first','FIRST STEP','初回プレイ完了','✦'],['perfect','PERFECT','正確率100%・正解10文字以上','◎'],['fever','FEVER MASTER','50コンボ','♨'],['overdrive','OVERDRIVE','75コンボ','↯'],['awakening','AWAKENING','100コンボ','✳'],['speed','SPEED DEMON','180 CPM以上','➤'],['best','LIMIT BREAK','自己ベスト更新','◆'],['master','GRAND MASTER','SSSランク到達','♛']];
export const TIERS=[[0,'READY','#a58aff',1],[5,'NICE','#b8adff',1],[10,'GREAT','#6ec8ff',1.2],[20,'EXCELLENT','#c38cff',1.5],[30,'AMAZING','#ffd279',2],[50,'FEVER','#9be8e1',2.5],[75,'OVERDRIVE','#e0a2ff',3],[100,'AWAKENING','#f3daff',4]];
export const tier=c=>TIERS.filter(x=>c>=x[0]).at(-1);
export function rank(xp){let i=RANKS.findLastIndex(r=>xp>=r[2]);i=Math.max(0,i);let cur=RANKS[i],next=RANKS[i+1];return {cur,next,progress:next?(xp-cur[2])/(next[2]-cur[2]):1}}
export function grade(cpm,acc){let s=cpm*acc/100;if(s>=220&&acc>=98)return 'SSS';if(s>=180&&acc>=96)return 'SS';if(s>=145&&acc>=94)return 'S';if(s>=110&&acc>=90)return 'A';if(s>=80)return 'B';if(s>=50)return 'C';if(s>=25)return 'D';return 'F'}
export function normalizeKana(s){return s.normalize('NFKC').replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96)).replace(/\s+/g,'')}
const table={
'あ':['a'],'い':['i','yi'],'う':['u','wu','whu'],'え':['e'],'お':['o'],
'か':['ka','ca'],'き':['ki'],'く':['ku','cu','qu'],'け':['ke'],'こ':['ko','co'],
'さ':['sa'],'し':['shi','si','ci'],'す':['su'],'せ':['se','ce'],'そ':['so'],
'た':['ta'],'ち':['chi','ti'],'つ':['tsu','tu'],'て':['te'],'と':['to'],
'な':['na'],'に':['ni'],'ぬ':['nu'],'ね':['ne'],'の':['no'],
'は':['ha'],'ひ':['hi'],'ふ':['fu','hu'],'へ':['he'],'ほ':['ho'],
'ま':['ma'],'み':['mi'],'む':['mu'],'め':['me'],'も':['mo'],
'や':['ya'],'ゆ':['yu'],'よ':['yo'],'ら':['ra'],'り':['ri'],'る':['ru'],'れ':['re'],'ろ':['ro'],
'わ':['wa'],'を':['wo'],'ん':['nn','xn',"n'"],'が':['ga'],'ぎ':['gi'],'ぐ':['gu'],'げ':['ge'],'ご':['go'],
'ざ':['za'],'じ':['ji','zi'],'ず':['zu'],'ぜ':['ze'],'ぞ':['zo'],'だ':['da'],'ぢ':['di'],'づ':['du'],'で':['de'],'ど':['do'],
'ば':['ba'],'び':['bi'],'ぶ':['bu'],'べ':['be'],'ぼ':['bo'],'ぱ':['pa'],'ぴ':['pi'],'ぷ':['pu'],'ぺ':['pe'],'ぽ':['po'],
'ぁ':['xa','la'],'ぃ':['xi','li'],'ぅ':['xu','lu'],'ぇ':['xe','le'],'ぉ':['xo','lo'],'ゃ':['xya','lya'],'ゅ':['xyu','lyu'],'ょ':['xyo','lyo'],'っ':['xtu','ltu','xtsu','ltsu'],'ー':['-'],'ゔ':['vu'],
'きゃ':['kya'],'きゅ':['kyu'],'きょ':['kyo'],'ぎゃ':['gya'],'ぎゅ':['gyu'],'ぎょ':['gyo'],
'しゃ':['sha','sya'],'しゅ':['shu','syu'],'しょ':['sho','syo'],'じゃ':['ja','jya','zya'],'じゅ':['ju','jyu','zyu'],'じょ':['jo','jyo','zyo'],
'ちゃ':['cha','tya','cya'],'ちゅ':['chu','tyu','cyu'],'ちょ':['cho','tyo','cyo'],
'にゃ':['nya'],'にゅ':['nyu'],'にょ':['nyo'],'ひゃ':['hya'],'ひゅ':['hyu'],'ひょ':['hyo'],
'びゃ':['bya'],'びゅ':['byu'],'びょ':['byo'],'ぴゃ':['pya'],'ぴゅ':['pyu'],'ぴょ':['pyo'],'みゃ':['mya'],'みゅ':['myu'],'みょ':['myo'],'りゃ':['rya'],'りゅ':['ryu'],'りょ':['ryo'],
'ふぁ':['fa'],'ふぃ':['fi'],'ふぇ':['fe'],'ふぉ':['fo'],'てぃ':['thi'],'でぃ':['dhi'],'とぅ':['twu'],'どぅ':['dwu'],'うぃ':['wi','whi'],'うぇ':['we','whe'],'うぉ':['who'],'しぇ':['she','sye'],'じぇ':['je','zye'],'ちぇ':['che','tye'],'つぁ':['tsa'],'つぃ':['tsi'],'つぇ':['tse'],'つぉ':['tso'],'ゔぁ':['va'],'ゔぃ':['vi'],'ゔぇ':['ve'],'ゔぉ':['vo']
};
export function tokenize(word){let out=[];for(let i=0;i<word.length;i++){let pair=word.slice(i,i+2);if(pair.length===2&&table[pair]){out.push({kana:pair,forms:[...table[pair],...table[pair[0]].flatMap(a=>table[pair[1]].map(b=>a+b))]});i++}else{let c=word[i];out.push({kana:c,forms:[...(table[c]||[])]})}}for(let i=0;i<out.length;i++){let t=out[i],n=out[i+1];if(t.kana==='ん'&&n&&/^[^あいうえおやゆよん]/.test(n.kana)&&!n.forms.some(f=>/^[aiueoy]/.test(f)))t.forms.unshift('n');if(t.kana==='っ'&&n){let forms=n.forms.filter(f=>/^[bcdfghjklmpqrstvwxyz]/.test(f)).map(f=>f[0]);if(n.kana.startsWith('ち'))forms.push('t');t.forms=[...new Set([...forms,...t.forms])]}}
return out}
export class RomanInput{
 constructor(word){this.tokens=tokenize(word);this.index=0;this.prefix='';this.typed='';this.kanaDone=0;this.states=[{i:0,p:''}]}
 // NFA defers ambiguous token endings (e.g. n + n) while accepting alternative spellings.
 key(k){let next=[];for(let s of this.states){let t=this.tokens[s.i];if(!t)continue;let p=s.p+k;for(let f of t.forms.filter(f=>f.startsWith(p))){if(f===p)next.push({i:s.i+1,p:''});else next.push({i:s.i,p})}}if(!next.length)return {ok:false,added:0,complete:false};this.states=[...new Map(next.map(s=>[s.i+':'+s.p,s])).values()];this.typed+=k;let best=this.states.reduce((a,b)=>b.i>a.i?b:a);this.index=best.i;this.prefix=best.p;let count=this.tokens.slice(0,best.i).reduce((a,t)=>a+t.kana.length,0);let added=Math.max(0,count-this.kanaDone);this.kanaDone=Math.max(count,this.kanaDone);return {ok:true,added,complete:this.states.some(s=>s.i===this.tokens.length)}}
 hint(){let t=this.tokens[this.index];return t?(t.forms.find(f=>f.startsWith(this.prefix))||t.forms[0]).slice(this.prefix.length)+this.tokens.slice(this.index+1).map(t=>t.forms[0]).join(''):''}
}
export function fresh(){return {version:1,xp:0,plays:0,totalChars:0,records:{},history:[],achievements:[],settings:{mode:'romaji',diff:'normal',sfx:55,music:45,mute:false,effect:'HIGH',shake:true}}}
const bounded=(v,max=1e12)=>typeof v==='number'&&Number.isFinite(v)?Math.min(max,Math.max(0,Math.floor(v))):0;
export function sanitize(v){let d=fresh();if(!v||typeof v!=='object'||v.version!==1)return d;for(let k of ['xp','plays','totalChars'])d[k]=bounded(v[k]);for(let mode of ['romaji','kana'])for(let diff of Object.keys(DIFF)){let k=mode+':'+diff,r=v.records?.[k];if(r&&typeof r==='object')d.records[k]={score:bounded(r.score),combo:bounded(r.combo),cpm:bounded(r.cpm),accuracy:bounded(r.accuracy,100)}}d.history=Array.isArray(v.history)?v.history.slice(0,30).filter(r=>r&&['romaji','kana'].includes(r.mode)&&Object.hasOwn(DIFF,r.diff)).map(r=>({mode:r.mode,diff:r.diff,score:bounded(r.score),combo:bounded(r.combo),cpm:bounded(r.cpm),accuracy:bounded(r.accuracy,100),date:bounded(r.date),grade:typeof r.grade==='string'&&/^(SSS|SS|S|A|B|C|D|F)$/.test(r.grade)?r.grade:'F'})):[];d.achievements=ACH.map(a=>a[0]).filter(k=>Array.isArray(v.achievements)&&v.achievements.includes(k));let s=v.settings||{};if(['romaji','kana'].includes(s.mode))d.settings.mode=s.mode;if(Object.hasOwn(DIFF,s.diff))d.settings.diff=s.diff;for(let k of ['sfx','music'])if(typeof s[k]==='number')d.settings[k]=bounded(s[k],100);for(let k of ['mute','shake'])if(typeof s[k]==='boolean')d.settings[k]=s[k];if(['OFF','LOW','HIGH','MAX'].includes(s.effect))d.settings.effect=s.effect;return d}
export function scoreChar(combo,diff){return Math.round(100*tier(combo)[3]*DIFF[diff].mult)}
export function settle(data,run){let key=run.mode+':'+run.diff,old=data.records[key]||{score:0,combo:0,cpm:0,accuracy:0};let previous=old.score,record=run.score>previous,oldRank=rank(data.xp).cur[0];let xp=Math.floor(run.score/100*(run.accuracy/100));data.xp+=xp;data.plays++;data.totalChars+=run.chars;data.records[key]={score:Math.max(old.score,run.score),combo:Math.max(old.combo,run.combo),cpm:Math.max(old.cpm,run.cpm),accuracy:Math.max(old.accuracy,run.accuracy)};data.history.unshift({...run});data.history=data.history.slice(0,30);let conditions=[true,run.accuracy===100&&run.chars>=10,run.combo>=50,run.combo>=75,run.combo>=100,run.cpm>=180,record,rank(data.xp).cur[0]==='SSS'];let unlocked=ACH.filter((a,i)=>conditions[i]&&!data.achievements.includes(a[0]));data.achievements.push(...unlocked.map(a=>a[0]));return {xp,previous,record,unlocked,rankUp:rank(data.xp).cur[0]!==oldRank}}
