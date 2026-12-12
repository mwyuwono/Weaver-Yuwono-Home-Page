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
  const T = { shake_wall: '#e6e0d5', clapboard: '#e6e0d5', trim: '#f6f3ec', trim_shade: '#ddd7cc', roof_shake: '#c9c0b2', metal_roof: '#9f9b94', roof_flat: '#bdb7ad',
        brick: '#c7a08e', brick_floor: '#cfae9d', firebox: '#3b3531', glass: '#9aa0a3', door: '#c2ad96', garage_door: '#eeeae2', shutter: '#d9d3c7', wood: '#cdb293',
        iron: '#3b3b38', site_wall: '#e0d8c9', paving_aggregate: '#e4dfd5', gravel: '#ece7dd', stone: '#d3ccbf', lawn: '#c9d1b9', soil: '#cfc2ad', groundcover: '#b9c3a6',
        foliage_a: '#a9b893', foliage_b: '#bcc8a6', foliage_c: '#98a985', bloom: '#efe6cf', bloom_white: '#f3f0e8', trunk: '#8d7f6f',
        terracotta: '#c98f72', zinc: '#a8acad', ground: PAPER, ground_upper: '#d3d9c2', contour: '#8e977e' };

  // Both phases use the same camera and existing envelope. The linework
  // leads the rising cut through the addition by a few feet.
  renderer.localClippingEnabled=true;
  const plane = direction => new THREE.Plane(new THREE.Vector3(0,direction,0),0);
  const fill=plane(-1), outline=plane(-1), old=plane(1);
  const phases={Proposed:new THREE.Group(),Removed:new THREE.Group(),Existing:new THREE.Group()};
  root.add(...Object.values(phases));
  const ink = cut => new THREE.LineBasicMaterial({
    color:0x3b3527, opacity:.42, transparent:true, clippingPlanes:cut?[cut]:null
  });
  const lines={Existing:ink(),Removed:ink(old),Proposed:ink(outline)};
  for(const {g,name,path:[phase],mat} of objects){
    if(!g.pos.length || /^(Upper grade|Iron fence|Neighbour|Board fence|Context ground|Street grade|Street planting|Front landing)/.test(name))continue;
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(g.pos,3));
    geo.setAttribute('normal',new THREE.Float32BufferAttribute(g.nor,3));
    geo.rotateX(-Math.PI/2);
    const cut=phase==='Proposed'?fill:phase==='Removed'?old:null;
    const mesh=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({
      name:mat,color:T[mat]||'#c0ad86',polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1,
      clippingPlanes:cut?[cut]:null,clipShadows:true
    }));
    mesh.name=name;
    mesh.castShadow=!/site_wall|ground|paving|stone|soil/.test(mat);
    mesh.receiveShadow=true;
    if(!/site_wall|ground|iron|soil|lawn/.test(mat)){
      mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo,28),lines[phase]));
    }
    phases[phase].add(mesh);
  }
  objects.length=0;
  scene.add(root);renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
  const main=document.querySelector('.rr-tour');
  const host=main.querySelector('section'), panel=main.querySelector('article');
  const nav=[...main.querySelectorAll('nav button')];
  const buttons=[...main.querySelectorAll('.tour-phase button')];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const manual=matchMedia('(prefers-reduced-motion: reduce), (max-height: 520px)');
  const notes=[
   ['The street front','From the street, the front gable and the long slope of the roof hide the new piazza.'],
   ['The side gallery','The open gallery runs along the side of the house. Beyond the garage, an iron gate leads into the courtyard.'],
   ['The courtyard','The new piazza and rear entry extend into the courtyard. The retaining walls are cut away for this view.'],
   ['The piazza','Brick steps lead from the courtyard to the covered piazza, with a fireplace against the house.']
  ];
  const before=[
    ['The street front','The front gable and the long slope of the roof screen the courtyard from the street.'],
    ['The side gallery','Beyond the gallery and garage, an iron gate opens onto the courtyard.'],
    ['The courtyard','A shallow shed roof covers the rear entry. The retaining walls are cut away for this view.'],
    ['The rear entry','From the courtyard, the original windows and door are visible beneath the shed roof.']
  ];
  const cam=new THREE.PerspectiveCamera();
  const ease=x=>x*x*(3-2*x), clamp=x=>Math.max(0,Math.min(1,x));
  const mix=(a,b,u)=>a+(b-a)*u;
  let station=-1,progress=0,scheduled=false;
  const wall=root.getObjectsByProperty('isMesh',true).find(o=>o.material.name==='site_wall');
  const verts=wall.geometry.attributes.position,base=verts.array.slice();
  const topInset=()=>parseFloat(getComputedStyle(panel).top)||0;
  const travel=()=>Math.max(1,main.offsetHeight-panel.offsetHeight);
  let phase=0, destination=0, lastTime, fixed=false, lastPhase=-1;
  function requestDraw(){
    if(scheduled)return;
    scheduled=true;
    requestAnimationFrame(draw);
  }
  function choose(value){
    if(destination!==value){
      destination=value;
      lastTime=performance.now();
      station=-1;
    }
  }
  buttons.forEach((button,i)=>{
    button.disabled=false;
    button.onclick=()=>{
      fixed=true;
      choose(i);
      requestDraw();
    };
  });
  function compare(now){
    // Only the automatic tour changes phase on scroll. A selection stays
    // pinned so the visitor can inspect it from any of the four angles.
    if(!fixed)choose(progress>=.61?1:0);
    if(phase!==destination){
      const step=Math.max(0,now-lastTime)/2000;
      phase=reduced.matches?destination:phase+Math.sign(destination-phase)*Math.min(step,Math.abs(destination-phase));
      lastTime=now;
      if(phase!==destination)requestDraw();
    }
    if(lastPhase===phase)return;
    lastPhase=phase;
    const height=mix(-5,39,ease(phase))*FT;
    fill.constant=height;
    outline.constant=height+4*FT;
    old.constant=-height-2*FT;
    phases.Proposed.visible=phase>0;
    phases.Removed.visible=phase<1;
    renderer.shadowMap.needsUpdate=true;
  }
  function draw(now){
   scheduled=false;
   compare(now);
   const r=host.clientWidth/host.clientHeight;
   const t=clamp(progress*1.5), v=ease(clamp(progress*3-2));
   const lift=ease(clamp((t-.12)/.88)),cut=ease(clamp((t-.58)/.36));
   const a=mix(t*Math.PI*.86+.09,2.34,v),el=mix(.183+lift*.56,-.055,v);
   const target=W3(mix(26,41,v),mix(18+13*lift,40,v),mix(13.8-lift,6.52,v));
   // Start with a long lens. Widen the field of view while descending into the courtyard.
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
     const captions=destination?notes:before;
     buttons.forEach((b,i)=>b.setAttribute('aria-pressed',i===destination));
     nav.forEach((b,i)=>b.setAttribute('aria-pressed',i===n));
     main.querySelector('.tour-title').textContent=captions[n][0];
     main.querySelector('.tour-desc').textContent=captions[n][1];
     main.querySelector('.hint').textContent=n===3?'Continue ↓':'Scroll to explore ↓';
   }
  }
  function update(){
   if(!main.isConnected)return;
   const next=manual.matches?progress:clamp((topInset()-main.getBoundingClientRect().top)/travel());
   if(next===progress&&station!==-1)return;
   progress=next;
   requestDraw();
  }
  nav.forEach((b,i)=>b.onclick=()=>{
   if(manual.matches){progress=i/3;requestDraw();}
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
