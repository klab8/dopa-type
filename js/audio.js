// Low-latency synthesized interface sounds; original soundtrack is a local MP3.
export class Sound{
 constructor(settings){this.settings=settings;this.ctx=null;this.music=new Audio('./assets/round.mp3');this.music.preload='auto';this.music.loop=false;this.music.onerror=()=>{}}
 unlock(){try{this.ctx??=new (window.AudioContext||window.webkitAudioContext)();this.ctx.resume().catch(()=>{})}catch{}}
 sync(){this.music.volume=this.settings.mute?0:this.settings.music/100*.8;if(this.gain)this.gain.gain.value=this.settings.mute?0:this.settings.sfx/100*.38}
 start(){this.unlock();this.sync();this.music.currentTime=0;if(!this.settings.mute&&this.settings.music>0)this.music.play().catch(()=>{})}
 stop(){this.music.pause();try{this.music.currentTime=0}catch{}}
 tone(f,end,dur=.08,type='sine',delay=0,amp=.2){if(!this.ctx||this.settings.mute||!this.settings.sfx)return;let c=this.ctx,t=c.currentTime+delay,o=c.createOscillator(),g=c.createGain();if(!this.gain){this.gain=c.createGain();this.gain.connect(c.destination);this.sync()}o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(end,t+dur);g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(amp,t+.008);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g).connect(this.gain);o.start(t);o.stop(t+dur+.01)}
 key(c){let f=320+Math.min(c,80)*5;this.tone(f,f*1.5,.065,'triangle',0,.19)}
 error(){this.tone(150,75,.11,'triangle',0,.22)}
 word(){this.tone(720,1200,.12,'sine',0,.18)}
 count(go){this.tone(go?530:350,go?1000:450,.18,'triangle',0,.27)}
 milestone(n){this.tone(360+n*3,1200+n*4,.33,'triangle',0,.20);this.tone(100,55,.28,'sine',0,.27)}
 finish(record){this.tone(record?480:440,record?1260:180,.42,'triangle',0,.25)}
}
