export function mount(THREE, objects) {
  const PAPER='#f8f7f3',FT=.3048,W3=(x,y,z)=>new THREE.Vector3(x*FT,z*FT,-y*FT);
  const scene=new THREE.Scene();scene.background=new THREE.Color('#f8f7f3');
  const renderer=new THREE.WebGLRenderer({antialias:true});
  renderer.setPixelRatio(Math.min(2,devicePixelRatio));
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
  scene.add(new THREE.HemisphereLight('#ffffff','#dbd3c4',2.18));
  const sun=new THREE.DirectionalLight('#fff9e9',1.38);
  sun.position.copy(W3(-70,55,100));sun.target.position.copy(W3(26,26,4));sun.castShadow=true;
  sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-16,right:16,top:16,bottom:-16,near:.1,far:95});
  sun.shadow.bias=-.0004;sun.shadow.normalBias=.013;scene.add(sun,sun.target);
  const root=new THREE.Group();
  root.scale.setScalar(FT);
  for(const {g,name,path,mat} of objects){
   if(!g.pos.length || path[0]==='Removed') continue;
   const geo=new THREE.BufferGeometry();
   geo.setAttribute('position',new THREE.Float32BufferAttribute(g.pos,3));
   geo.setAttribute('normal',new THREE.Float32BufferAttribute(g.nor,3));
   geo.rotateX(-Math.PI/2);
   const mesh=new THREE.Mesh(geo);
   mesh.name=name.replaceAll(' ','_');
   mesh.material.name=mat;
   root.add(mesh);
  }
  objects.length=0;
  const ink=new THREE.LineBasicMaterial({color:0x3b3527,opacity:.42,transparent:true});
  root.traverse(o=>{
   if(!o.isMesh)return;
   if(/Upper_grade|Iron_fence|Neighbour|Board_fence|Context_ground|Street_grade|Street_planting|Front_landing|Climbing_roses/.test(o.name)){o.visible=false;return}
   const name=o.material.name;
   const T = { shake_wall: '#e6e0d5', clapboard: '#e6e0d5', trim: '#f6f3ec', trim_shade: '#ddd7cc', roof_shake: '#c9c0b2', metal_roof: '#9f9b94', roof_flat: '#bdb7ad',
        brick: '#c7a08e', brick_floor: '#cfae9d', firebox: '#3b3531', glass: '#9aa0a3', door: '#c2ad96', garage_door: '#eeeae2', shutter: '#d9d3c7', wood: '#cdb293',
        iron: '#3b3b38', site_wall: '#e0d8c9', paving_aggregate: '#e4dfd5', gravel: '#ece7dd', stone: '#d3ccbf', lawn: '#c9d1b9', soil: '#cfc2ad', groundcover: '#b9c3a6',
        foliage_a: '#a9b893', foliage_b: '#bcc8a6', foliage_c: '#98a985', bloom: '#efe6cf', bloom_white: '#f3f0e8', trunk: '#8d7f6f',
        terracotta: '#c98f72', zinc: '#a8acad', ground: PAPER, ground_upper: '#d3d9c2', contour: '#8e977e' };
   const plant=/^foliage|^bloom|^trunk/.test(name);
   o.material=new THREE.MeshLambertMaterial({name,color:T[name]||'#c0ad86',polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1,flatShading:plant});
   o.castShadow=!plant&&!/site_wall|ground|paving|stone|soil/.test(name);o.receiveShadow=true;
   if(!plant&&!/site_wall|ground|iron|soil|lawn/.test(name))o.add(new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry,28),ink));
  });
  scene.add(root);renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
  const main=document.querySelector('.rr-tour');
  const host=main.querySelector('section'), panel=main.querySelector('article');
  const nav=[...main.querySelectorAll('button')];
  const manual=matchMedia('(prefers-reduced-motion: reduce), (max-height: 520px)');
  const notes=[
   ['The street front','From the street, the front gable and the long slope of the roof hide the new piazza.'],
   ['The side gallery','The open gallery runs along the side of the house. Beyond the garage, an iron gate leads into the courtyard.'],
   ['The courtyard','The retaining walls are cut away here to show the path from the gate to the new piazza.'],
   ['The piazza','Brick steps lead from the garden to the covered piazza, with a fireplace against the house.']
  ];
  const cam=new THREE.PerspectiveCamera();
  const ease=x=>x*x*(3-2*x), clamp=x=>Math.max(0,Math.min(1,x));
  const mix=(a,b,u)=>a+(b-a)*u;
  let station=-1,progress=0,scheduled=false;
  const wall=root.getObjectsByProperty('isMesh',true).find(o=>o.material.name==='site_wall');
  const verts=wall.geometry.attributes.position,base=verts.array.slice();
  const topInset=()=>parseFloat(getComputedStyle(panel).top)||0;
  const travel=()=>Math.max(1,main.offsetHeight-panel.offsetHeight);
  function draw(){
   scheduled=false;
   const r=host.clientWidth/host.clientHeight;
   const t=clamp(progress*1.5), v=ease(clamp(progress*3-2));
   const lift=ease(clamp((t-.12)/.88)),cut=ease(clamp((t-.58)/.36));
   const a=mix(t*Math.PI*.86+.09,2.34,v),el=mix(.183+lift*.56,-.055,v);
   const target=W3(mix(26,41,v),mix(18+13*lift,40,v),mix(13.8-lift,6.52,v));
   // Start with a long lens. Widen the field of view while descending into the garden.
   const framing=Math.max(54+31*lift+7*Math.sin(Math.PI*t),(68+7*lift+16*Math.sin(t*Math.PI))/r);
   const close=Math.min(39,Math.max(23,37/r));
   const height=mix(framing,close,v), span=mix(.045,close/23,v*v);
   const radius=FT*height/span;
   cam.position.set(-Math.sin(a)*Math.cos(el),Math.sin(el),Math.cos(a)*Math.cos(el)).multiplyScalar(radius).add(target);
   cam.lookAt(target);
   cam.aspect=r;
   cam.fov=2*Math.atan(span/2)*180/Math.PI;
   cam.near=Math.max(.075,radius-32);
   cam.far=radius+60;
   cam.updateProjectionMatrix();
   for(let i=0;i<verts.count;i++)verts.setY(i,Math.min(base[3*i+1],14-cut*12.9));
   verts.needsUpdate=true;
   renderer.render(scene,cam);
   main.querySelector('footer i').style.transform='scaleX('+progress+')';
   const n=Math.round(progress*3);
   if(n!==station){
     station=n;
     nav.forEach((b,i)=>b.setAttribute('aria-pressed',i===n));
     main.querySelector('.tour-title').textContent=notes[n][0];
     main.querySelector('.tour-desc').textContent=notes[n][1];
     main.querySelector('.hint').textContent=n===3?'Continue ↓':'Scroll to explore ↓';
   }
  }
  function update(){
   if(!main.isConnected)return;
   const next=manual.matches?progress:clamp((topInset()-main.getBoundingClientRect().top)/travel());
   if(next===progress&&station!==-1)return;
   progress=next;
   if(scheduled)return;
   scheduled=true;
   requestAnimationFrame(draw);
  }
  nav.forEach((b,i)=>b.onclick=()=>{
   if(manual.matches){progress=i/3;draw();}
   else scrollTo({top:scrollY+main.getBoundingClientRect().top-topInset()+travel()*i/3,behavior:'smooth'});
  });
  function resize(){
   renderer.setSize(host.clientWidth,host.clientHeight,false);
   station=-1;
   update();
  }
  addEventListener('scroll',update,{passive:true});
  new ResizeObserver(resize).observe(host);
  manual.addEventListener('change',resize);
  host.append(renderer.domElement);
  main.querySelector('.loading').remove();
  resize();
}
