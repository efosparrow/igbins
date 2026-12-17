(()=>{if(!window.THREE)return;const T3=THREE,cv=document.createElement('canvas');cv.id='g';cv.style.cssText='position:fixed;left:0;top:0;width:100%;height:100%;z-index:-1';
let R;try{R=new T3.WebGLRenderer({canvas:cv,antialias:true})}catch(e){return}document.body.prepend(cv);document.documentElement.style.background=document.body.style.background='transparent';R.outputEncoding=T3.sRGBEncoding;
const S=new T3.Scene(),C=new T3.PerspectiveCamera(70,1,.1,160);S.fog=new T3.Fog(0x9fd4f2,45,90);S.background=new T3.Color(0x9fd4f2);
S.add(new T3.HemisphereLight(0xffffff,0x8a6a48,.7));const sun=new T3.DirectionalLight(0xfff0d0,.55);sun.position.set(4,9,5);S.add(sun);
const mat=c=>new T3.MeshLambertMaterial({color:new T3.Color(c).convertSRGBToLinear()});
const mesh=(g,c,x=0,y=0,z=0,p=S)=>{const m=new T3.Mesh(g,mat(c));m.position.set(x,y,z);p.add(m);return m};
const flat=(w,c,y)=>{const m=mesh(new T3.PlaneGeometry(w,180),c,0,y,-60);m.rotation.x=-Math.PI/2;return m};
const ground=flat(80,'#5f9b3c',-.04),road=flat(6.6,'#c4713b',0);
const B=(w,h,d)=>new T3.BoxGeometry(w,h,d);
function merge(meshes){const by=new Map();for(const m of meshes){const k=m.material.uuid;if(!by.has(k))by.set(k,[m.material,[]]);const g=(m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()).applyMatrix4(m.matrixWorld);by.get(k)[1].push(g)}
 const out=new T3.Group();for(const[mt,gs]of by.values()){const g=new T3.BufferGeometry();for(const n of['position','normal','uv','color']){if(!gs.every(q=>q.attributes[n]))continue;const a=[];for(const q of gs)for(const v of q.attributes[n].array)a.push(v);const s=gs[0].attributes[n];g.setAttribute(n,new T3.BufferAttribute(new s.array.constructor(a),s.itemSize,s.normalized))}out.add(new T3.Mesh(g,mt))}return out}
const centred=(g,scale)=>{const b=new T3.Box3().setFromObject(g),c=b.getCenter(new T3.Vector3()),w=new T3.Group();g.position.set(-c.x,-b.min.y,-c.z);const i=new T3.Group();i.add(g);i.scale.setScalar(scale);w.add(i);return w};
const chunks=[],proto={},live=new Map();let mixer,hero,acts={},cur='',ready=0;
const tex=(w,h,f,rx=1,ry=1)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'));const t=new T3.CanvasTexture(c);t.wrapS=t.wrapT=T3.RepeatWrapping;t.repeat.set(rx,ry);t.encoding=T3.sRGBEncoding;t.anisotropy=4;return t};
const speck=(g,w,h,base,cols,n,r)=>{g.fillStyle=base;g.fillRect(0,0,w,h);for(let i=0;i<n;i++){g.fillStyle=cols[i%cols.length];g.beginPath();g.ellipse(Math.random()*w,Math.random()*h,Math.random()*r+1,Math.random()*r*1.6+1,0,0,7);g.fill()}};
const dirt=tex(512,512,g=>{speck(g,512,512,'#c98a52',['#c4854d','#cd8f57','#c68750','#d29860'],900,4);for(const X of[90,180,332,420]){g.strokeStyle='#a9683766';g.lineWidth=22;g.beginPath();for(let y=0;y<=512;y+=32)g.lineTo(X+Math.sin(y/512*12.57)*7,y);g.stroke()}},1,22);
const grass=tex(256,256,g=>speck(g,256,256,'#76a93f',['#649833','#88ba4b','#9cc256','#b9a35c'],900,5),24,54);
const thatch=tex(256,256,g=>{g.fillStyle='#c79a4c';g.fillRect(0,0,256,256);for(let i=0;i<900;i++){const x=Math.random()*256,y=Math.random()*256;g.strokeStyle=['#a8782f','#e0b866','#8f6428'][i%3];g.beginPath();g.moveTo(x,y);g.lineTo(x+3,y+22);g.stroke()}},3,1);
const stripes=tex(128,32,g=>{for(let i=0;i<8;i++){g.fillStyle=i%2?'#fff4e0':'#d8433a';g.fillRect(i*16,0,16,32)}});
const tm=t=>new T3.MeshLambertMaterial({map:t});
const M={};const mm=c=>M[c]||(M[c]=mat(c));
function village(){const k=new T3.Group();const add=(g,c,x,y,z,sx=1,sy=1,sz=1)=>{const m=new T3.Mesh(g,typeof c==='string'?mm(c):c);m.position.set(x,y,z);m.scale.set(sx,sy,sz);k.add(m);return m};
const ball=new T3.SphereGeometry(1,10,8),cyl=new T3.CylinderGeometry(1,1,1,10),cone=new T3.ConeGeometry(1,1,16),box=B(1,1,1),th=tm(thatch),aw=tm(stripes);
const hut=(x,z)=>{const d=x<0?1:-1;add(box,'#c97f4e',x,1,z,2.6,2,2.6);add(box,'#8d4f2c',x,.2,z,2.7,.4,2.7);add(cone,th,x,2.75,z,2.4,1.6,2.4);add(box,'#4a2a15',x+d*1.31,.7,z,.05,1.4,.7);add(box,'#4a2a15',x+d*1.31,1.3,z-.85,.05,.4,.4);add(ball,'#a9542f',x+d*1.7,.3,z+1,.3,.35,.3)};
const leaf=new T3.SphereGeometry(1,8,6);leaf.translate(1,0,0);
const palm=(x,z,h)=>{for(let i=0;i<5;i++)add(cyl,i%2?'#8a5f36':'#9c6e40',x+i*i*.03,h*(i+.5)/5,z,.17-i*.012,h/5,.17-i*.012);for(let i=0;i<8;i++){const m=add(leaf,i%2?'#3f8c35':'#56a53f',x+.5,h,z,1.2,.07,.32);m.rotation.set(0,i*.785,-.35,'YXZ')}};
const stall=(x,z)=>{add(box,'#8a5a2e',x,.55,z,1.3,1.1,2.4);for(const a of[-.6,.6])for(const b of[-1.1,1.1])add(cyl,'#6b4222',x+a,1.35,z+b,.06,2.7,.06);const r=add(box,aw,x,2.75,z,1.8,.1,2.8);r.rotation.z=x>0?.25:-.25;
['#f5a623','#d8433a','#a8c83a','#ffd93b'].forEach((c,i)=>{for(let j=0;j<10;j++)add(ball,c,x-.4+(j%3)*.35,1.2+(j>5?.14:0),z-.9+i*.55+(j%2)*.14,.14,.14,.14)});
for(const[b,c]of[[1.7,'#f5a623'],[.6,'#ffd93b']]){const X=x-Math.sign(x)*1;add(cyl,'#b9813f',X,.28,z+b,.4,.55,.4);for(let j=0;j<7;j++)add(ball,c,X+Math.cos(j)*.2,.6,z+b+Math.sin(j)*.2,.14,.14,.14)}};
const hen=(x,z,c)=>{add(ball,c,x,.35,z,.22,.2,.3);add(ball,c,x,.6,z-.22,.12,.13,.12);add(ball,'#d8332a',x,.73,z-.22,.04,.07,.09);add(cone,'#f2a21f',x,.6,z-.36,.05,.12,.05).rotation.x=-1.57;for(const a of[-.07,.07])add(cyl,'#e89a1c',x+a,.1,z,.02,.2,.02)};
const person=(x,z,c)=>{add(cone,c,x,.75,z,.42,1.3,.42);add(ball,'#7a4a2c',x,1.55,z,.23,.25,.23);add(ball,'#201008',x,1.68,z,.25,.18,.25)};
const fence=(x,z)=>{for(let i=0;i<5;i++)add(box,'#7b4e27',x,.45,z+i,.14,.9,.14);for(const y of[.4,.72])add(box,'#946234',x,y,z+2,.08,.1,4.1)};
hut(-7,-2);hut(-8,-13);hut(7.6,-14);hut(8.2,4);fence(-4.3,-6);fence(4.3,6);stall(5,-4);palm(-6,4,5);palm(-10,-8,6);palm(6,-10,4.6);palm(11,-2,6);hen(-4.8,0,'#f4efe4');hen(-5.3,1,'#a8481f');person(-5,-9,'#e0a22c');person(5.6,1.5,'#3d6fb4');
for(const s of[-1,1])for(let i=0;i<14;i++)add(ball,i%2?'#5d9a38':'#74ad44',s*(4.6+(i*7%9)*.5),.1,-11+i*1.7,.45,.35,.45);
k.updateMatrixWorld(true);const list=[];k.traverse(o=>o.isMesh&&list.push(o));return merge(list)}
function baobab(){const g=new T3.Group();mesh(new T3.CylinderGeometry(1,1.8,6,10),'#8a6038',0,3,0,g);for(let i=0;i<14;i++){const m=mesh(new T3.SphereGeometry(2,10,8),i%2?'#4d8c34':'#63a23f',Math.cos(i*2.4)*(i%5)*1.1,6.6+Math.sin(i)*1.1,Math.sin(i*2.4)*2,g);m.scale.y=.65}g.traverse(o=>o.material&&(o.material.fog=false));g.position.set(5,0,-75);S.add(g)}
baobab();
for(let i=0;i<9;i++){const h=mesh(new T3.SphereGeometry(16,20,10),i%2?'#6f9f7a':'#86b08c',-64+i*16,-7,-100-(i%3)*6);h.material.fog=false}
for(let i=0;i<14;i++){const c=mesh(new T3.SphereGeometry(3,10,8),'#ffffff',-42+(i%7)*13+(i>6?2.5:0),24+(i%3)*4+(i>6?.8:0),-110);c.scale.set(1.7,.6,.4);c.material.fog=false}
const shade=new T3.Mesh(new T3.CircleGeometry(.55,20),new T3.MeshBasicMaterial({color:0,transparent:true,opacity:.28,depthWrite:false}));shade.rotation.x=-Math.PI/2;shade.position.y=.02;S.add(shade);
ground.material=tm(grass);road.material=tm(dirt);
for(let i=0;i<4;i++){const c=village();chunks.push(c);S.add(c)}

const L=new T3.GLTFLoader();
L.load('/3d/village.glb',g=>{g.scene.rotation.x=-Math.PI/2;g.scene.updateMatrixWorld(true);const prop=[],log=[],mango=[];
 g.scene.traverse(o=>{if(!o.isMesh)return;const n=o.name;if(/^(runner_|village_ground|wide_dirt|road_|sky_|collectible_glow|bird_)/.test(n))return;(/^(fallen_log|log_wrap)/.test(n)?log:/^mango_/.test(n)?mango:prop).push(o)});
 if(log.length)proto.log=centred(merge(log),.6);if(mango.length)proto.mango=centred(merge(mango),1.1);ready++},undefined,()=>{});
L.load('/3d/runner.glb',g=>{hero=new T3.Group();const m=g.scene;m.scale.setScalar(.6);m.rotation.y=Math.PI;m.traverse(o=>{o.frustumCulled=false;if(o.material&&o.material.metalness!==undefined){o.material.metalness=0;o.material.roughness=.85}});hero.add(m);const dress=mesh(new T3.CylinderGeometry(.2,.37,.66,16),'#c9432c',0,.8,0,hero);mesh(new T3.CylinderGeometry(.345,.374,.09,16),'#f0a52c',0,-.23,0,dress);S.add(hero);mixer=new T3.AnimationMixer(m);
 for(const a of g.animations)acts[a.name]=mixer.clipAction(a);ready++},undefined,()=>{});
const once={Jump:.76,Slide:.7,Stumble:.6};
function play(n){if(n===cur||!acts[n])return;const a=acts[n];a.reset();a.setLoop(once[n]?T3.LoopOnce:T3.LoopRepeat);a.clampWhenFinished=true;a.timeScale=once[n]?a.getClip().duration/once[n]:1;a.fadeIn(.1).play();if(acts[cur])acts[cur].fadeOut(.1);cur=n}
let goatTex,chaser;
function make(o,img){const g=new T3.Group();const k=o.k;
 if(proto[k])return proto[k].clone();
 if(k==='goat'){goatTex=goatTex||new T3.Texture(img);goatTex.needsUpdate=true;goatTex.encoding=T3.sRGBEncoding;const s=new T3.Sprite(new T3.SpriteMaterial({map:goatTex}));s.scale.set(2.2*img.width/img.height||2,2.2,1);s.position.y=1.1;g.add(s)}
 else if(k==='beam'){for(const s of[-.75,.75])mesh(B(.14,2.3,.14),'#5a3216',s,1.15,0,g);mesh(B(1.6,.9,.2),'#b3261e',0,1.75,0,g);mesh(B(1.6,.12,.22),'#ffc93c',0,1.3,0,g)}
 else if(k==='cart'){mesh(B(1.4,.8,.9),'#8a5a2b',0,.75,0,g);for(const s of[-.75,.75])mesh(new T3.CylinderGeometry(.38,.38,.14,14),'#3a1a08',s,.38,0,g).rotation.z=Math.PI/2;for(let i=0;i<5;i++)mesh(new T3.SphereGeometry(.22,8,6),'#f5a623',-.5+i*.25,1.25,(i%2)*.3-.15,g)}
 else if(k==='banana'){const m=mesh(new T3.TorusGeometry(.3,.1,8,12,2.4),'#ffd93b',0,.2,0,g);m.rotation.z=3.6}
 else if(k==='magnet'){mesh(new T3.TorusGeometry(.3,.11,8,16,Math.PI),'#e0482f',0,.3,0,g).rotation.z=Math.PI}
 else if(k==='shield')mesh(new T3.SphereGeometry(.35,16,12),'#2fa4d8',0,.3,0,g);
 else mesh(new T3.OctahedronGeometry(.35),'#ffc93c',0,.3,0,g);
 return g}
let lw=0,lh=0;
window.run3d=s=>{if(ready<2)return false;cv.style.display='block';
 if(lw!==s.W||lh!==s.H){lw=s.W;lh=s.H;R.setPixelRatio(Math.min(devicePixelRatio||1,1.5));R.setSize(lw,lh,false);C.aspect=lw/lh;C.fov=lw<lh?70:55;C.updateProjectionMatrix()}
 const D=s.dist*2;chunks.forEach((c,i)=>c.position.z=((i*22+D)%88)-66);dirt.offset.y=(D/(180/22))%1;grass.offset.y=(D/(180/54))%1;shade.position.x=s.px*1.8;shade.visible=s.state!=='over';
 const tint=['#ffffff','#a9c9a0','#ffffff','#ffc9b8','#bfe4d8'][s.stage%5];ground.material.color.set(tint);road.material.color.set(tint);
 const seen=new Set(s.items);for(const[o,m]of live)if(!seen.has(o)){S.remove(m);live.delete(o)}
 for(const o of s.items){let m=live.get(o);if(!m){m=make(o,s.goat);live.set(o,m);S.add(m)}m.position.set(o.l*1.8,o.food?.45+Math.sin(s.T*6+o.z*9)*.1:0,-o.z*28);if(o.food)m.rotation.y=s.T*3}
 hero.visible=s.state!=='over'&&!s.blink;hero.rotation.z=(s.px-s.lane)*.25;
 if(!chaser&&s.goat.complete){chaser=make({k:'goat'},s.goat);S.add(chaser)}if(chaser){chaser.visible=s.chase>0&&s.state==='run';chaser.position.set(s.px*1.8+.9,0,1.3)}
 const fov=(s.W<s.H?70:55)+s.fast*6;if(Math.abs(C.fov-fov)>.1){C.fov=fov;C.updateProjectionMatrix()}hero.position.set(s.px*1.8,s.jy/s.H*3.5,0);hero.rotation.y=s.state==='clear'?Math.PI:0;
 play(s.state==='clear'?'Cheer':s.hurt>.9?'Stumble':s.jy>0?'Jump':s.slide>0?'Slide':Math.abs(s.lane-s.px)>.3?'LaneChange':'Run');
 if(!s.paused)mixer.update(s.dt);C.position.set(s.px*.9+s.shake*.02,4-s.dip*1.2,5.5);C.lookAt(s.px*.9,1,-6);R.render(S,C);return true};
})();
