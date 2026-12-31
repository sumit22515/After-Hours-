import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
export const pi=Math.PI, clamp=(a,l,h)=>Math.min(Math.max(a,l),h), dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const sites=[
 {n:'LHC Terrace',x:-9.2,z:6,h:9.6,rx:-14,rz:6,hint:'The tallest letters on the lecture block point to an open sky.',short:'LHC'},
 {n:'Old Boys’ Hostel',x:10.8,z:-11,h:13,rx:16,rz:-11,hint:'Above rows of dorm windows, a water tank keeps watch.',short:'Hostel'},
 {n:'Library Garden',x:-4,z:-21,h:0,hint:'Find the reading bench beneath the clock.',short:'Library'},
 {n:'Chai Corner',x:11,z:20,h:0,hint:'Where the kettle is still warm after the mess closes.',short:'Chai'},
 {n:'Sports Pavilion',x:32,z:23,h:0,hint:'Take the bench that overlooks the court.',short:'Sports'},
 {n:'Lab Courtyard',x:-33,z:-9,h:0,hint:'Past the lecture block, the labs have a tiny courtyard.',short:'Lab'},
 {n:'Banyan Grove',x:-19,z:27,h:0,hint:'The oldest tree near the gate has room for everyone.',short:'Grove'}
]
export const blocks=[
 [-19,3,18,18,9.6,'LHC',0], [21,-15,19,16,13,'OLD HOSTEL',1],
 [0,-34,23,15,9,'LIBRARY',2], [21,9,16,15,6.7,'DINING HALL',3],
 [-22,-25,16,19,10,'ACADEMIC',4],[-39,-24,9,19,7,'R & D',5],
 [38,-12,10,23,10,'H2',1],[26,-37,19,12,10,'H1',1],[-38,15,10,22,8,'LABS',4],
 [29,38,25,9,7,'SPORTS CENTRE',3],[-24,41,27,8,6,'STUDENT CENTRE',4]
]
export const paths=[[0,3,9,90],[0,21,84,5],[0,-2,84,6],[0,-22,28,5],[-9,1,4,22],[10,2,5,36],[-31,-1,4,62],[30.5,-5,4,68],[0,32,56,4],[-7,27,5,11],[7,27,5,11]]
export const patrols=[
 {route:[[-7,0],[5,0],[7,13],[2,18],[-6,13]],speed:1.72},
 {route:[[8,-22],[8,-7],[-10,-9],[-9,-15],[-6,-21]],speed:2.1},
 {route:[[-28,21],[-6,21],[-6,32],[-29,32]],speed:1.65},
 {route:[[24,21],[29,17],[30,-2],[13,-2],[8,18]],speed:1.65}
]
export const bushes=[],walls=blocks.map(([x,z,w,d])=>({x,z,w:w+.6,d:d+.6}))
export const inside=(p,b,pad=0)=>Math.abs(p.x-b.x)<b.w/2+pad&&Math.abs(p.z-b.z)<b.d/2+pad
export function openPath(p){return Math.abs(p.x)<43&&Math.abs(p.z)<42&&!walls.some(b=>inside(p,b,.34))}
export function blocked(a,b){for(let j=1;j<12;j++){const p={x:a.x+(b.x-a.x)*j/12,z:a.z+(b.z-a.z)*j/12};if(walls.some(w=>inside(p,w)))return true}return false}
export function guardsAt(time){return patrols.map(({route,speed},id)=>{
 let lengths=route.map(([x,z],i)=>Math.hypot(route[(i+1)%route.length][0]-x,route[(i+1)%route.length][1]-z)),s=(time*speed+(id===0?5:0))%lengths.reduce((a,b)=>a+b,0),i=0
 while(s>lengths[i])s-=lengths[i++]
 let [x,z]=route[i],[x2,z2]=route[(i+1)%route.length],k=s/lengths[i]
 return {x:x+(x2-x)*k,z:z+(z2-z)*k,angle:Math.atan2(x2-x,z2-z)+.25*Math.sin(time*1.4),role:id===1?'Warden':'Guard',reach:id===1?12:9}
})}
function texture(w,h,draw){
 let c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h)
 let tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex
}
const V=T.Vector3, white=0xffffff
export function makeWorld(canvas){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(59,1,.05,230)
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:true})
 let seed=405,rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296),pick=a=>a[Math.floor(rand()*a.length)]
 scene.fog=new T.Fog(0x8877bf,13,90)
 scene.add(new T.HemisphereLight(0xffedff,0x9486ea,1.56))
 const sun=new T.DirectionalLight(0xffc2ac,1.47);sun.position.set(-28,49,-22);scene.add(sun)
 const moonlight=new T.DirectionalLight(0xb2d7ff,1.06);moonlight.position.set(39,20,26);scene.add(moonlight)
 const add=(o,x,y,z,parent=scene)=>{parent.add(o);o.position.set(x,y,z);return o}
 const boxGeo=new T.BoxGeometry(),sphereGeo=new T.DodecahedronGeometry(.5,0),rockGeo=new T.IcosahedronGeometry(.5,0),cylGeo=new T.CylinderGeometry(.5,.5,1,12),planeGeo=new T.PlaneGeometry(),stickGeo=new T.CylinderGeometry(.5,.5,1,6)
 const normalMat=new T.MeshLambertMaterial({flatShading:true}),lightMat=new T.MeshBasicMaterial()
 const dummy=new T.Object3D(), batches=new Map()
 function stamp(geo,mat,x,y,z,w,h,d,col,rx=0,ry=0,rz=0,q=null){
   let key=geo.uuid+mat.uuid;if(!batches.has(key))batches.set(key,{geo,mat,arr:[]})
   dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(rx,ry,rz);if(q)dummy.quaternion.copy(q);dummy.updateMatrix()
   batches.get(key).arr.push([dummy.matrix.clone(),new T.Color(col)])
 }
 const box=(x,y,z,w,h,d,col,l=false,ry=0,rz=0)=>stamp(boxGeo,l?lightMat:normalMat,x,y,z,w,h,d,col,0,ry,rz)
 const ball=(x,y,z,w,h,d,col,lit=false)=>stamp(sphereGeo,lit?lightMat:normalMat,x,y,z,w,h,d,col,rand(),rand(),rand())
 const tube=(x,y,z,w,h,col,l=false)=>stamp(cylGeo,l?lightMat:normalMat,x,y,z,w,h,w,col)
 function stick(a,b,r,col,l=false){let v=new V(...a),u=new V(...b),dir=u.clone().sub(v),p=v.lerp(u,.5)
 stamp(stickGeo,l?lightMat:normalMat,p.x,p.y,p.z,r,dir.length(),r,col,0,0,0,new T.Quaternion().setFromUnitVectors(new V(0,1,0),dir.normalize()))}
 function sheet(tex,blending=T.NormalBlending,opacity=1){return new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,blending,opacity,side:T.DoubleSide})}
 const gradient=texture(128,128,c=>{let g=c.createRadialGradient(64,64,0,64,64,64);for(let [t,a] of [[0,1],[.14,.78],[.32,.45],[.55,.18],[.8,.045],[1,0]])g.addColorStop(t,'rgba(255,255,255,'+a+')');c.fillStyle=g;c.fillRect(0,0,128,128)})
 const dark=sheet(gradient,T.NormalBlending,.76),light=sheet(gradient,T.AdditiveBlending,.58)
 const shade=(x,z,w,d=w,y=.053)=>stamp(planeGeo,dark,x,y,z,w,d,1,0x090c26,-pi/2)
 const pool=(x,z,w,d=w,y=.059,col=0xff8936)=>stamp(planeGeo,light,x,y,z,w,d,1,col,-pi/2)
 const glow=(x,y,z,r,col=0xff993f)=>{stamp(planeGeo,light,x,y,z,r,r,1,col);stamp(planeGeo,light,x,y,z,r,r,1,col,0,pi/2)}
 function sign(str,x,y,z,w,h,fg='#fff1ca',bg='#1b203a',ry=0){
 let mat=sheet(texture(768,144,(c,W,H)=>{
 c.fillStyle=bg;c.fillRect(0,0,W,H);c.fillStyle=fg;c.font='900 102px Arial';c.textAlign='center';c.textBaseline='middle'
 c.fillText(str,W/2,H*.545,W*.93)
 }))
 stamp(planeGeo,mat,x,y,z,w,h,1,white,0,ry)
 }
 // A painted, equirectangular sky. The sky turns with the view.
 const skyTex=texture(4096,2048,(c,w,h)=>{
 let g=c.createLinearGradient(0,480,0,1090)
 ;[[0,'#111437'],[.43,'#24265e'],[.62,'#464498'],[.76,'#8663c0'],[.86,'#e88cb1'],[.93,'#ffb285'],[1,'#ffa889']].forEach(([t,s])=>g.addColorStop(t,s))
 c.fillStyle=g;c.fillRect(0,0,w,h)
 for(let i=0;i<2500;i++){let x=rand()*w,y=rand()*950;c.fillStyle='rgba(255,246,244,'+(.24+rand()*.75)+')';let r=.3+rand()*.95;c.beginPath();c.arc(x,y,r,0,pi*2);c.fill();if(i%37==0){c.fillRect(x-3,y-.4,6,.8);c.fillRect(x-.4,y-3,.8,6)}}
 for(let i=0;i<90;i++){
  let x=rand()*w,y=865+rand()*131,ww=25+rand()*170
  c.fillStyle=pick(['#ffada944','#ffc0b853','#7962ba48','#fa8cbf77'])
  c.beginPath();c.moveTo(x-ww,y)
  for(let k=-4;k<=4;k++)c.lineTo(x+k*ww/5,y-rand()*ww*.13*(1-Math.abs(k)/7))
  c.lineTo(x+ww,y);c.lineTo(x+.4*ww,y+ww*.024);c.fill()
 }
 })
 const sky=add(new T.Mesh(new T.SphereGeometry(170,64,40),new T.MeshBasicMaterial({map:skyTex,side:T.BackSide,fog:false,depthWrite:false})),0,0,0);sky.renderOrder=-10
 const moon=new T.Sprite(new T.SpriteMaterial({map:texture(512,512,(c)=>{
 let g=c.createRadialGradient(256,256,28,256,256,256);g.addColorStop(0,'#ffeac186');g.addColorStop(.3,'#fff1dc33');g.addColorStop(1,'#ffbdd100');c.fillStyle=g;c.fillRect(0,0,512,512)
 c.fillStyle='#fff6d9';c.beginPath();c.arc(256,256,47,0,pi*2);c.fill()
 c.fillStyle='#edd6b74a';for(let i=0;i<10;i++){c.beginPath();c.arc(235+rand()*42,233+rand()*47,rand()*7,0,2*pi);c.fill()}
 }),fog:false,depthWrite:false}));moon.scale.setScalar(51);scene.add(moon)
 for(let i=0;i<125;i++){let a=i*2.4,r=64+rand()*28,x=Math.cos(a)*r,z=Math.sin(a)*r,h=4+rand()*12
 box(x,h/2-2,z,4+rand()*6,h,6,0x262347);if(i%4==0){tube(x,h,z,.14,6,0x30314a);ball(x,h+3,z,.3,.3,.3,0xff5268,true)}}
 box(0,-.24,0,145,.45,142,0x1d554d)
 for(let [x,z,w,d] of paths){
 box(x,.002,z,w+.38,.047,d+.38,0x727497)
 box(x,.019,z,w,.034,d,0x494c76)
 }
 for(let i=-16;i<23;i++)for(let j=-3;j<=3;j++){
 let x=j*1.27,z=i*1.92
 box(x,.035,z,1.251,.022,1.894,pick([0x56577d,0x53547a,0x53567e,0x55547b,0x5b5a80]))
 }
 for(let s of [-1,1]){box(4.61*s,.053,0,.14,.085,86,0x9092b0);for(let i=-8;i<11;i++)box(4.31*s,.052,i*4,.055,.015,3.9,0xb29682)}
 const navy=0x212341,metal=0x232639,trim=0x85849f,gold=0xffc474
 function building([x,z,w,d,h,name,kind]){
 const wall=[0xb25f56,0x9c585d,0x7d6385,0x985355,0x785067,0x63637e][kind],f=z+d/2,floors=Math.round(h/3.22)
 shade(x,z,w*2,d*1.95)
 box(x,h*.5,z,w,h,d,wall)
 box(x,.36,z,w+.4,.68,d+.4,0x403954)
 box(x,h-.18,z,w+.95,.43,d+.95,trim)
 box(x,h+.015,z,w+.25,.09,d+.2,0x696882)
 for(let side=0;side<4;side++){
 const a=side*pi/2,span=side%2?d:w,u=side%2?w/2:d/2
 const local=(px,y,offset,w,h,b,color,on=false)=>box(x+px*Math.cos(a)+(u+offset)*Math.sin(a),y,z-px*Math.sin(a)+(u+offset)*Math.cos(a),w,h,b,color,on,a)
 for(let k=0;k<floors;k++){
 let y=k*3.2
 local(0,y+.13,.12,span+.5,.27,.49,kind===1?0x725772:trim)
 local(0,y+2.94,.08,span+.4,.15,.3,0x43374e)
 let count=Math.floor(span/(kind===1?2.24:2.84)),cw=span/count
 for(let j=0;j<count;j++){
 let px=-span/2+cw*(j+.5),ww=cw*(kind===1?.63:.82)
 let color=pick([0xffb761,0xffce80,0xffdc99,0x42426b,0x343457,0x596295,0xfb9061,0x333957,0x272a4e])
 if(k===0&&kind===3)color=0xffbe60
 local(px,y+1.65,.06,ww+.16,1.87,.12,navy)
 local(px,y+1.67,.14,ww,1.65,.05,color,true)
 local(px,y+1.66,.19,.07,1.78,.05,navy)
 local(px,y+2.13,.2,ww,.056,.055,navy)
 local(px,y+.74,.22,ww+.32,.11,.38,0x97899b)
 if(rand()>.45)local(px+ww*.32,y+1.62,.18,ww*.28,1.55,.05,0x875b77)
 if(kind===1){local(px,y+.45,.47,ww+.46,.1,.08,navy);local(px,y+.22,.46,.06,.43,.06,navy)}
 }
 }
 for(let i=-1;i<=1;i+=2){local(i*(span/2-.16),h*.5,.19,.43,h,.46,0xa4818e)}
 local(0,h+.29,.05,span+.3,.49,.19,0x9e8daa)
 local(0,h+.56,.055,span+.4,.06,.25,0xbab0bb)
 if(kind===0||kind===2||kind===3){
 local(0,h-.49,.36,span,.08,.09,gold,true)
 for(let j=1;j<5;j++)local(span*(j/5-.5),h/2,.38,.24,h,.58,0xb98a83)
 }
 }
 box(x,1.63,f+.38,4,3.1,.38,navy)
 for(let j of [-1,1]){box(x+.89*j,1.56,f+.6,1.65,2.65,.1,0xda975b,true);box(x+j*2.45,1.57,f+1.8,.2,3,.22,trim)}
 box(x,3.15,f+1.05,5.8,.31,2.27,0x39314b);box(x,3,f+2.2,5.55,.09,.11,0xffb755,true);pool(x,f+1.55,8,6)
 sign(name,x,3.64,f+.54,Math.min(7,1.3+name.length*.48),.9)
 if(kind<=1){
 let side=kind===0?1:-1,face=x+side*w/2,ez=sites[kind].z
 box(face,1.55,ez,1.55,3.1,3.4,navy);box(face+side*.8,1.45,ez,.1,2.9,2.42,0x426478)
 box(face+side*.85,1.4,ez,.1,2.8,.05,navy)
 box(face+side*.42,3.12,ez,2.25,.2,4.2,0x8484a8)
 box(face+side*1.55,3.04,ez,.05,.11,4,0xc4ff62,true)
 sign('ROOF   /   LIFT',face+side*.97,2.68,ez,2.74,.58,'#c7ff71','#1b2734',side*pi/2)
 pool(face+side*1.7,ez,5,6,.066,0x94dd69)
 let top=h+.07
 box(x-2,top+1.4,z-4,4,2.8,3.7,wall);box(x-2,top+2.84,z-4,4.46,.2,4.15,trim)
 tube(x-2,top+4,z-4,2.1,2.25,navy);for(let v of [3,3.7,4.5,5.1])tube(x-2,top+v,z-4,2.16,.08,0x5b5168)
 const pos=sites[kind]
 box(pos.rx,top+.04,pos.rz,4.9,.06,3.7,0xa24962)
 for(let j of [-1,1])box(pos.rx,top+.078,pos.rz+j*1.6,4.88,.02,.11,0xffb862)
 for(let j=0;j<3;j++)box(pos.rx-1.45+j*1.45,top+.17,pos.rz-1,.8,.23,.6,j?0xff9c5d:0x51759c,false,j*.34)
 pool(pos.rx,pos.rz,6,6,top+.14)
 for(let i of [-1,1]){tube(pos.rx+3*i,top+1.5,pos.rz-2,.08,3,metal);ball(pos.rx+2*i,top+.45,pos.rz+1.4,.51,.85,.51,gold,true);glow(pos.rx+2*i,top+.55,pos.rz+1.4,2)}
 stringLights([pos.rx-3,top+3,pos.rz-2],[pos.rx+3,top+3,pos.rz-2],.53,9)
 }
 if(kind===0){
 box(x+4.9,h*.53,f+.51,4.9,h*.96,.67,0x843e45)
 for(let i=0;i<8;i++)box(x+2.8+i*.6,h*.52,f+.86,.073,h*.95,.08,0xa96563)
 sign('LHC',x+4.9,h*.72,f+.98,4.3,1.8,'#fff2cb','transparent')
 for(let j=0;j<3;j++)box(x+3.6+j*1.28,2.18,f+.88,.65,3.97,.12,0x393153)
 }
 if(kind===2){
 box(0,6,f+1,5.6,12,1.9,0x75475d)
 box(0,12.1,f+1,6.2,.46,2.3,trim)
 sign('IIIT DELHI',0,6.53,f+2,5.4,1.05)
 const clock=sheet(texture(256,256,(c)=>{c.translate(128,128);c.fillStyle='#ffdfa0';c.beginPath();c.arc(0,0,123,0,pi*2);c.fill();c.fillStyle='#413751';for(let j=0;j<12;j++){c.fillRect(-4,-111,8,18);c.rotate(pi/6)}c.rotate(1.7);c.fillRect(-5,-85,10,86);c.rotate(2);c.fillRect(-5,-60,10,60)}))
 stamp(planeGeo,clock,0,9.57,f+2.01,3.35,3.35,1,white)
 }
 }
 function stringLights(a,b,dip,count){
 let prev=a
 for(let i=1;i<=count;i++){
 let t=i/count,[x,y,z]=a.map((v,j)=>v+(b[j]-v)*t);y-=4*dip*t*(1-t)
 stick(prev,[x,y,z],.028,0x151834);prev=[x,y,z]
 ball(x,y-.091,z,.135,.19,.135,0xffedb1,true);glow(x,y-.091,z,.98,0xff9331)
 }}
 blocks.forEach(building)
 function tree(x,z,h=6,type=0){
 shade(x,z,h*1.4,h*.99)
 tube(x,h*.305,z,h*.066,h*.61,0x38283f)
 let colors=type===1?[0xb55868,0xd36861,0xee895f,0x974066]:type===2?[0x16485a,0x17344f,0x28556b,0x263f5e]:[0x15565a,0x277463,0x114652,0x276057,0x33785e]
 for(let i=0;i<7;i++){
 let a=i*2.38,r=(i===0?0:.17+rand()*.075)*h,bx=x+Math.sin(a)*r,bz=z+Math.cos(a)*r,by=h*(i===0?.9:.52+rand()*.33),w=(.36+rand()*.22)*h
 if(i<5)stick([x,h*.34,z],[bx,by,bz],h*.035,0x382b40)
 ball(bx,by,bz,w,w*.91,w,pick(colors))
 for(let j=0;j<3;j++)ball(bx+(rand()-.5)*w,by+(rand()-.5)*w*.8,bz+(rand()-.5)*w,w*.56,w*.5,w*.57,pick(colors))
 }}
 for(let j=-48;j<=48;j+=4){
 for(let s of [-1,1]){tree(46*s+rand(),j,6+rand()*8,2);tree(j,46*s+rand(),5+rand()*7,2)}
 }
 for(let [x,z,h,t] of [[-7,17,7.2,0],[8,19,6.5,0],[-7,31,7],[6,32,7.4],[9,6,6],[-6,-6,5.4,1],[7,-5,7],[-10,-17,6],[10,-17,6,1],[-15,16,6.5],[-22,17,5.6,1],[-21,27,10],[18,28,5],[26,26,4.8],[8,-23,5],[-8,-24,6],[-30,-6,7],[36,26,7],[-26,31,6],[-28,14,5],[-36,5,4],[38,3,5],[6,26,5.2,1],[-8,37,6],[6,39,6]])tree(x,z,h,t)
 function hedge(x,z,w,d){
 bushes.push({x,z,w,d})
 shade(x,z,w+2,d+1.6)
 box(x,.23,z,w,.43,d,0x1d4252)
 for(let j=0;j<w*d*3.4;j++){
 let px=x+(rand()-.5)*w,pz=z+(rand()-.5)*d
 ball(px,.49+rand()*.28,pz,.87,.7+rand()*.39,.89,pick([0x318166,0x226453,0x195352,0x32815b,0x215868]))
 if(rand()>.69)ball(px,.98,pz,.14,.095,.15,pick([0xe37c95,0xffc95b,0xe099dc]))
 }}
 for(let s of [-1,1]){
 for(let z of [-14,-7,6,15,26,36])hedge(s*5.76,z,1.68,4.2)
 hedge(s*17,24,7,1.45);hedge(s*20,17.7,7,1.55);hedge(s*8,-20,2,2)
 }
 hedge(-28,-10,1.6,7);hedge(25,-4,6,1.6);hedge(29,8,2,7)
 for(let j=0;j<1900;j++){
 let x=rand()*70-35,z=rand()*65-30
 if(paths.some(([a,b,w,d])=>Math.abs(x-a)<w/2+.4&&Math.abs(z-b)<d/2+.4))continue
 for(let i=-1;i<=1;i++)box(x+i*.06,.1,z,.043,.13+rand()*.21,.05,pick([0x2e796a,0x358375,0x206561]),false,0,-i*.45)
 }
 function bench(x,z,rot=0,y=0){
 let cs=Math.cos(rot),sn=Math.sin(rot)
 function piece(a,b,off,w,h,d,c){box(x+cs*a+sn*off,y+b,z-sn*a+cs*off,w,h,d,c,false,rot)}
 for(let i of [-1,1]){
 piece(i, .28,0,.12,.51,.74,metal);piece(i,.66,-.31,.1,.94,.1,metal)
 }
 for(let i=0;i<3;i++)piece(0,.54,.25-i*.24,2.58,.1,.21,0xb76b47)
 for(let i=0;i<2;i++)piece(0,.86+i*.24,-.32,2.55,.2,.1,0xc07750)
 shade(x,z,4,2,y+.052)
 }
 for(let s of [-1,1]){bench(s*6,10,-s*pi/2);bench(s*6,29.7,-s*pi/2);bench(s*12.5,23.9,pi)}
 bench(-4,-22);bench(-19,26);bench(-34,-10);bench(33,24,pi)
 for(let s of [-1,1]){
 for(let z of [-20,-4,12,23.7,35]){
 let x=s*4.97
 tube(x,2.35,z,.105,4.7,metal);tube(x,.46,z,.23,.88,metal);tube(x,.11,z,.45,.2,navy)
 stick([x,4.5,z],[x-.82*s,4.5,z],.092,metal)
 let a=x-.8*s
 tube(a,4.42,z,.51,.14,navy);tube(a,4.2,z,.33,.4,0xffe5a1,true);tube(a,3.97,z,.42,.09,metal)
 glow(a,4.2,z,3.45);pool(a,z,9,10,.067,0xff9539);shade(x,z,1)
 if(z===12||z===23.7){
  let b=x+s*.63
  box(b,3.82,z,1.32,.042,.075,navy)
  box(b,2.78,z,1.03,2.03,.055,s<0?0x363d87:0x20626d)
  sign('IIITD',b,2.24,z+.04,.94,.31,'#fdf5e3','transparent')
  for(let i=0;i<3;i++)box(b+(i-1)*.196,3.15+i*.105,z+.044,.115,.57,.024,0xffefd2,true,0,-.28)
 }
 }
 for(let z of [2,9,16,26,32]){
 let x=s*4.79;tube(x,.37,z,.17,.74,metal);tube(x,.67,z,.18,.14,0xffd27a,true);glow(x,.68,z,.9);pool(x,z,2.6,2.65)
 }
 }
 for(let [z,y] of [[16.5,6.1],[3,6.4],[-9,6.6]]){
 for(let s of [-1,1])tube(s*8,y/2,z,.075,y,metal)
 stringLights([-8,y,z],[8,y,z-1],1.38,21)
 }
 // Two small tea stalls, a roof court and a tiled basketball court.
 for(let [x,z] of [[12,17.6],[-33,-12]]){
 box(x,.58,z,3.8,1.15,1.45,0xa95237)
 box(x,1.16,z,4.1,.13,1.69,0xe49961)
 for(let s of [-1,1])box(x+s*1.76,1.96,z,.12,2,.12,0x6c453f)
 for(let i=0;i<11;i++)box(x+(i-5)*.39,2.89,z,.39,.27,2.3,i%2?0xf3b069:0xc74453)
 sign('CHAI',x,2.48,z+.51,1.9,.6)
 for(let j=0;j<6;j++)tube(x-.75+rand()*1.7,1.34,z+.1,.16,.26,0xffcc9b)
 glow(x,2.19,z,4);pool(x,z+1,7)
 }
 box(37,.04,12,10,.08,16,0x925777)
 for(let s of [-1,1]){box(37+4.63*s,.09,12,.12,.02,15,white);box(37,.09,12+7.46*s,9.4,.02,.12,white);tube(37,1.8,12+s*7.4,.15,3.6,metal);box(37,3.23,12+s*7.42,2,.94,.13,0xd0bfba)}
 box(37,.09,12,9.4,.02,.12,white)
 for(let [x,z] of [[-8,33],[14,5],[17,3],[-25,26],[-9,-13],[21,26],[-36,-5]]){
 box(x,.36,z,1.6,.7,3,0x35425d);box(x,.93,z,1.4,.59,1.83,navy)
 for(let s of [-1,1]){box(x+.53*s,.53,z+1.52,.32,.18,.05,0xffbb69,true);for(let v of [-1,1])ball(x+.7*s,.28,z+v,.53,.53,.53,0x161831)}
 }
 for(let {geo,mat,arr} of batches.values()){
 let m=new T.InstancedMesh(geo,mat,arr.length);arr.forEach(([mx,c],i)=>{m.setMatrixAt(i,mx);m.setColorAt(i,c)});scene.add(m)
 }
 batches.clear()
 const soft=new RoundedBoxGeometry(1,1,1,2,.19),orb=new T.SphereGeometry(.5,14,10),mats={}
 const avatarTextures=sheet(texture(160,160,c=>{
 c.fillStyle='#ddfd73';c.beginPath();c.arc(80,80,75,0,pi*2);c.fill()
 c.fillStyle='#11162b';c.fillRect(50,43,12,30);c.fillRect(97,43,12,30);c.lineWidth=9;c.strokeStyle=c.fillStyle;c.beginPath();c.arc(80,78,46,.28,pi-.28);c.stroke()
 }))
 const beamTex=sheet(texture(128,128,c=>{let g=c.createLinearGradient(0,0,0,128);g.addColorStop(0,'#ff973700');g.addColorStop(.25,'#ffa44849');g.addColorStop(1,'#ffcd59a1');c.fillStyle=g;c.beginPath();c.moveTo(0,0);c.lineTo(128,0);c.lineTo(64,128);c.fill()}),T.AdditiveBlending)
 const smokeMat=sheet(gradient,T.NormalBlending,.5)
 function person(color,style='player'){
 let guard=style==='guard',skin=0xb46b47,hair=0x211b2a
 let g=add(new T.Group(),0,0,0),body=add(new T.Group(),0,0,0,g)
 function part(p,geo,x,y,z,w,h,d,c,r=0){
 let mat=typeof c==='object'?c:mats[c]??=new T.MeshLambertMaterial({color:c})
 let m=add(new T.Mesh(geo,mat),x,y,z,p);m.scale.set(w,h,d);m.rotation.z=r;return m}
 let shadow=part(g,planeGeo,0,.016,.04,1.85,1.31,1,dark.clone());shadow.material.color.setHex(0x070921);shadow.rotation.x=-pi/2
 let torso=part(body,soft,0,1.015,0,.61,.79,.43,color)
 part(body,soft,0,.68,0,.594,.12,.427,guard?navy:color)
 part(body,orb,0,1.31,.01,.52,.28,.43,color)
 let arms=[],legs=[]
 for(let s of [-1,1]){
 let leg=add(new T.Group(),s*.16,.72,0,body);legs.push(leg)
 part(leg,soft,0,-.294,0,.255,.6,.28,0x282842)
 part(leg,soft,0,-.56,0,.2,.15,.205,0x17182b)
 part(leg,soft,0,-.61,-.057,.244,.163,.384,guard?navy:0xf0e4cd)
 part(leg,soft,0,-.678,-.064,.25,.065,.4,guard?0x1e1828:0xfff8e6)
 part(leg,soft,0,-.577,.11,.208,.06,.042,color)
 let arm=add(new T.Group(),s*.335,1.23,0,body);arms.push(arm);arm.rotation.z=s*.118
 part(arm,soft,0,-.205,0,.228,.56,.29,color);part(arm,soft,0,-.47,0,.186,.121,.195,guard?navy:color)
 part(arm,orb,0,-.591,-.021,.169,.216,.19,skin)
 if(!guard)part(body,soft,s*.21,1.15,-.175,.078,.475,.128,navy)
 }
 let head=add(new T.Group(),0,1.57,-.017,body)
 part(head,soft,0,0,0,.481,.467,.43,skin)
 for(let s of [-1,1]){
 part(head,orb,s*.236,-.015,0,.104,.154,.095,skin)
 part(head,orb,s*.112,.01,-.217,.039,.065,.026,hair)
 part(head,soft,s*.11,.085,-.213,.093,.02,.015,hair)
 }
 part(head,soft,0,.13,.047,.547,.377,.47,hair)
 part(head,soft,0,.013,.15,.478,.28,.193,hair)
 let cone
 if(guard){
 part(head,cylGeo,0,.226,0,.579,.167,.575,navy);part(head,soft,0,.176,-.239,.496,.039,.32,navy)
 part(head,soft,0,.227,-.296,.099,.109,.05,0xffb84c)
 part(body,soft,0,1.1,0,.621,.11,.441,0xf7ae4f)
 arms[0].rotation.x=1.45
 part(arms[0],cylGeo,0,-.68,0,.15,.31,.15,0x31364e)
 part(arms[0],cylGeo,0,-.85,0,.154,.045,.155,new T.MeshBasicMaterial({color:0xffe7a1}))
 cone=part(g,planeGeo,0,.021,-4.48,7.9,9,1,beamTex);cone.rotation.x=-pi/2;cone.rotation.z=pi
 }else{
 for(let i=0;i<19;i++){let a=i*2.4;part(head,sphereGeo,Math.cos(a)*.204,.21+rand()*.106,Math.sin(a)*.18,.21+rand()*.122,.2+rand()*.146,.26,hair,rand())}
 part(head,orb,0,.246,.03,.55,.355,.5,hair)
 part(body,orb,0,1.331,.141,.685,.346,.506,color)
 part(body,soft,0,1.41,.133,.466,.071,.31,0x482c31)
 part(body,soft,0,1.01,.307,.541,.627,.31,0x191b2e)
 part(body,soft,0,1.055,.35,.514,.491,.276,0x353451)
 part(body,soft,0,.88,.476,.46,.253,.124,0x202037)
 part(body,soft,0,.949,.542,.389,.016,.018,0x7a7181)
 part(body,soft,-.152,.913,.555,.024,.09,.015,0xfdb656,.15)
 let patch=part(body,planeGeo,.026,1.153,.497,.178,.178,1,avatarTextures,-.18)
 part(body,soft,.29,.887,.333,.092,.23,.135,0xbc6046)
 part(body,soft,.29,1.017,.333,.074,.047,.092,0xffc868)
 }
 const prop=add(new T.Group(),0,-.595,0,arms[1])
 const beer=part(prop,cylGeo,0,0,-.08,.114,.253,.114,0xff9848)
 const joint=part(prop,cylGeo,0,0,-.1,.032,.24,.032,0xffedcb)
 let haze=Array.from({length:5},()=>part(g,planeGeo,0,0,0,.6,.6,.6,smokeMat))
 let stride=0
 return {g,cone,remove(){scene.remove(g)},update(p,angle,t,speed,low,action,dt){
 g.position.set(p.x,(p.y||0)+.065,p.z);g.rotation.y=angle
 stride+=dt*(speed>4?12:8)
 let k=Math.min(1,speed/2),swing=k*Math.sin(stride)+.085*(1-k)
 body.position.y=(low?-.28:0)+.032*Math.sin(2*stride)*k+.012*Math.sin(t*2)
 body.rotation.x=low?-.25:-.04*k
 body.position.z=low?.27:0
 head.rotation.y=.085*Math.sin(t*1.73)
 for(let j=0;j<2;j++){
 let sign=j*2-1;legs[j].rotation.x=.61*sign*swing+(low?sign*.54:0)
 if(!guard||j!==0)arms[j].rotation.x=-sign*swing*.49+.13
 }
 prop.visible=!!action;beer.visible=action==='beer';joint.visible=action==='smoke'
 if(action)arms[1].rotation.x=2.04+.44*Math.sin(t*3)
 haze.forEach((m,i)=>{m.visible=action==='smoke';if(m.visible){let phase=(t*.45+i*.2)%1;m.position.set(.36+phase*.41,1.5+phase*1.2,-.53);m.scale.setScalar(.26+phase*.63);m.quaternion.copy(camera.quaternion)}})
 }}
 }
 const self=person(0xffaa25),patrollers=patrols.map((_,i)=>person(i===1?0x882d52:0x354d81,'guard')),others=new Map()
 function resize(){let w=innerWidth,h=innerHeight;renderer.setPixelRatio(Math.min(devicePixelRatio,Math.max(1,Math.sqrt(2200000/(w*h))),1.85));renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=w<h?68:59;camera.updateProjectionMatrix()}
 resize();window.addEventListener('resize',resize)
 let camHeight=0
 function render(p,yaw,pitch,guards,peers,t,dt){
 let sn=Math.sin(yaw),cs=Math.cos(yaw)
 let zoom=innerWidth<700?5.9:5.35
 for(let d=.7;d<=zoom;d+=.2){
 let test={x:p.x+sn*d,z:p.z+cs*d}
 if(blocks.some(([x,z,w,b,h])=>p.y<h-1&&inside(test,{x,z,w,d:b},.48))){zoom=d-.25;break}}
 camHeight+=(p.y-camHeight)*Math.min(1,dt*9)
 if(Math.abs(p.y-camHeight)>5)camHeight=p.y
 let elevation=1.21+zoom*Math.tan(pitch+.105)
 camera.position.set(p.x+sn*zoom,camHeight+elevation,p.z+cs*zoom)
 camera.rotation.set(-pitch,yaw,0,'YXZ');camera.updateMatrixWorld()
 sky.position.copy(camera.position);moon.position.copy(camera.position).add(new V(17,22,-106))
 self.g.visible=zoom>1.41;self.update(p,p.rot,t,p.speed,p.low,p.act,dt)
 guards.forEach((b,i)=>{let n=patrollers[i];n.update(b,b.angle+pi,t,2,false,null,dt);n.cone.position.z=-b.reach/2;n.cone.scale.set(b.reach*.92,b.reach,1)})
 for(let [id,peer] of Object.entries(peers)){
 if(!others.has(id))others.set(id,person(peer.col||0x48ceae))
 others.get(id).update(peer,peer.rot,t,peer.speed,peer.low,peer.act,dt)
 }
 for(let [id,o] of others){if(!(id in peers)){o.remove();others.delete(id)}}
 renderer.render(scene,camera)
 }
 function project(x,y,z){let pt=new V(x,y,z).project(camera);return {x:(pt.x+1)*.5*innerWidth,y:(1-pt.y)*.5*innerHeight,on:pt.z<1&&pt.z>0&&Math.abs(pt.x)<1&&Math.abs(pt.y)<1}}
 return {render,project}
}

