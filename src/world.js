import * as THREE from 'three';
export const riverX=z=>25*Math.sin(z/45);
export function height(x,z){
 const r=Math.hypot(x,z);let h=4+3*Math.sin(x/23)*Math.cos(z/19);
 h+=38*Math.exp(-((x-90)**2+(z+90)**2)/1500)+24*Math.exp(-((x+100)**2+(z+80)**2)/900);
 const road=Math.max(0,1-Math.max(0,Math.abs(z)-6)/14);h+=(3-h)*road;
 if(Math.abs(x-riverX(z))<9||Math.hypot(x+60,z-80)<24)h=-3;
 return r>170?h-(r-170)*.5:h;
}
export const onBridge=(x,z)=>Math.abs(z)<5&&Math.abs(x-riverX(0))<13;
export const ground=(x,z)=>onBridge(x,z)?3:height(x,z);
export const mat=c=>new THREE.MeshLambertMaterial({color:c});
export function box(parent,w,h,d,c,x=0,y=0,z=0){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c));m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m}
export function buildWorld(scene){
 const g=new THREE.PlaneGeometry(420,420,140,140);g.rotateX(-Math.PI/2);const p=g.attributes.position,col=[],c=new THREE.Color();
 for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),h=height(x,z);p.setY(i,h);c.set(h<1.5?0xc2ad75:h>24?0xeeeeee:h>14?0x6d665e:Math.abs(z)<4?0x333338:0x3f7d3a);col.push(c.r,c.g,c.b)}
 g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.computeVertexNormals();
 const land=new THREE.Mesh(g,new THREE.MeshLambertMaterial({vertexColors:true}));land.receiveShadow=true;scene.add(land);
 const water=new THREE.Mesh(new THREE.PlaneGeometry(1500,1500),new THREE.MeshLambertMaterial({color:0x1d6fa8,transparent:true,opacity:.82}));water.rotation.x=-Math.PI/2;scene.add(water);
 box(scene,26,.6,10,0x7a5230,riverX(0),2.7,0);for(const s of[-5,5])box(scene,26,1,.4,0xd9b45b,riverX(0),3.5,s);
 [[-55,-16],[-72,-15],[-88,17],[-64,19],[-38,-18]].forEach(([x,z],i)=>{const y=height(x,z);box(scene,9,8,8,[0xc9b79c,0x8fa3b8,0xb56b55][i%3],x,y+3,z);const r=new THREE.Mesh(new THREE.ConeGeometry(7,4,4),mat(0x5a2e24));r.position.set(x,y+9,z);r.rotation.y=Math.PI/4;scene.add(r)});
 const trees=new THREE.InstancedMesh(new THREE.ConeGeometry(2.2,7,6),mat(0x1f5a30),260),o=new THREE.Object3D();let n=0;
 for(let i=1;n<260&&i<4000;i++){const x=(i*73.7%340)-170,z=(i*151.3%340)-170,h=height(x,z);if(h<2||h>18||Math.abs(z)<12||Math.hypot(x+40,z)<12)continue;o.position.set(x,h+3,z);o.updateMatrix();trees.setMatrixAt(n++,o.matrix)}
 trees.count=n;scene.add(trees);
}
