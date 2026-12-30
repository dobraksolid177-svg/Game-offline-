import * as THREE from 'three';
import {buildWorld,ground,height,onBridge,box,mat} from './world.js';
import {fresh,load,save} from './storage.js';
import {initAudio,volume,sfx,engine,pauseAudio} from './audio.js';
const $=s=>document.querySelector(s);
let renderer;
try{renderer=new THREE.WebGLRenderer({canvas:$('#c'),antialias:false,powerPreference:'high-performance'})}
catch(e){$('#list').textContent='Perangkat atau browser ini tidak mendukung WebGL.';throw e}
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(65,1,.5,600);
scene.fog=new THREE.Fog(0x87b9e8,70,330);scene.background=new THREE.Color();
const sun=new THREE.DirectionalLight(0xfff0cc,2),amb=new THREE.HemisphereLight(0xbcd8ff,0x34402a,1.2);
sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-50,right:50,top:50,bottom:-50,far:300});scene.add(sun,sun.target,amb);
buildWorld(scene);
let S=load()||fresh(),running=false,veh=null,vy=0,jumping=false,yaw=Math.PI/2,pitch=.35,clock=0,last=0,stepT=0,msgT;
const skins=[0x2f6fd0,0xb8324a,0xd9b45b],names=['Penjelajah Biru','Pengelana Merah','Pemburu Emas'];
const hero=new THREE.Group(),body=box(hero,1,1.2,.6,skins[0],0,1.6);box(hero,.7,.7,.7,0xe0ac80,0,2.6);
const limb=(x,y,c)=>{const g=new THREE.Group();g.position.set(x,y,0);box(g,.3,1,.3,c,0,-.5);hero.add(g);return g};
const legs=[limb(-.25,1,0x222a3a),limb(.25,1,0x222a3a)],arms=[limb(-.66,2.1,0xe0ac80),limb(.66,2.1,0xe0ac80)];scene.add(hero);
function vehicle(name,x,z,color,speed,w,l){const g=new THREE.Group();box(g,w,.8,l,color,0,1);if(w>1)box(g,w*.8,.8,l*.4,0x10182a,0,1.8,-.3);
 for(const sx of w>1?[-w/2,w/2]:[0])for(const sz of[-l*.33,l*.33])box(g,.4,1,1,0x111111,sx,.5,sz);
 g.position.set(x,ground(x,z),z);g.rotation.y=Math.PI/2;scene.add(g);return{g,name,speed,v:0}}
