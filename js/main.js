import {WORDS} from './words.js';
import {DIFF,ACH,tier,rank,grade,normalizeKana,RomanInput,fresh,sanitize,scoreChar,settle} from './core.js';
import {Sound} from './audio.js';import {Effects} from './effects.js';
const $=id=>document.getElementById(id),fmt=n=>Number(n).toLocaleString('ja-JP'),KEY='dopa-type:v1';
let data;try{let raw=localStorage.getItem(KEY);data=raw?sanitize(JSON.parse(raw)):fresh();if(!raw&&matchMedia('(pointer:coarse)').matches)data.settings.mode='kana'}catch{data=fresh()}
const settings=data.settings,sound=new Sound(settings),fx=new Effects($('fx'),settings);
let screen='home',phase='idle',run=null,raf=0,countTimer=0,deadline=0,pausedAt=0,composition=false,kanaLast='',kanaMax=0,kanaInvalid='',lastResult=null,toastTimer=0,wordPool=[],queue=[],errorTimer=0;
function save(){try{localStorage.setItem(KEY,JSON.stringify(data));return true}catch{toast('端末内保存が利用できないため、今回の記録は保持できない場合がある。');return false}}
function toast(s){$('toast').textContent=s;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2800)}
function show(s){screen=s;document.querySelectorAll('.screen').forEach(e=>e.classList.toggle('active',e.id===s));document.body.classList.toggle('playing',s==='game');if(s!=='game')document.body.classList.remove('keyboard-open');window.scrollTo(0,0)}
function rankUI(bar,txt){let r=rank(data.xp);$(bar).style.width=r.progress*100+'%';$(txt).textContent=r.next?fmt(data.xp)+' / '+fmt(r.next[2])+' XP':'MAX RANK';return r}
function renderHome(){let r=rankUI('xpBar','xpText');$('rankLetter').textContent=r.cur[0];$('rankName').textContent=r.cur[1];let rec=data.records[settings.mode+':'+settings.diff];$('best').textContent=fmt(rec?.score||0);$('bestCombo').textContent=fmt(rec?.combo||0);$('playCount').textContent=fmt(data.plays)+' PLAYS';$('achievementCount').textContent=data.achievements.length+' / '+ACH.length;document.querySelectorAll('[data-mode]').forEach(b=>{b.classList.toggle('selected',b.dataset.mode===settings.mode);b.setAttribute('aria-pressed',b.dataset.mode===settings.mode)});document.querySelectorAll('[data-diff]').forEach(b=>{b.classList.toggle('selected',b.dataset.diff===settings.diff);b.setAttribute('aria-pressed',b.dataset.diff===settings.diff)});$('homeHint').textContent=settings.mode==='romaji'?'キーボードで入力。Enter キーでも開始。':'端末の日本語キーボードで入力。漢字変換は不要。';$('historyList').replaceChildren();if(!data.history.length){let e=document.createElement('p');e.className='empty';e.textContent='プレイするとここに記録が残る。';$('historyList').append(e)}for(let r of data.history.slice(0,5)){let e=document.createElement('div');e.className='run';let a=document.createElement('span'),b=document.createElement('span'),c=document.createElement('strong');a.textContent=r.grade+' / '+r.diff.toUpperCase().slice(0,4);b.textContent=(r.mode==='kana'?'かな':'ローマ字')+' · '+r.accuracy+'%';c.textContent=fmt(r.score);e.append(a,b,c);$('historyList').append(e)}$('achievementList').replaceChildren();for(let [id,name,desc,symbol] of ACH){let e=document.createElement('div');e.className='achievement'+(data.achievements.includes(id)?' unlocked':'');e.title=desc;e.setAttribute('aria-label',name+' '+desc+' '+(data.achievements.includes(id)?'解除済み':'未解除'));let b=document.createElement('b');b.textContent=symbol;e.append(b,document.createTextNode(name));$('achievementList').append(e)}}
function shuffle(a){let b=[...a];for(let i=b.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b}
function draw(){if(!queue.length){queue=shuffle(wordPool);if(queue.at(-1)===run?.word&&queue.length>1)[queue[0],queue[queue.length-1]]=[queue.at(-1),queue[0]]}return queue.pop()}
function nextWord(){run.word=run.next||draw();run.next=draw();run.roman=new RomanInput(run.word);kanaLast='';kanaMax=0;kanaInvalid='';composition=false;$('kanaInput').value='';renderWord()}
function piece(el,done,remaining){el.replaceChildren();if(done){let s=document.createElement('span');s.className='done';s.textContent=done;el.append(s)}if(remaining){let s=document.createElement('span');s.className='current';s.textContent=remaining[0];el.append(s,document.createTextNode(remaining.slice(1)))}}
function renderWord(){let n=run.mode==='romaji'?run.roman.kanaDone:kanaMax;piece($('word'),run.word.slice(0,n),run.word.slice(n));if(run.mode==='romaji'){piece($('roman'),run.roman.typed,run.roman.hint())}else $('roman').replaceChildren();$('next').textContent='NEXT  /  '+run.next}
function stats(){let acc=run.correct+run.misses?100*run.correct/(run.correct+run.misses):100;return {acc}}
function renderStats(){let t=tier(run.combo);$('score').textContent=fmt(run.score);$('combo').textContent=run.combo;$('multiplier').textContent='×'+t[3].toFixed(1);$('stage').textContent=phase==='countdown'?'GET READY':run.combo===0?'TYPE TO START':t[0]===0?'COMBO':t[1];let visual=settings.effect!=='OFF'&&!fx.reduced.matches;$('arena').style.setProperty('--active',visual?t[2]:'#a58aff');$('arena').classList.toggle('fever',visual&&run.combo>=50);$('arena').classList.toggle('overdrive',visual&&run.combo>=75);$('accuracy').textContent='ACCURACY '+stats().acc.toFixed(1)+'%';$('wordCount').textContent=run.words+' WORDS';$('speed').textContent=run.chars*2+' CPM'}
function onMilestone(t){sound.milestone(t[0]);if(settings.effect==='OFF'||fx.reduced.matches)return;let e=$('milestone');e.textContent=t[1];e.classList.remove('pop');void e.offsetWidth;e.classList.add('pop');fx.burst($('word'),run.combo,true);if(settings.shake&&settings.effect!=='LOW'){$('arena').classList.remove('shake');void $('arena').offsetWidth;$('arena').classList.add('shake')}}
function correct(n){for(let i=0;i<n;i++){run.combo++;run.chars++;run.maxCombo=Math.max(run.maxCombo,run.combo);run.score+=scoreChar(run.combo,run.diff);let t=tier(run.combo);if(t[0]===run.combo&&run.combo>=5)onMilestone(t)}if(n)fx.burst($('word'),run.combo);renderStats()}
function miss(count=1){run.combo=0;run.misses+=count;sound.error();$('feedback').textContent='MISS — コンボリセット';$('arena').classList.add('error');clearTimeout(errorTimer);errorTimer=setTimeout(()=>{$('feedback').textContent='';$('arena').classList.remove('error')},450);renderStats()}
function completeWord(){run.words++;sound.word();fx.burst($('word'),run.combo,true);nextWord();renderStats()}
function validTime(){if(phase!=='running')return false;if(performance.now()>=deadline){finish();return false}return true}
function onRoman(k){if(!validTime())return;let r=run.roman.key(k);if(r.ok){run.correct++;sound.key(run.combo);correct(r.added);renderWord();if(r.complete)completeWord()}else miss()}
function onKana(force=false){if(!validTime()||composition)return;let input=$('kanaInput'),v=normalizeKana(input.value);if(v===kanaLast&&!force)return;let prefix=0;while(prefix<v.length&&prefix<run.word.length&&v[prefix]===run.word[prefix])prefix++;if(prefix>kanaMax){let n=prefix-kanaMax;kanaMax=prefix;run.correct+=n;sound.key(run.combo);correct(n)}if(v.length>prefix){let invalid=v.slice(prefix);if(invalid!==kanaInvalid){let delta=Math.max(1,invalid.length-kanaInvalid.length);miss(delta);kanaInvalid=invalid}}else kanaInvalid='';kanaLast=v;renderWord();if(v===run.word)completeWord()}
function start(){if(phase!=='idle'||screen==='game')return;let {min,max}=DIFF[settings.diff];wordPool=WORDS.filter(w=>w.length>=min&&w.length<=max);queue=[];run={mode:settings.mode,diff:settings.diff,score:0,combo:0,maxCombo:0,chars:0,correct:0,misses:0,words:0,next:null,word:null};phase='countdown';sound.unlock();show('game');$('inputWrap').classList.toggle('visible',run.mode==='kana');$('gameHint').textContent=run.mode==='kana'?'ひらがな入力。変換中は判定しない。':'ローマ字で入力。入力方法は複数対応。';$('feedback').textContent='';$('arena').classList.remove('error','shake');$('milestone').classList.remove('pop');$('time').textContent='30.00';$('timeBar').style.width='100%';nextWord();renderStats();if(run.mode==='kana')$('kanaInput').focus({preventScroll:true});else document.activeElement?.blur();let startAt=performance.now()+3000;const step=()=>{if(phase!=='countdown')return;let n=Math.ceil((startAt-performance.now())/1000);if(n<=0){$('countdown').classList.remove('visible');phase='running';$('kanaInput').value='';composition=false;kanaLast='';deadline=performance.now()+30000;sound.count(true);sound.start();renderStats();raf=requestAnimationFrame(tick);return}if($('countdown').textContent!==String(n)||!$('countdown').classList.contains('visible')){sound.count(false);$('countdown').textContent=n;$('countdown').classList.add('visible')}countTimer=setTimeout(step,Math.min(100,Math.max(10,startAt-performance.now())))};step()}
function tick(now){if(phase!=='running')return;let left=Math.max(0,deadline-now);$('time').textContent=(left/1000).toFixed(2);$('timeBar').style.width=left/300+'%';if(left<=0)finish();else raf=requestAnimationFrame(tick)}
function cleanup(){cancelAnimationFrame(raf);clearTimeout(countTimer);clearTimeout(errorTimer);sound.stop();fx.clear();$('countdown').classList.remove('visible');$('kanaInput').blur();document.body.classList.remove('keyboard-open');phase='idle'}
function finish(){if(phase!=='running')return;cleanup();let acc=run.correct+run.misses?100*run.correct/(run.correct+run.misses):0;let result={mode:run.mode,diff:run.diff,score:run.score,combo:run.maxCombo,cpm:run.chars*2,accuracy:Math.floor(acc*100)/100,chars:run.chars,words:run.words,date:Date.now(),grade:grade(run.chars*2,acc)};let meta=settle(data,result);lastResult=result;save();show('results');sound.finish(meta.record);$('grade').textContent=result.grade;$('finalScore').textContent=fmt(result.score);$('recordLabel').hidden=!meta.record;$('comparison').textContent=meta.record?'自己ベスト ＋'+fmt(result.score-meta.previous):'自己ベストとの差 '+fmt(result.score-meta.previous);$('resultMetrics').replaceChildren();for(let [label,value] of [['正確率',result.accuracy.toFixed(1)+'%'],['正解文字数',result.chars],['正解単語数',result.words],['最大コンボ',result.combo],['入力速度',result.cpm+' CPM'],['難易度',result.diff.toUpperCase()]]){let e=document.createElement('div');e.className='metric';let l=document.createElement('label');l.textContent=label;let s=document.createElement('strong');s.textContent=value;e.append(l,s);$('resultMetrics').append(e)}$('earnedXP').textContent='+'+fmt(meta.xp)+' XP';let r=rankUI('resultXPBar','resultXPText');$('resultRank').textContent=r.cur[0]+' / '+r.cur[1];$('rankUp').textContent=meta.rankUp?'RANK UP!':'';$('newAchievements').textContent=meta.unlocked.length?'実績解除：'+meta.unlocked.map(a=>a[1]).join(' / '):'';$('shareStatus').textContent='';if(meta.record||meta.rankUp)fx.burst($('grade'),100,true);renderHome()}
function abort(){cleanup();if($('quitDialog').open)$('quitDialog').close();show('home');renderHome()}
function pause(){if(phase==='countdown'){abort();toast('カウントダウンを中止した。');return}if(phase!=='running')return;if(performance.now()>=deadline){finish();return}pausedAt=performance.now();phase='paused';cancelAnimationFrame(raf);sound.music.pause();$('quitDialog').showModal()}
function resume(){if(phase!=='paused')return;$('quitDialog').close();deadline+=performance.now()-pausedAt;phase='running';if(!settings.mute&&settings.music>0)sound.music.play().catch(()=>{});if(run.mode==='kana')$('kanaInput').focus({preventScroll:true});raf=requestAnimationFrame(tick)}
$('start').onclick=start;$('retry').onclick=start;$('backHome').onclick=()=>{show('home');renderHome()};$('quit').onclick=pause;$('confirmQuit').onclick=abort;$('cancelQuit').onclick=resume;$('quitDialog').addEventListener('cancel',e=>{e.preventDefault();resume()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&screen==='game'&&phase!=='idle'){abort();toast('画面を離れたため、プレイを中断した。')}});
document.addEventListener('keydown',e=>{if($('settings').open||$('quitDialog').open||e.ctrlKey||e.metaKey||e.altKey)return;if(screen==='home'&&e.key==='Enter'&&e.target===document.body){e.preventDefault();start();return}if(screen==='game'&&e.key==='Escape'){e.preventDefault();pause();return}if(screen==='game'&&phase==='running'&&run.mode==='romaji'&&/^[a-zA-Z'\-]$/.test(e.key)&&!e.isComposing){e.preventDefault();if(!e.repeat)onRoman(e.key.toLowerCase())}});
$('kanaInput').addEventListener('compositionstart',()=>{composition=true});$('kanaInput').addEventListener('compositionend',()=>{composition=false;onKana()});$('kanaInput').addEventListener('input',e=>{if(phase==='countdown'){if(!e.isComposing)$('kanaInput').value='';return}if(!e.isComposing&&!composition)onKana()});$('kanaInput').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing&&!composition){e.preventDefault();onKana(true)}});$('submitKana').addEventListener('pointerdown',e=>e.preventDefault());$('submitKana').onclick=()=>{if(composition){$('kanaInput').blur();setTimeout(()=>{if(phase==='running'){if(!composition)onKana(true);$('kanaInput').focus({preventScroll:true})}},80);return}onKana(true);if(phase==='running')$('kanaInput').focus({preventScroll:true})};for(let evt of ['paste','drop'])$('kanaInput').addEventListener(evt,e=>{e.preventDefault();toast('タイピングで入力してね。')});
function keyboardResize(){if(screen==='game'&&window.visualViewport){document.body.classList.toggle('keyboard-open',innerHeight-visualViewport.height>100&&run?.mode==='kana')}}window.visualViewport?.addEventListener('resize',keyboardResize);
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{settings.mode=b.dataset.mode;save();renderHome()});document.querySelectorAll('[data-diff]').forEach(b=>b.onclick=()=>{settings.diff=b.dataset.diff;save();renderHome()});
$('share').onclick=async()=>{if(!lastResult)return;let r=lastResult,s='DOPA TYPE ⚡ '+fmt(r.score)+' pts / '+r.grade+'\n'+r.combo+' COMBO · '+r.accuracy+'% · '+r.cpm+' CPM\n'+r.diff.toUpperCase()+' / '+(r.mode==='kana'?'かな':'ローマ字')+'\n'+location.href;try{if(navigator.share)await navigator.share({text:s});else if(navigator.clipboard)await navigator.clipboard.writeText(s);else throw Error();$('shareStatus').textContent='共有内容を準備した。'}catch(e){if(e.name!=='AbortError')$('shareStatus').textContent=s}};
function settingsUI(){for(let k of ['sfx','music']){$(k).value=settings[k];$(k+'Val').textContent=settings[k]+'%'}$('mute').checked=settings.mute;$('effect').value=settings.effect;$('shake').checked=settings.shake}
$('settingsBtn').onclick=()=>{settingsUI();$('settingsStatus').textContent='';$('settings').showModal()};for(let k of ['sfx','music','mute','effect','shake'])$(k).addEventListener('input',()=>{settings[k]=['mute','shake'].includes(k)?$(k).checked:['sfx','music'].includes(k)?Number($(k).value):$(k).value;settingsUI();sound.sync();save()});
$('exportData').onclick=()=>{let b=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download='dopa-type-save.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)};
$('importData').onclick=()=>$('importFile').click();$('importFile').onchange=async e=>{let f=e.target.files?.[0];if(!f)return;try{if(f.size>500000)throw Error();let v=JSON.parse(await f.text());if(v.version!==1||!v.settings||!v.records||!Array.isArray(v.history))throw Error();if(!confirm('現在の記録を上書きする？'))return;let d=sanitize(v);Object.assign(settings,d.settings);data={...d,settings};save();renderHome();settingsUI();$('settingsStatus').textContent='読み込み完了。'}catch{$('settingsStatus').textContent='読み込めないファイル。'}finally{e.target.value=''}};
$('resetData').onclick=()=>{if(confirm('全記録と設定を初期化する？ この操作は元に戻せない。')){let d=fresh();Object.assign(settings,d.settings);data={...d,settings};save();settingsUI();renderHome();$('settingsStatus').textContent='初期化完了。'}};
renderHome();if('serviceWorker'in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('./sw.js').catch(()=>{});

// KLAB8 public links. No input or result is included in a share URL.
;(()=>{
 const host=document.querySelector('footer');
 if(!host)return;
 const url='https://klab8.github.io/dopa-type/';
 const name=document.title.split(/[｜|]/)[0].trim();
 const make=(tag,label,parent)=>{
  const el=document.createElement(tag);
  el.textContent=label;
  if(tag==='button')el.type='button';
  parent.append(el);return el
 };
 const open=make('button','URLを共有',host);
 open.className='kl-share';open.setAttribute('aria-haspopup','dialog');
 const box=make('dialog','',document.body);
 box.id='kl-links';box.setAttribute('aria-labelledby','kl-title');
 const close=make('button','閉じる',box);close.onclick=()=>box.close();
 make('h2','公開URLを共有',box).id='kl-title';
 make('p','入力内容や結果は共有されません。',box);
 const field=make('input','',box);field.readOnly=true;field.value=url;field.setAttribute('aria-label','公開URL');
 const row=make('div','',box);
 const copy=make('button','コピー',row);
 for(const [label,prefix] of [['X','https://twitter.com/intent/tweet?url='],['LINE','https://social-plugins.line.me/lineit/share?url=']]){
  const a=make('a',label,row);a.href=prefix+encodeURIComponent(url);a.target='_blank';a.rel='noopener noreferrer'
 }
 const status=make('p','',box);status.setAttribute('role','status');
 copy.onclick=async()=>{try{await navigator.clipboard.writeText(url);status.textContent='コピーしました。'}catch{field.select();status.textContent='選択したURLをコピーしてください。'}};
 const show=()=>{status.textContent='';box.showModal()};
 open.onclick=show;
 const canvas=make('canvas','',box);canvas.width=1080;canvas.height=600;
 canvas.setAttribute('role','img');
 const download=make('button','結果画像を保存',box);
 const read=id=>document.getElementById(id)?.textContent.trim()||'';
 const preview=()=>{
  const value=document.getElementById('results').getClientRects().length ? read('finalScore')+' pts · '+read('grade') : '';
  canvas.hidden=download.hidden=!value;if(!value)return;
  canvas.setAttribute('aria-label',name+' '+value);
  const g=canvas.getContext('2d');
  g.fillStyle='#141614';g.fillRect(0,0,1080,600);
  g.fillStyle='#d4ff40';g.fillRect(64,62,15,52);g.font='bold 54px sans-serif';g.fillText('KLAB8',99,110);
  g.fillStyle='white';g.font='bold 46px sans-serif';g.fillText(name,64,232,950);
  g.fillStyle='#d4ff40';g.font='bold 88px sans-serif';g.fillText(value,64,367,948);
  g.fillStyle='white';g.font='34px sans-serif';g.fillText(url,64,524,950)
 };
 download.onclick=()=>canvas.toBlob(blob=>{
  if(!blob){status.textContent='画像を作成できませんでした。';return}
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='KLAB8-result.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
 });
 open.onclick=()=>{preview();show()};
 const saveResult=make('button','結果画像を保存',document.getElementById('share').parentElement);saveResult.className='secondary';saveResult.onclick=open.onclick;
})();
