import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

const routes=[
{id:'feed',type:'feed',points:[[-4.7,.7,0],[-4.7,3.08,0],[-3.65,3.08,0]]},
{id:'pp-gac',type:'feed',points:[[-2.35,3.08,0],[-2.35,3.44,.15],[-2.20,3.44,.15],[-2.20,3.08,0]]},
{id:'gac-cto',type:'feed',points:[[-.9,3.08,0],[-.9,3.44,.15],[-.75,3.44,.15],[-.75,3.08,0]]},
{id:'cto-v1',type:'feed',points:[[.55,3.08,0],[.55,2.65,-1.5],[-4.40,2.65,-1.5],[-4.40,3.2,0]]},
{id:'v1-p',type:'feed',points:[[-3.71,3.2,0],[-3.71,3.7,-1.15],[.22,3.7,-1.15],[.22,2.81,-.55]]},
{id:'p-ro',type:'pressure',points:[[.22,3.53,-.55],[.22,3.85,-1.50],[-3.75,3.85,-1.5],[-3.59,4.15,0]]},
{id:'ro-cv',type:'pure',points:[[.19,4.15,0],[.20,4.12,.2]]},
{id:'cv-tee',type:'pure',points:[[.8,4.12,.2],[1.38,4.12,.2],[1.38,3.37,.15]]},
{id:'tank',type:'tank',points:[[1.38,3.37,.15],[2.08,3.37,.15]]},
{id:'post',type:'out',points:[[1.38,3.37,.15],[1.38,5.65,.15],[-3.20,5.65,.15],[-3.075,5.15,0]]},
{id:'tap',type:'out',points:[[-.225,5.15,0],[3.5,5.15,0],[4,5.15,.20],[4,3.05,.20]]},
{id:'waste',type:'waste',points:[[-.16,4.15,-.36],[-.16,4.12,-1.05],[.20,4.12,-1.05]]},
{id:'drain',type:'waste',points:[[.80,4.12,-1.05],[1.2,4.12,-1.05],[1.2,.35,-1.2],[4.5,.35,-1.2]]},
{id:'flushIn',type:'flush',points:[[-.16,4.12,-1.05],[-.16,4.75,-1.25],[.20,4.75,-1.25]]},
{id:'flushOut',type:'flush',points:[[.80,4.75,-1.25],[1.2,4.75,-1.25],[1.2,4.12,-1.05]]},
{id:'senseLow',type:'sense',points:[[-4.7,2.2,0],[-4.3,2.2,-.15]]},
{id:'senseHigh',type:'sense',points:[[1.38,4.12,.2],[1.38,4.8,-.55],[.8,4.8,-.55]]}
];
const colors={feed:0x71958f,pressure:0x30aaa6,pure:0x249ab7,out:0x249ab7,tank:0x249ab7,waste:0xc28b4e,flush:0xc28b4e,sense:0x8b938b};
const explodeVectors={pp:[-1,-.15,.45],gac:[-.3,-.15,.45],cto:[.5,-.15,.45],ro:[-.5,.5,.3],post:[-.5,1.1,.3],tank:[1.2,-.1,.2],pump:[1.1,0,-.5],valve:[-1.2,.2,0],lps:[-1.2,-.4,0],hps:[.7,.6,-.2],check:[.8,.3,.2],restrictor:[1,0,-.5],flush:[1,.8,-.6],tap:[1.3,0,.1]};
export class WaterScene {
 constructor(el,onSelect){
  this.el=el;this.onSelect=onSelect;this.groups={};this.meshes=[];this.labels=[];this.flow=true;this.labelled=true;this.explode=0;this.cut=false;this.selected='ro';this.time=0;this.loaded=false;
  this.scene=new THREE.Scene();this.scene.background=new THREE.Color('#e8ebe3');this.scene.fog=new THREE.Fog('#e8ebe3',23,50);
  this.renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true});
  this.renderer.setPixelRatio(Math.min(devicePixelRatio,2));this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=.92;this.el.append(this.renderer.domElement);
  this.camera=new THREE.PerspectiveCamera(37,1,.1,100);this.camera.position.set(10,8.1,13.5);
  this.controls=new OrbitControls(this.camera,this.renderer.domElement);this.controls.target.set(-.15,2.8,0);this.controls.enableDamping=true;this.controls.minDistance=5;this.controls.maxDistance=30;this.controls.maxPolarAngle=Math.PI*.89;this.controls.update();
  const env=new THREE.PMREMGenerator(this.renderer);this.scene.environment=env.fromScene(new RoomEnvironment(),.04).texture;env.dispose();
  this.scene.environmentIntensity=.65;
  this.scene.add(new THREE.HemisphereLight(0xffffff,0x819082,.9));
  const key=new THREE.DirectionalLight(0xfff8e8,2.8);key.position.set(-3,10,7);key.castShadow=true;key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-9,right:9,top:9,bottom:-9});key.shadow.bias=-.0005;key.shadow.normalBias=.025;this.scene.add(key);
  const fill=new THREE.DirectionalLight(0xd7f4ff,1.1);fill.position.set(6,4,-5);this.scene.add(fill);
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.MeshStandardMaterial({color:0xe8ebe3,roughness:.9}));floor.rotation.x=-Math.PI/2;floor.position.y=-.04;floor.receiveShadow=true;this.scene.add(floor);
  const grid=new THREE.GridHelper(26,52,0xc5cec2,0xd7ddd2);grid.material.transparent=true;grid.material.opacity=.35;grid.position.y=-.025;this.scene.add(grid);
  this.pipeGroup=new THREE.Group();this.scene.add(this.pipeGroup);this.pipes=[];
  for(const r of routes){
   const curve=new THREE.CatmullRomCurve3(r.points.map(p=>new THREE.Vector3(...p)),false,'centripetal');
   const tube=new THREE.Mesh(new THREE.TubeGeometry(curve,64,.040,8,false),new THREE.MeshStandardMaterial({color:colors[r.type],roughness:.34,metalness:.05}));tube.castShadow=true;this.pipeGroup.add(tube);
   const particles=[];for(let j=0;j<7;j++){const dot=new THREE.Mesh(new THREE.SphereGeometry(.055,8,6),new THREE.MeshBasicMaterial({color:r.type==='waste'||r.type==='flush'?0xffd19c:0xc4ffff}));this.pipeGroup.add(dot);particles.push(dot);}
   this.pipes.push({...r,curve,tube,particles});
  }
  this.labelRoot=document.createElement('div');this.labelRoot.className='labels';this.el.append(this.labelRoot);
  const labelDefs=[['pp','01 · PP',[-3,1.7,.58]],['gac','02 · GAC',[-1.55,1.7,.58]],['cto','03 · CTO',[-.1,1.7,.58]],['ro','04 · RO',[-1.65,4.20,.40]],['post','05 · T33',[-1.65,5.15,.3]],['tank','压力桶',[2.35,1.7,1.05]],['pump','增压泵',[.85,3.17,0]],['valve','V1 · 进水阀',[-4.05,3.65,.05]],['restrictor','FR · 限流器',[.5,4.0,-1.1]]];
  for(const [id,text,p]of labelDefs){const label=document.createElement('button');label.className='part-label';label.textContent=text;label.onclick=()=>this.onSelect(id);this.labelRoot.append(label);this.labels.push({id,el:label,p:new THREE.Vector3(...p)});}
  new GLTFLoader().load(import.meta.env.BASE_URL+'models/water-system.glb',gltf=>{
   this.model=gltf.scene;this.scene.add(this.model);
   this.model.traverse(o=>{if(o.userData.component){this.groups[o.userData.component]=o;o.userData.base=o.position.clone();}
   if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.userData.base=o.position.clone();o.material=o.material.clone();o.userData.originalColor=o.material.color.clone();this.meshes.push(o);}});
   this.addDecals();this.addWiring();this.loaded=true;this.el.dispatchEvent(new CustomEvent('model-ready'));this.select(this.selected);
  },undefined,error=>{console.error(error);this.el.dispatchEvent(new CustomEvent('model-error'));});
  const ray=new THREE.Raycaster();let down;
  this.renderer.domElement.addEventListener('pointerdown',e=>down=[e.clientX,e.clientY]);
  this.renderer.domElement.addEventListener('pointerup',e=>{if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)return;const r=this.el.getBoundingClientRect();ray.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),this.camera);const hits=ray.intersectObjects(this.meshes);if(hits.length){let o=hits[0].object;while(o&&!o.userData.component)o=o.parent;if(o)this.onSelect(o.userData.component);}});
  new ResizeObserver(()=>this.resize()).observe(el);this.resize();
 }
 addDecals(){
  for(const [id,code,title]of [['pp','01','SEDIMENT'],['gac','02','GRANULAR CARBON'],['cto','03','CARBON BLOCK'],['tank','T','PRESSURE VESSEL']]){
   const canvas=document.createElement('canvas');canvas.width=256;canvas.height=300;const ctx=canvas.getContext('2d');ctx.fillStyle='#ecede3';ctx.fillRect(0,0,256,300);ctx.fillStyle='#315946';ctx.fillRect(0,0,256,7);ctx.font='500 18px sans-serif';ctx.fillText('W A T E R',24,42);ctx.font='500 70px sans-serif';ctx.fillText(code,24,128);ctx.font='500 14px sans-serif';ctx.fillText(title,24,165);ctx.fillStyle='#7a8e70';ctx.font='10px sans-serif';ctx.fillText('ENGINEERING REFERENCE',24,191);ctx.fillText(id==='tank'?'12 L / GAS-WATER SEPARATION':'PRE-TREATMENT / 10 INCH',24,211);for(let x=24;x<220;x+=5){ctx.fillRect(x,245,Math.random()>.5?2:1,25);}
   const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
   const decal=new THREE.Mesh(new THREE.PlaneGeometry(id==='tank'?.63:.55,id==='tank'?.74:.65),new THREE.MeshStandardMaterial({map:texture,roughness:.7,polygonOffset:true,polygonOffsetFactor:-1}));decal.position.set(0,-.15,id==='tank'?.837:.505);decal.userData.part='decal';decal.userData.base=decal.position.clone();this.groups[id]?.add(decal);this.decals??=[];this.decals.push(decal);
  }
 }
 addWiring(){
  this.wiring=new THREE.Group();this.scene.add(this.wiring);
  const ends=[[.85,3.17,-.55],[-4.05,3.50,0],[.5,4.80,-1.25],[-4,2.4,-.15],[.5,5,-.55]];
  ends.forEach((end,i)=>{for(let j=0;j<2;j++){
   const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(.7+j*.08,2.3,-.7),new THREE.Vector3(.6,2.65,-1.65-j*.05),new THREE.Vector3(end[0],end[1]-.2,-1.65-j*.05),new THREE.Vector3(end[0]+j*.04,end[1],end[2])]);
   const wire=new THREE.Mesh(new THREE.TubeGeometry(curve,36,.012,5,false),new THREE.MeshStandardMaterial({color:i<3?(j?0x243b36:0xb45740):0xb39c5f,roughness:.7}));this.wiring.add(wire);
  }});
 }
 focus(id){const g=this.groups[id];if(!g)return;const b=new THREE.Box3().setFromObject(g),c=b.getCenter(new THREE.Vector3()),size=b.getSize(new THREE.Vector3()).length();this.controls.target.copy(c);this.camera.position.copy(c).add(new THREE.Vector3(.6,.35,1).normalize().multiplyScalar(Math.max(2.4,size*1.8)));this.controls.minDistance=1;this.controls.update();}
 resize(){const w=this.el.clientWidth,h=this.el.clientHeight;if(!w||!h)return;this.camera.aspect=w/h;const factor=Math.max(1,1.1/this.camera.aspect);this.camera.position.sub(this.controls.target).multiplyScalar(factor/(this.fitFactor||1)).add(this.controls.target);this.fitFactor=factor;this.camera.updateProjectionMatrix();this.renderer.setSize(w,h);}
 select(id){this.selected=id;for(const o of this.meshes){let p=o;while(p&&!p.userData.component)p=p.parent;o.material.emissive?.setHex(p?.userData.component===id?0x163c33:0x000000);o.material.emissiveIntensity=.18;}for(const l of this.labels)l.el.classList.toggle('selected',l.id===id);}
 reset(){this.controls.target.set(-.15,2.8,0);this.camera.position.set(10,8.1,13.5).sub(this.controls.target).multiplyScalar(this.fitFactor||1).add(this.controls.target);this.controls.update();}
 view(v){if(v==='front')this.camera.position.set(0,3.3,16);else if(v==='back')this.camera.position.set(0,4,-16);else this.reset();this.controls.target.set(-.15,2.8,0);this.controls.update();}
 tick(dt,s){
  this.time+=dt;this.controls.update();
  for(const [id,g]of Object.entries(this.groups)){const a=explodeVectors[id]||[0,0,0];g.position.copy(g.userData.base).addScaledVector(new THREE.Vector3(...a),this.explode);}
  for(const o of this.meshes){const part=o.userData.part;if(!part)continue;o.position.copy(o.userData.base);
   let parent=o;while(parent&&!parent.userData.component)parent=parent.parent;const horizontal=['ro','post','pump'].includes(parent?.userData.component);
   if(part==='shell'||part==='fittingShell'){o.material.transparent=this.cut;o.material.opacity=this.cut?.12:1;o.material.depthWrite=!this.cut;if(part==='shell'){if(horizontal)o.position.z-=this.explode*.7;else o.position.y-=this.explode*.65;}}
   if(part==='cap'){if(horizontal)o.position.x+=(o.userData.base.x<0?-1:1)*this.explode*.8;else o.position.y+=this.explode*.65;}
   if(part==='seal'){if(horizontal)o.position.x-=this.explode*.4;else o.position.y+=this.explode*.30;}
   if(part==='rotor'&&s.running)o.rotation.x=this.time*13;
   if(part==='diaphragm'&&s.running)o.position.x+=Math.sin(this.time*13)*.025;
   if(part==='plunger'&&s.running)o.position.y+=.06;
   if(part==='bladder'){const fill=THREE.MathUtils.clamp((s.pressure-.5)/2.3,0,1);o.scale.setScalar(.65+fill*.32);}
  }
  for(const decal of this.decals??[]){decal.position.y=decal.userData.base.y-this.explode*.65;decal.visible=!this.cut;}
  this.pipeGroup.visible=this.explode<.2;
  if(this.wiring)this.wiring.visible=this.explode<.2;
  for(const p of this.pipes){let active=s.running;if(p.type==='out')active=s.demand>0;if(p.type==='tank')active=Math.abs(s.tankDelta)>.0001;if(p.type==='flush')active=s.flushing;if(p.type==='sense')active=false;
   if(p.type==='waste'&&p.id==='drain'&&s.flushing)active=true;
   p.tube.material.opacity=this.cut?.55:1;p.tube.material.transparent=this.cut;
   for(let j=0;j<p.particles.length;j++){const dot=p.particles[j];dot.visible=active&&this.flow;if(dot.visible){let t=((this.time*(p.type==='flush'?.5:.18)+j/7)%1+1)%1;if(p.type==='tank'&&s.tankDelta<0)t=1-t;dot.position.copy(p.curve.getPointAt(t));}}
  }
  const rect=this.el.getBoundingClientRect();for(const l of this.labels){const p=l.p.clone();const d=explodeVectors[l.id]||[0,0,0];p.addScaledVector(new THREE.Vector3(...d),this.explode);p.project(this.camera);l.el.style.transform=`translate(-50%,-50%) translate(${(p.x*.5+.5)*rect.width}px,${(-p.y*.5+.5)*rect.height}px)`;l.el.hidden=!this.labelled||p.z>1;}
  this.renderer.render(this.scene,this.camera);
 }
 screenshot(){return this.renderer.domElement.toDataURL('image/png');}
}