const cars=[vehicle('Mobil',-46,-3,0xaa2233,28,2.4,4.4),vehicle('Motor',-52,3,0xd9b45b,36,.7,2.6),vehicle('Buggy Eksplorasi',-34,3,0x1f8a8a,22,2.8,3.6)];
const items=[];
function item(id,type,x,z){const geo=type==='coin'?new THREE.CylinderGeometry(.8,.8,.2,12):new THREE.OctahedronGeometry(1);const m=new THREE.Mesh(geo,mat(type==='coin'?0xffc928:0x55ddff));m.position.set(x,ground(x,z)+1.6,z);if(type==='coin')m.rotation.x=Math.PI/2;scene.add(m);items.push({id,type,m})}
for(let i=0;i<24;i++)item('c'+i,'coin',-30+i*6.5,i%2?3:-3);
[[-45,35],[-90,-40],[50,40],[70,-30],[20,90],[-20,-90],[110,20]].forEach(([x,z],i)=>item('k'+i,'crystal',x,z));
const goals=[{t:'Kumpulkan 5 kristal',done:()=>S.crystals>=5},{t:'Capai mercusuar di timur',at:[140,0]},{t:'Daki puncak gunung',at:[90,-90]}];
const rings=goals.map(q=>{if(!q.at)return null;const r=new THREE.Mesh(new THREE.TorusGeometry(4,.4,8,24),mat(0x5aa9ff));r.position.set(q.at[0],ground(...q.at)+4,q.at[1]);scene.add(r);return r});
box(scene,4,20,4,0xf3ead2,146,ground(146,0)+9,0);box(scene,5,3,5,0xffd766,146,ground(146,0)+20,0);
const rain=new THREE.Points(new THREE.BufferGeometry().setFromPoints(Array.from({length:600},()=>new THREE.Vector3(Math.random()*60-30,Math.random()*30,Math.random()*60-30))),new THREE.PointsMaterial({color:0xaaccee,size:.2}));scene.add(rain);
function say(t){$('#msg').textContent=t;clearTimeout(msgT);msgT=setTimeout(()=>$('#msg').textContent='',2500)}
function award(a){if(!S.ach.includes(a)){S.ach.push(a);say('🏆 Achievement: '+a);sfx(880,.5)}}
function reward(coins,xp){S.coins+=coins;S.xp+=xp}
function place(){hero.position.set(S.x,ground(S.x,S.z),S.z);body.material.color.set(skins[S.skin]);veh=null;hero.visible=true;items.forEach(i=>i.m.visible=!S.got.includes(i.id))}
function quality(){const hi=S.quality==='high';renderer.setPixelRatio(hi?Math.min(devicePixelRatio,2):1);renderer.shadowMap.enabled=hi;sun.castShadow=hi;scene.traverse(o=>o.material&&(o.material.needsUpdate=true));resize()}
function resize(){renderer.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()}
addEventListener('resize',resize);
const keys={},joy={x:0,y:0};
addEventListener('keydown',e=>{if(e.code==='Escape'){running?pause():!$('#hud').hidden&&resume();return}keys[e.code]=1;if(e.code==='KeyE'&&!e.repeat&&running)interact();if(e.code==='Space')e.preventDefault()});
addEventListener('keyup',e=>keys[e.code]=0);addEventListener('blur',()=>{for(const k in keys)keys[k]=0});
document.querySelectorAll('[data-k]').forEach(b=>{const k=b.dataset.k;b.onpointerdown=()=>{keys[k]=1;if(k==='KeyE')interact()};b.onpointerup=b.onpointercancel=b.onpointerleave=()=>keys[k]=0});
const J=$('#joy');let jid=null;
J.onpointerdown=e=>{jid=e.pointerId;J.setPointerCapture(jid);stick(e)};J.onpointermove=e=>e.pointerId===jid&&stick(e);
J.onpointerup=J.onpointercancel=()=>{jid=null;joy.x=joy.y=0;J.firstChild.style.transform=''};
function stick(e){const r=J.getBoundingClientRect();let x=(e.clientX-r.left-60)/45,y=(e.clientY-r.top-60)/45,l=Math.max(1,Math.hypot(x,y));joy.x=x/l;joy.y=y/l;J.firstChild.style.transform=`translate(${joy.x*35}px,${joy.y*35}px)`}
let look=null;const C=$('#c');
C.onpointerdown=e=>{look={id:e.pointerId,x:e.clientX,y:e.clientY};C.setPointerCapture(e.pointerId)};
C.onpointermove=e=>{if(!look||e.pointerId!==look.id)return;yaw-=(e.clientX-look.x)*.006;pitch=Math.min(1.2,Math.max(.05,pitch+(e.clientY-look.y)*.004));look.x=e.clientX;look.y=e.clientY};
C.onpointerup=C.onpointercancel=()=>look=null;
function interact(){
 if(veh){hero.position.x=veh.g.position.x;hero.position.z=veh.g.position.z+3;if(height(hero.position.x,hero.position.z)<0&&!onBridge(hero.position.x,hero.position.z))hero.position.z-=3;veh.v=0;veh=null;hero.visible=true;sfx(300);return}
 const v=cars.find(v=>v.g.position.distanceTo(hero.position)<6);
 if(v){veh=v;hero.visible=false;award('Pengemudi');say('Mengendarai '+v.name+'. Tekan Aksi untuk turun.');sfx(520)}else say('Dekati kendaraan lalu tekan Aksi.')}
