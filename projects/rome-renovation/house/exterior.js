export function exterior(D, {blob,obj, EX, PR, RM, box, extrude, alongX, alongY, beam, cylinder, addWindow, addDoor, faceBox}) {
 const {eastBlock:E,westBlock:W,westRoof:wr,street:S}=D;
 const group=EX('Street');
 const part=(name,mat,source='Street photographs, proportions reconstructed')=>obj(group,name,mat,{source});
 const trim=part('Street cornices and rake boards','trim'), wall=part('Stair hall and dormer cheeks','shake_wall');
 const roof=part('Hall roof, dormer and pent hood','roof_shake');
 const base=part('Brick foundation and cheek walls','brick'), steps=part('Entrance stair and landing','brick_floor','DXF first-floor plan, approximate rise');
 const glass=part('Round light and vent recesses','glass');
 const arc=(x,z,r,a=0,b=Math.PI,n=32)=>Array.from({length:n+1},(_,i)=>[x+r*Math.cos(a+(b-a)*i/n),z+r*Math.sin(a+(b-a)*i/n)]);
 function arch(g,c,z,r,t,d0,d1,map=alongY){
   const a=arc(c,z,r),b=arc(c,z,r+t);
   extrude(g,[...a,...b.reverse()],d0,d1,map);
 }
 function vent(f,at,c,z,r,h){
   const south=f==='S', map=south?alongY:alongX;
   extrude(glass,[[c-r,z-h],[c+r,z-h],...arc(c,z,r)],at-.06,at,map);
   arch(trim,c,z,r,.18,at-.24,at,map);
   const band=(a,b,l,u,d)=>faceBox(trim,f,at,a,b,l,u,0,d);
   for(const s of [-1,1])band(c+s*r,c+s*(r+.18),z-h,z,.24);
   band(c-r-.24,c+r+.24,z-h-.16,z-h,.3);
   for(let l=z-h+.09;l<z+r-.05;l+=.18){
     const w=Math.sqrt(r*r-Math.max(0,l-z)**2);
     band(c-w,c+w,l-.047,l+.047,.16);
   }
 }
 const y=E.y0,mid=(E.x0+E.x1)/2;

 for(const [a,b] of [[E.x0,mid],[E.x1,mid]]){
   const s=Math.sign(b-a);
   for(const [depth,offset,h] of [[.13,1.12,.42],[.96,.46,.65],[1.08,.04,.16]])
     beam(trim,[a-.25*s,y-depth/2,22.68-offset],[b,y-depth/2,30.72-offset],depth,h);
   for(const [w,d,l,u] of [[2.38,1,22.55,22.94],[2.14,.78,22.29,22.55],[1.68,.2,21.6,22.29]])
     box(trim,a-.95*s,a+w*s,y-d,y+.4,l,u);
   box(trim,a-.95*s,a+.05*s,y,2,22.3,22.9);
 }
 vent('S',y,mid,26.26,.91,2.07);
 vent('W',W.x0,W.ridgeY,wr.ridgeTopZ-4.7,1.03,2.14);
 for(const end of [W.y0-W.eaveOverhang,W.y1+W.eaveOverhang]){
   for(const [width,off,h] of [[.83,.48,.68],[.94,.03,.16],[.16,1.15,.54]])
     beam(trim,[W.x0-width/2,end,wr.top(end)-off],[W.x0-width/2,wr.ridgeTopY,wr.ridgeTopZ-off],width,h);
 }
 for(const u of [W.y0+(23.6-W.eaveS-W.roofT)/wr.pS,29.12]){
   box(trim,9.02,10.12,u-.73,u+.73,22.16,22.6);
   beam(trim,[9.99,u,21.15],[9.15,u,22.24],.26,.28);
 }
 box(trim,9.32,25.32,1,1.97,10.48,11.51);
 box(trim,9.24,25.44,.89,1.35,11.35,11.65);
 box(trim,10,25.1,1.72,1.91,9.98,10.5);

 for(const [x0,x1,y0,y1] of [[W.x0,W.x1,W.y0,W.y1],[E.x0,E.x1,y,E.y1]])
   box(base,x0-.045,x1+.045,y0-.045,y1-.01,-2.62,.99);
 const grade=obj(EX('Site'),'Street grade • indicative fall','ground_upper');
 extrude(grade,[[-16,-3.3],[14,-2.62],[14,-.05],[11,-.05],[2,-1.95],[-8.56,-2.5],[-16,-3]],-4,57,alongX);

 const plant=(n,m)=>obj(EX('Site'),n,m);
 const beds=['foliage_c','foliage_a','foliage_b'].map((m,i)=>plant('Street planting '+i,m));
 const stones=plant('Front landing and stone approach','stone');
 const ground=u=>u<=-8.56?-2.5+(u+8.56)*.5/7.44:u<2?-1.95+(u-2)*.55/10.56:-1.95+(u-2)*1.90/9;
 for(let i=0;i<6;i++){
    const u=-16+i*7.44/6,v=u+7.44/6-.035;
    extrude(stones,[[u,ground(u)-.12],[v,ground(v)-.12],[v,ground(v)+.052],[u,ground(u)+.052]],28.20,33.32,alongX);
 }
 let seed=46;
 const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 for(const [a,b,u,rad] of [[9.3,25.1,-.45,1.84],[36.9,52.3,-4.15,1.64],[.7,8.6,9.17,1.24],[4,24,-5,1.08],[35.9,54,-8.6,.91],[20,25,-10.5,.72]]){
   for(let x=a;x<b;x+=rad*1.26){
     const v=u+rand()*.95-.5,r=rad*(.65+rand()*.49),h=r*(.52+rand()*.56);
     const z=ground(v),g=beds[Math.floor(rand()*3)];
     blob(g,x,v,z+h*.64,r,h,x,8,5);
     for(let j=0;j<4;j++){
       const ang=rand()*6.28;
       blob(g,x+Math.cos(ang)*r*.69,v+Math.sin(ang)*r*.69,z+h*.53,r*.54,h*(.57+.4*rand()),x+j,6,4);
     }
   }
 }

 for(const [a,b,front,z,p] of S.dormers){
   const join=(z-wr.top(front))/(wr.pS-p)+front;
   extrude(wall,[[front,wr.under(front)-.52],[join,wr.under(join)-.52],[join,z+p*(join-front)-.34],[front,z-.34]],a,b,alongX);
   extrude(roof,[[front-.64,z-.45-.64*p],[join+.5,z+p*(join+.5-front)-.45],[join+.5,z+p*(join+.5-front)],[front-.64,z-.64*p]],a-.5,b+.5,alongX);
   box(trim,a-.52,b+.52,front-.73,front+.01,z-.62-.64*p,z-.64*p);
   box(trim,a-.1,b+.1,front-.12,front,z-1.11,z-.62);
   box(trim,a-.6,b+.6,front-.81,front-.61,z-.81,z-.68);
   for(const x of [a-.47,b+.47]){
     beam(trim,[x,front-.68,z-.61-.68*p],[x,join,z-.61+(join-front)*p],.14,.25);
     beam(trim,[x,front-.78,z-.27-.78*p],[x,join,z-.27+(join-front)*p],.18,.1);
   }
 }

 const {cx,r,spring:z,left:L,right:R}=S.entry;
 const jamb=part('Arched portal','shake_wall'), reveal=part('Portal lining','trim');
 for(const [a,b] of [[L,cx-r],[cx+r,R]]){
   box(jamb,a,b,y,W.y0,1,z);
   box(base,a,b,y-.03,W.y0,-2.6,1);
 }
 const pts=arc(cx,z,r).reverse();
 extrude(jamb,[...pts,[cx+r,z+r+.03],[cx-r,z+r+.03]],y,W.y0,alongY);
 for(const [a,b] of [[L,cx-r],[cx+r,R]])box(jamb,a,b,y,W.y0,z,z+r+.03);
 const ht=x=>10.43+(x-L)*.715;
 for(const v of [y+.27,.88])beam(trim,[L-.03,v,9.24],[L-.62,v,9.61],.21,.25);
 extrude(jamb,[[L,z+r+.03],[R,z+r+.03],[R,ht(R)],[L,ht(L)]],y,W.y0,alongY);
 for(const [t,d] of [[.25,.14],[.09,.23]]){
   arch(reveal,cx,z,r-t,t,y-d,1.86);
   for(const s of [-1,1]) box(reveal,cx+s*r,cx+s*(r-t),y-d,1.86,1,z);
 }
 for(const [m,a,b,l,h,d] of [[roof,L-.76,R+.47,-.31,.2,1.05],[trim,L-.79,R+.52,-.52,-.01,1.1],[trim,L-.9,R+.61,-.05,.12,1.2]])
   extrude(m,[[a,ht(a)+l],[b,ht(b)+l],[b,ht(b)+h],[a,ht(a)+h]],y-d,2.28,alongY);
 const door=part('Oak front door','door');
 extrude(door,[[cx-1.5,1],[cx+1.5,1],...arc(cx,6.33,1.5)],1.73,1.91,alongY);
 arch(trim,cx,6.33,1.5,.29,1.57,1.91);
 for(const s of [-1,1])box(trim,cx+s*1.5,cx+s*1.79,1.57,1.91,1,6.33);
 extrude(glass,arc(cx,5.96,.87,0,2*Math.PI,48).slice(1),1.62,1.73,alongY);
 for(const s of [-1,1])arch(door,cx,5.96,.87,.12,1.56,1.73,(u,v,w)=>[u,w,5.96+s*(v-5.96)]);
 for(let i=-3;i<=3;i++)box(door,cx+i*.39-.018,cx+i*.39+.018,1.68,1.73,1.16,4.88);
 const latch=part('Entry latch and round light bead','bronze','Hardware illustrative');
 for(const sign of [-1,1])arch(latch,cx,5.96,.854,.032,1.54,1.63,(u,v,w)=>[u,w,5.96+sign*(v-5.96)]);
 box(latch,cx+1.05,cx+1.23,1.61,1.73,3.38,4.18);
 beam(latch,[cx+1.14,1.5,3.52],[cx+1.14,1.5,4],.07,.07);
 for(const h of [3.52,4])beam(latch,[cx+1.14,1.5,h],[cx+1.14,1.66,h],.07,.07);
 box(steps,cx-r,cx+r,-2.564,1.92,-2.6,1);
 for(let i=0;i<6;i++){
    const yy=-3.564-i,top=1-(i+1)*.5;
    box(steps,cx-r,cx+r,yy,yy+1,-2.64,top);
    box(steps,cx-r-.04,cx+r+.04,yy-.07,yy+.1,top-.12,top);
    for(const s of [-1,1]){
      box(base,cx+s*r,cx+s*(r+1.083),yy,yy+1,-2.65,top+.35);
      box(steps,cx+s*(r-.04),cx+s*(r+1.123),yy-.045,yy+1,top+.31,top+.43);
   }
 }
 for(const [i,[f,at,a,b,l,h,n]] of S.windows.entries())
   addWindow(group,{id:'exterior-'+(i+1),face:f,at,s0:a,s1:b,z0:l,z1:h,rows:n,cols:2,flat:true,casing:.255,head:.32,src:'Plan registration and photo estimate for height'});
 addDoor(group,{id:'side hall',face:'W',at:W.x0,s0:23.331,s1:26.331,z0:1,z1:8.2,glazed:true});
 addDoor(group,{id:'garage passage',face:'S',at:D.garage.y0,s0:3.793,s1:6.793,z0:1,z1:8.05,glazed:true});
 const gallery=part('Gallery door muntins and threshold','trim');
 for(const [face,at,c] of [['W',W.x0,24.831],['S',D.garage.y0,5.293]]){
   for(const x of [c-.38,c+.38])faceBox(gallery,face,at,x-.032,x+.032,4.4,7.68,.06,.112);
   for(const z of [5.48,6.57])faceBox(gallery,face,at,c-1.15,c+1.15,z-.03,z+.03,.06,.115);
   faceBox(gallery,face,at,c-1.5,c+1.5,1,1.09,0,.38);
 }
 const posts=part('Side gallery • original posts','trim','DXF existing plinths');
 const deck=part('Side gallery • deck and beams','trim');
 box(base,.293,10.04,12.139,29.5,-.1,.79);
 box(deck,.21,10.04,12.08,29.5,.79,1);
 box(deck,.27,1.29,12.13,29.51,8.69,9.26);
 box(deck,.27,10.04,12.13,13.15,8.69,9.26);
 for(const [x,u,added] of S.posts){
   const g=added?obj(PR('Side gallery'),'Intermediate post '+x,'trim'):posts;
   const d=added?.25:.396;
   for(const [w,l,h] of [[d+.14,1,1.26],[d,1.26,8.38],[d+.09,8.38,8.57],[d+.16,8.57,8.7]])
     box(g,x-w,x+w,u-w,u+w,l,h);
 }
 for(const proposed of [true,false]){
   const g=obj(proposed?PR('Side gallery'):RM('Side gallery'),'Cross rails '+(proposed?'new':'original'),'trim');
   for(const run of [proposed?[.834,5.634,10.04]:[.834,10.04],proposed?[12.67,16.77,20.871]:[12.67,20.871]]){
     const p=(u,z)=>run[0]<1?[u,12.67,z]:[.834,u,z];
     for(let i=1;i<run.length;i++){
       const a=run[i-1],b=run[i];
       for(const h of [1.35,3.79]){
         beam(g,p(a,h),p(b,h),.33,.17);
         beam(g,p(a,h),p(b,5.14-h),.145,.135);
       }
     }
   }
 }

 const hip=part('Side gallery hip','roof_shake','Eave shared with garage, slope approx 20 degrees');
 const x0=-.88,x1=10.04,y0=10.97,y1=35.06,h=9.53;
 const A=[x0,y0,h],B=[x1,y0,h],C=[x1,y1,h],F=[x0,y1,h],V=[x1,y0+x1-x0,h+(x1-x0)*.364],U=[x1,y1,V[2]];
 hip.tri(A,B,V,[0,0,1]); hip.quad(A,V,U,F,[0,0,1]);
 hip.tri(B,C,V,[1,0,0]); hip.tri(V,C,U,[1,0,0]);
 box(deck,x0,x1,y0,29.49,9.19,9.53);
 for(let i=0;i<2;i++)box(steps,-.24-i*.78,.293,25.8,29.46,-.05,.66-.33*i);
 box(deck,x0-.05,x1,y0-.05,y0+.14,9.13,9.6);
 box(deck,x0-.05,x0+.13,y0,29.5,9.13,9.6);
 for(const u of [16.8,25.1]){
   const fan=part('Gallery fan '+u,'iron','Approximate');
   cylinder(fan,5.1,u,.05,.05,8.49,9.19);
   cylinder(fan,5.1,u,.31,.27,8.28,8.59);
   for(let i=0;i<5;i++)beam(fan,[5.1,u,8.42],[5.1+2*Math.cos(i*1.257),u+2*Math.sin(i*1.257),8.42],.31,.07);
 }
}
