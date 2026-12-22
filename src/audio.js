/* All sound is synthesized here at run time: no samples, no third-party music. */
function makeAudio(){
  let ac=null,master,music,fx,muted=false,timer=null,next=0,beat=0,heat=0,scene=0,playing=false,noiseBuf=null
  const hz=n=>440*2**((n-69)/12)
  function ensure(){
    if(!ac){
      try{ac=new(window.AudioContext||window.webkitAudioContext)()}catch(e){return false}
      master=ac.createGain();master.gain.value=muted?0:.8
      const lim=ac.createDynamicsCompressor();lim.threshold.value=-9;lim.ratio.value=8
      music=ac.createGain();music.gain.value=.5;fx=ac.createGain();fx.gain.value=.9
      music.connect(master);fx.connect(master);master.connect(lim);lim.connect(ac.destination)
      noiseBuf=ac.createBuffer(1,ac.sampleRate*.5,ac.sampleRate)
      const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1
      api.node=lim;api.ctx=ac
    }
    if(ac.state==='suspended')ac.resume().catch(()=>{})
    return true
  }
  function osc(out,type,f0,f1,at,d,v,attack=.005){
    const o=ac.createOscillator(),a=ac.createGain()
    o.type=type;o.frequency.setValueAtTime(f0,at);if(f1!==f0)o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),at+d*.85)
    a.gain.setValueAtTime(0,at);a.gain.linearRampToValueAtTime(v,at+attack);a.gain.exponentialRampToValueAtTime(.0001,at+d)
    o.connect(a);a.connect(out);o.start(at);o.stop(at+d+.02)
  }
  function hiss(out,at,d,v,type,f0,f1=f0,q=.8){
    const s=ac.createBufferSource(),b=ac.createBiquadFilter(),a=ac.createGain()
    s.buffer=noiseBuf;s.loop=true;b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f0,at);b.frequency.exponentialRampToValueAtTime(f1,at+d)
    a.gain.setValueAtTime(v,at);a.gain.exponentialRampToValueAtTime(.0001,at+d)
    s.connect(b);b.connect(a);a.connect(out);s.start(at,Math.random()*.3);s.stop(at+d+.02)
  }
  /* Seaside surf shuffle. Four bars, sixteen eighths of melody, one key change per scene. */
  const roots=[45,41,48,43],tune=[69,72,76,0,74,72,69,0, 65,69,72,0,74,72,0,69, 67,72,76,79,0,76,74,72, 71,0,74,71,67,0,71,74]
  function eighth(i,at,len){
    const bar=Math.floor(i/8)%4,s=i%8,key=[0,-2,3,1][scene%4],r=roots[bar]+key,swing=s%2?len*.16:0,T=at+swing
    if(s%4===0)osc(music,'sine',150,44,T,.2,.75)
    if(s%4===2){hiss(music,T,.13,.34,'bandpass',1900,1500);osc(music,'triangle',210,150,T,.08,.25)}
    hiss(music,T,s%2?.035:.05,s%2?.12:.075,'highpass',7800)
    osc(music,'triangle',hz(r+[0,0,12,0,7,7,12,10][s]-12),hz(r+[0,0,12,0,7,7,12,10][s]-12),T,len*.85,.42)
    if(s===3||s===6)for(const n of [12,16,19])osc(music,'sawtooth',hz(r+n+(bar===0&&n===16?-1:0)),hz(r+n+(bar===0&&n===16?-1:0)),T,.09,.045)
    const n=tune[i%32]
    if(n&&(heat>0||bar%2===0)){osc(music,'square',hz(n+key),hz(n+key),T,.17,.075);osc(music,'triangle',hz(n+key+12),hz(n+key+12),T,.12,.05)}
    if(heat>1&&n)osc(music,'sine',hz(n+key+7),hz(n+key+7),T+len/2,.09,.07)
  }
  function tick(){
    if(!ac||!playing||ac.state!=='running')return
    const len=60/(126+heat*5)/2
    if(next<ac.currentTime)next=ac.currentTime+.05
    while(next<ac.currentTime+.16){eighth(beat++,next,len);next+=len}
  }
  const cues={
    start(t){[69,74,78].forEach((n,i)=>osc(fx,'square',hz(n),hz(n),t+i*.06,.12,.1))},
    charge(t,k){osc(fx,'triangle',330*1.075**k,350*1.075**k,t,.07,.13)},
    level(t,k){osc(fx,'square',hz(70+k*5),hz(70+k*5),t,.1,.09)},
    dive(t){osc(fx,'sine',1050,230,t,.36,.2);hiss(fx,t,.34,.2,'bandpass',2600,700)},
    hit(t,k){[0,4,7,12].slice(0,k+1).forEach((n,i)=>osc(fx,'triangle',hz(76+n),hz(76+n),t+i*.065,.2,.2));hiss(fx,t,.09,.3,'highpass',2600)},
    haul(t){osc(fx,'sine',95,40,t,.5,.6);for(const j of [.42,.62])for(const n of [349,440])osc(fx,'sawtooth',n,n*.98,t+j,.16,.1);hiss(fx,t+.2,.9,.2,'lowpass',900,300)},
    nerve(t){[79,83,86,91,95].forEach((n,i)=>osc(fx,'square',hz(n),hz(n),t+.05+i*.045,.12,.085))},
    miss(t){osc(fx,'triangle',240,90,t,.3,.26)},
    swat(t){for(const n of [523,1187,1763])osc(fx,'square',n,n*.985,t,.5,.1);osc(fx,'sine',170,60,t,.2,.6);hiss(fx,t,.06,.5,'highpass',2000);osc(fx,'sawtooth',900,340,t+.1,.4,.08)},
    peek(t){osc(fx,'sine',520,720,t,.09,.16);osc(fx,'sine',620,860,t+.12,.09,.16)},
    watch(t){osc(fx,'square',190,180,t,.13,.12);osc(fx,'square',190,170,t+.16,.18,.12)},
    end(t){[74,71,67,62].forEach((n,i)=>osc(fx,'triangle',hz(n),hz(n),t+i*.15,.32,.2))},
    best(t){[74,78,81,86,81,86,90].forEach((n,i)=>osc(fx,'square',hz(n),hz(n),t+.2+i*.09,.18,.09))}
  }
  const api={
    ctx:null,node:null,ensure,
    cue(name,k){if(ac&&ac.state==='running'&&cues[name])cues[name](ac.currentTime+.002,k)},
    play(on){playing=on&&!!ac;if(playing&&!timer)timer=setInterval(tick,40);if(!playing&&timer){clearInterval(timer);timer=null}},
    tick,mood(h,s){heat=h;scene=s},restart(){beat=0;next=0},
    mute(m){muted=m;if(ac)master.gain.setTargetAtTime(m?0:.8,ac.currentTime,.02)},
    get muted(){return muted}
  }
  return api
}