function update(dt){
 const ix=(keys.KeyD?1:0)-(keys.KeyA?1:0)||joy.x,iz=(keys.KeyW?1:0)-(keys.KeyS?1:0)||-joy.y,run=keys.ShiftLeft||keys.ShiftRight;
 let pos=hero.position,swing=0;
 if(veh){const g=veh.g;veh.v+=(iz*veh.speed*(run?1.3:1)-veh.v)*Math.min(1,dt*1.5);g.rotation.y-=ix*dt*1.8*Math.max(-1,Math.min(1,veh.v/8));
  const x=g.position.x+Math.sin(g.rotation.y)*veh.v*dt,z=g.position.z+Math.cos(g.rotation.y)*veh.v*dt;
  if(ground(x,z)>(veh.name[0]==='B'?-4:.3)&&Math.hypot(x,z)<185){g.position.set(x,Math.max(0,ground(x,z)),z)}else veh.v=0;
  pos=g.position;hero.position.copy(pos);engine(veh.v);
 }else{engine(null);const l=Math.hypot(ix,iz);
  if(l>.1){const sp=(run?14:7)*dt/Math.max(1,l),dx=(-Math.sin(yaw)*iz+Math.cos(yaw)*ix)*sp,dz=(-Math.cos(yaw)*iz-Math.sin(yaw)*ix)*sp;
   if(Math.hypot(pos.x+dx,pos.z+dz)<185){pos.x+=dx;pos.z+=dz}hero.rotation.y=Math.atan2(dx,dz);swing=Math.sin(clock*(run?14:9))*.8;
   stepT+=dt;if(!jumping&&stepT>(run?.25:.4)){stepT=0;sfx(90,.07,.2,'square')}}
  const floor=Math.max(-1,ground(pos.x,pos.z));
  if(keys.Space&&!jumping){vy=11;jumping=true;sfx(400)}
  vy-=28*dt;pos.y+=vy*dt;if(pos.y<=floor){pos.y=floor;vy=0;jumping=false}}
 legs[0].rotation.x=arms[1].rotation.x=swing;legs[1].rotation.x=arms[0].rotation.x=-swing;
 for(const i of items){i.m.rotation.z+=dt*2;if(i.m.visible&&Math.hypot(i.m.position.x-pos.x,i.m.position.z-pos.z)<3&&Math.abs(i.m.position.y-pos.y)<6){i.m.visible=false;S.got.push(i.id);sfx(i.type==='coin'?988:1320,.3);if(i.type==='coin')reward(1,5);else{S.crystals++;reward(5,30);say('Kristal masuk inventory')}award(i.type==='coin'?'Koin Pertama':'Pencari Kristal')}}
 const q=goals[S.step];
 if(q&&(q.done?q.done():Math.hypot(pos.x-q.at[0],pos.z-q.at[1])<7)){S.step++;reward(20,100);S.x=pos.x;S.z=pos.z;save(S);say('Misi selesai. Checkpoint tersimpan.');sfx(660,.8);if(S.step===goals.length)award('Penakluk Dunia Hilang')}
 if(!S.side&&S.got.filter(i=>i[0]==='c').length>=15){S.side=true;reward(30,80);say('Side mission selesai: 15 koin');sfx(700,.6)}
 rings.forEach((r,i)=>{if(r){r.visible=i===S.step;r.rotation.y+=dt}});
 const day=(clock/240+.25)%1,light=Math.max(.08,Math.sin(day*Math.PI*2)*.9+.3);
 scene.background.setRGB(.25*light,.5*light,.8*light);scene.fog.color.copy(scene.background);sun.intensity=2*light;amb.intensity=.35+light;
 sun.position.set(pos.x+Math.cos(day*6.28)*80,90,pos.z+40);sun.target.position.copy(pos);
 rain.visible=clock%150>110;rain.position.set(pos.x,pos.y,pos.z);const a=rain.geometry.attributes.position;if(rain.visible){for(let i=0;i<a.count;i++)a.setY(i,(a.getY(i)-35*dt+30)%30);a.needsUpdate=true}
 const d=veh?15:10;cam.position.set(pos.x+Math.sin(yaw)*Math.cos(pitch)*d,pos.y+2+Math.sin(pitch)*d,pos.z+Math.cos(yaw)*Math.cos(pitch)*d);
 cam.position.y=Math.max(cam.position.y,ground(cam.position.x,cam.position.z)+1);cam.lookAt(pos.x,pos.y+2,pos.z);
 $('#stat').textContent=`Level ${1+Math.floor(S.xp/200)} (XP ${S.xp})\nKoin ${S.coins} | Kristal ${S.crystals}\nMisi: ${goals[S.step]?.t||'Semua misi utama selesai'}\nSampingan: ${S.side?'selesai':'ambil 15 koin'}`;
 minimap(pos);
}
const M=$('#map').getContext('2d');
function minimap(p){const dot=(x,z,c,r=2)=>{M.fillStyle=c;M.beginPath();M.arc(70+x*.38,70+z*.38,r,0,7);M.fill()};
 M.fillStyle='#14507a';M.fillRect(0,0,140,140);dot(0,0,'#35703a',65);M.fillStyle='#333';M.fillRect(5,69,130,3);
 items.forEach(i=>i.m.visible&&dot(i.m.position.x,i.m.position.z,i.type==='coin'?'#fc3':'#5df'));cars.forEach(v=>dot(v.g.position.x,v.g.position.z,'#f55',3));
 const q=goals[S.step];if(q?.at)dot(...q.at,'#fff',5);dot(p.x,p.z,'#f0f',4)}
