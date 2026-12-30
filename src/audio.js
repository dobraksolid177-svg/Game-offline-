let ac,mg,sg,eng,engG;
export function initAudio(s){
 if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();mg=ac.createGain();sg=ac.createGain();mg.connect(ac.destination);sg.connect(ac.destination);
  const buf=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),d=buf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const wind=ac.createBufferSource(),f=ac.createBiquadFilter(),wg=ac.createGain();wind.buffer=buf;wind.loop=true;f.frequency.value=350;wg.gain.value=.08;wind.connect(f).connect(wg).connect(sg);wind.start();
  eng=ac.createOscillator();eng.type='sawtooth';engG=ac.createGain();engG.gain.value=0;eng.connect(engG).connect(sg);eng.start();
  let n=0;const notes=[220,277,330,415,370,330,277,247];setInterval(()=>tone(notes[n++%8],1.4,mg,.15),900);}
 ac.resume();volume(s);
}
export function volume(s){if(ac){mg.gain.value=s.music;sg.gain.value=s.sfx}}
function tone(f,t,out,v,type='sine'){if(!ac||ac.state!=='running')return;const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(v,ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+t);o.connect(g).connect(out);o.start();o.stop(ac.currentTime+t)}
export const sfx=(f,t=.15,v=.25,type)=>tone(f,t,sg,v,type);
export function engine(speed){if(ac){engG.gain.value=speed===null?0:.05;eng.frequency.value=50+Math.abs(speed||0)*4}}
export const pauseAudio=()=>ac&&ac.suspend();