function frame(t){requestAnimationFrame(frame);if(t-last<1000/S.fps-2)return;const dt=Math.min(.1,(t-last)/1000);last=t;if(running){clock+=dt;update(dt)}renderer.render(scene,cam)}
function snapshot(){S.x=hero.position.x;S.z=hero.position.z;if(height(S.x,S.z)<0&&!onBridge(S.x,S.z)){S.x=-40;S.z=6}return save(S)}
function menu(entries){$('#menu').hidden=false;$('#list').replaceChildren(...entries.filter(Boolean).map(([label,fn])=>{const b=document.createElement(fn?'button':'p');b.textContent=label;if(fn)b.onclick=()=>fn(b);return b}))}
function resume(){$('#menu').hidden=true;$('#hud').hidden=false;running=true;initAudio(S)}
function pause(){running=false;engine(null);pauseAudio();for(const k in keys)keys[k]=0;menu([['Resume',resume],['Save Game',b=>b.textContent=snapshot()?'Tersimpan':'Gagal menyimpan'],['Settings',()=>settings(pause)],['Main Menu',()=>{snapshot();main()}]])}
$('#pauseBtn').onclick=pause;document.addEventListener('visibilitychange',()=>document.hidden&&running&&pause());
function settings(back){const opt=(label,key,vals)=>[`${label}: ${S[key]}`,()=>{S[key]=vals[(vals.indexOf(S[key])+1)%vals.length];save(S);volume(S);if(key==='quality')quality();settings(back)}];
 menu([opt('Grafik','quality',['low','high']),opt('FPS','fps',[30,60]),opt('Volume musik','music',[0,.3,.6,1]),opt('Volume efek','sfx',[0,.3,.6,1]),['Kembali',back]])}
let prompt_;addEventListener('beforeinstallprompt',e=>{e.preventDefault();prompt_=e});
function main(){running=false;$('#hud').hidden=true;pauseAudio();menu([
 ['START GAME',()=>{const{skin,music,sfx:fx,quality:q,fps}=S;S={...fresh(),skin,music,sfx:fx,quality:q,fps};clock=0;yaw=Math.PI/2;place();save(S);resume()}],
 load()&&['CONTINUE',()=>{S=load();place();resume()}],
 ['SETTINGS',()=>settings(main)],
 ['CHARACTER: '+names[S.skin],()=>{S.skin=(S.skin+1)%3;body.material.color.set(skins[S.skin]);if(load())save({...load(),skin:S.skin});main()}],
 ['INVENTORY & ACHIEVEMENT',()=>menu([[`Kristal: ${S.crystals} | Koin: ${S.coins}`],[S.ach.join(', ')||'Belum ada achievement'],['Kembali',main]])],
 ['INSTALL GAME',async()=>{if(prompt_){prompt_.prompt();prompt_=null}else menu([['iPhone: Safari, Bagikan, Add to Home Screen. Android/PC: menu browser, Install app.'],['Kembali',main]])}],
 ['DOWNLOAD SOURCE ZIP',()=>location.href='skybound-source.zip'],
 ['CREDITS',()=>menu([['SKYBOUND: Lost World 3D. Dibuat dengan Three.js; model dan audio prosedural.'],['Kembali',main]])]])}
place();quality();main();requestAnimationFrame(frame);
if('serviceWorker'in navigator)navigator.serviceWorker.register('service-worker.js').catch(console.warn);
