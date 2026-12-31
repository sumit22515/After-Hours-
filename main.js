import {makeWorld,sites,blocks,paths,patrols,guardsAt,openPath,inside,bushes,dist,blocked,pi,clamp} from './world.js'
import {createIcons,Users,Settings,NotebookPen,MoonStar,MapPin,ScanLine,MessageCircle,Mic,Mouse,EyeOff,Eye,ArrowDownToLine,Footprints,X,BookOpen,Shuffle,Map as MapIcon,Copy,Clipboard,Plus,MessageSquare,Download,FileText,Video,Maximize,Flag,Play,Send,Pause,Compass,Square,Trash2,Save,Check,Cloud,Beer,PartyPopper,LogOut,PenLine,Gamepad2,ChevronRight,ChevronDown,Headphones,RotateCcw,BookMarked,Volume2,Star,Keyboard,StickyNote,Upload,UserRound,CircleHelp} from 'lucide'
const icons={Users,Settings,NotebookPen,MoonStar,MapPin,ScanLine,MessageCircle,Mic,Mouse,EyeOff,Eye,ArrowDownToLine,Footprints,X,BookOpen,Shuffle,Map:MapIcon,Copy,Clipboard,Plus,MessageSquare,Download,FileText,Video,Maximize,Flag,Play,Send,Pause,Compass,Square,Trash2,Save,Check,Cloud,Beer,PartyPopper,LogOut,PenLine,Gamepad2,ChevronRight,ChevronDown,Headphones,RotateCcw,BookMarked,Volume2,Star,Keyboard,StickyNote,Upload,UserRound,CircleHelp}
const $=i=>document.getElementById(i),icon=k=>'<i data-lucide="'+k+'"></i>',decorate=()=>createIcons({icons})
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const pick=a=>a[Math.floor(Math.random()*a.length)],id=()=>Array.from(crypto.getRandomValues(new Uint32Array(2)),x=>x.toString(36)).join('')
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem('ah:'+key))??fallback}catch{return fallback}}
const save=(key,val)=>{try{localStorage.setItem('ah:'+key,JSON.stringify(val));return true}catch{return false}}
let toastTimer
function toast(s,ms=3300){$('toast').textContent=s;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').textContent='',ms)}
let world
try{world=makeWorld($('world'))}catch(e){$('loading').textContent='3D could not start. Enable WebGL 2 or try Chrome or Edge. '+e.message;throw e}
const p={x:0,y:0,z:29,rot:0,low:false,speed:0,roof:-1,act:null},localId=id()
let username=read('name','Rookie'),peers={},yaw=0,pitch=.137,time=0,elapsed=0,guards=guardsAt(0),heat=0,grace=0,hidden=false,emoteEnd=0
let keys={},stick=[0,0],route=[],waypoint=-1,modal='',near=-1,promptKey='',cameraDrag=null,pendingReply=0
let run=read('current',null)||fresh(),sessions=read('sessions',[]),net=null
function fresh(mode='Surprise',custom=null){
 return {uid:id(),date:new Date().toLocaleDateString(),stage:0,points:0,caught:0,mode,custom,goal:-1,chapters:[],notes:[],chat:[],plot:null}
}
function persist(){
 const ok=save('current',run)
 if(!ok&&!window.warned){toast('Storage full. Export your journal before leaving.');window.warned=true}
}
function paintMission(){
 let step=run.stage
 $('missionNo').textContent=step===4?'NIGHT COMPLETE':'MISSION 0'+(step+1)
 $('title').textContent=['Find a hangout','Follow the clue','Find the twist','Finish the story','Story complete'][step]
 $('score').textContent=run.points+' PTS'
 $('brief').textContent=step===4?'Open the journal to replay your night.':step===0?'Reach a hangout spot without getting caught by the patrol.':sites[run.goal]?.hint||'Open the map to find the next clue.'
 Array.from($('progress').children).forEach((el,i)=>el.className=i<=step?'done':'')
 $('chatlines').innerHTML=run.chat.slice(-2).map(m=>'<div><strong style="color:'+(m.by===username?'#c1fc73':'#ffc588')+'">'+esc(m.by)+'</strong>'+esc(m.text)+'</div>').join('')
}
function groundSpot(i){const s=sites[i];return {x:s.x+(i===0?.8:i===1?-.8:0),z:s.z}}
function currentTarget(){return waypoint>=0?waypoint:run.goal>=0?run.goal:0}
function drawMap(c,full=false){
 let ctx=c.getContext('2d'),W=c.width,H=c.height,S=full?W/100:W/56
 ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#15253d';ctx.fillRect(0,0,W,H)
 ctx.translate(W/2,H/2);ctx.scale(S,S)
 if(!full){ctx.rotate(yaw);ctx.translate(-p.x,-p.z)}
 function rect(x,z,w,d,col){ctx.fillStyle=col;ctx.fillRect(x-w/2,z-d/2,w,d)}
 function dot(x,z,r,col){ctx.fillStyle=col;ctx.beginPath();ctx.arc(x,z,r,0,pi*2);ctx.fill()}
 rect(0,0,92,92,'#1b424a')
 for(let [x,z,w,d] of paths)rect(x,z,w,d,'#3f526a')
 rect(37,12,10,16,'#825967')
 for(let b of bushes)rect(b.x,b.z,b.w,b.d,'#32826f')
 for(let [x,z,w,d] of blocks){
 rect(x+.57,z+.86,w,d,'#141c34');rect(x,z,w,d,'#8490af');rect(x,z,w-.56,d-.56,'#4c5c80');rect(x-.6,z-.6,w-2.1,d-2.1,'#495477')
 }
 if(route.length){
 ctx.strokeStyle='#b3fb8f';ctx.lineWidth=.34;ctx.beginPath();ctx.moveTo(p.x,p.z);for(let a of route)ctx.lineTo(a.x,a.z);ctx.stroke()
 }
 guards.forEach(b=>{
 let a=pi/2-b.angle;ctx.fillStyle='#ff83674d';ctx.beginPath();ctx.moveTo(b.x,b.z);ctx.arc(b.x,b.z,b.reach,a-.48,a+.48);ctx.closePath();ctx.fill()
 dot(b.x,b.z,1,'#2e203c');dot(b.x,b.z,.72,'#ff8069')
 })
 sites.forEach((s,i)=>{
 let col=currentTarget()===i?'#c1fc73':run.chapters.find(m=>m.site===i)?'#80c2fc':'#ffcf85'
 ctx.save();ctx.translate(s.x,s.z);ctx.rotate(pi/4);rect(0,0,2.85,2.85,'#111731');rect(0,0,2.12,2.12,col);ctx.restore()
 if(full){
 ctx.font='bold 2.28px DM, sans-serif';ctx.textAlign='center';ctx.fillStyle='#111831';ctx.strokeStyle='#111831';ctx.lineWidth=.76;ctx.lineJoin='round'
 let a=clamp(s.x,-39,39);ctx.strokeText(s.short,a,s.z-2.95);ctx.fillStyle='#fff';ctx.fillText(s.short,a,s.z-2.95)
 }
 })
 for(let b of Object.values(peers)){dot(b.x,b.z,1.18,'#0e1532');dot(b.x,b.z,.87,'#7acdfa')}
 ctx.save();ctx.translate(p.x,p.z);ctx.rotate(-yaw);dot(0,0,3.2,'#141a36aa');ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(0,-2.6);ctx.lineTo(1.9,1.95);ctx.lineTo(0,1.17);ctx.lineTo(-1.9,1.95);ctx.fill();ctx.restore()
 ctx.setTransform(1,0,0,1,0,0);let n=full?0:yaw
 let x=full?W*.95:W/2+Math.sin(n)*W*.427,y=full?44:H/2-Math.cos(n)*W*.427
 ctx.font='900 '+(full?24:29)+'px DM, sans-serif';ctx.textAlign='center';ctx.lineWidth=5;ctx.strokeStyle='#171c34';ctx.strokeText('N',x,y+10);ctx.fillStyle='#fff';ctx.fillText('N',x,y+10)
}
function pathfind(i){
 const target=groundSpot(i)
 let start={x:Math.round(p.x),z:Math.round(p.z)},queue=[start],visited=new Set()
 for(let k=0;k<queue.length;k++){
 let pt=queue[k]
 if(dist(pt,target)<1.1){let arr=[];while(pt.prev){arr.push({x:pt.x,z:pt.z});pt=pt.prev}return arr.reverse()}
 for(let [dx,dz] of [[0,-1],[-1,0],[1,0],[0,1]]){
 let x=pt.x+dx,z=pt.z+dz,key=x*200+z
 if(visited.has(key))continue
 visited.add(key)
 if(openPath({x,z}))queue.push({x,z,prev:pt})
 }
 }
 return []
}
function leaveRoof(){
 if(p.roof<0)return
 Object.assign(p,groundSpot(p.roof),{y:0,roof:-1});grace=2.5
}
function walkTo(i){
 closePanel();leaveRoof();waypoint=i;route=pathfind(i);p.low=false
 if(!route.length){toast('You’re here. Press E to interact.');return}
 toast('Walking to '+sites[i].n+' · Move to take control',2200)
}
function label(k,html,x,y,cls){
 let el=$('l-'+k)
 if(!el){el=document.createElement('div');el.id='l-'+k;$('labels').append(el)}
 el.className=cls;if(el._html!==html){el.innerHTML=html;el._html=html}
 el.hidden=false;el.style.left=x+'px';el.style.top=y+'px'
}
function HUD(){
 let w=innerWidth,h=innerHeight
 for(let e of $('labels').children)e.hidden=true
 let list=waypoint>=0?[waypoint]:run.goal>=0?[run.goal]:[0,1,2,3,4,5,6].sort((a,b)=>dist(p,sites[a])-dist(p,sites[b]))
 if(waypoint<0&&run.stage===0&&p.z>18&&Math.abs(p.x)<5)list=[0,1,6,3]
 let used=[]
 for(let i of list){
 let s=sites[i],d=dist(p,s),pos=world.project(s.x,i<2?3.23:1.4,s.z)
 if(!pos.on||p.roof>=0||d<2.7||pos.y<70||used.length>=(w<700?1:2))continue
 pos.x=clamp(pos.x,88,w-88)
 if(pos.y<275&&w>760&&w<1100){pos.x=clamp(pos.x,(w>990?388:330),w-278)}
 if(w<=760&&pos.y<220)pos.y=220
 if(w>760&&w<990&&pos.x<=331)pos.x+=15
 if(used.some(a=>Math.abs(a-pos.x)<175))continue
 if(w>=1100&&pos.x<385&&pos.y<300)pos.x=385
 if(w>=1100&&pos.x>w-290&&pos.y<315)pos.x=w-290
 label(i,'<span>'+s.n+' <b>'+Math.round(d)+' m</b></span><i></i>',pos.x,pos.y+34,'marker'+(used.length?' alt':''))
 used.push(pos.x)
 }
 for(let [uid,a] of Object.entries(peers)){
 let pos=world.project(a.x,a.y+2.25,a.z)
 if(pos.on&&dist(p,a)<24)label(uid,esc(a.name),pos.x,pos.y,'nametag')
 }
 let mins=(21*60+40+Math.floor(elapsed/12))%(24*60)
 $('time').textContent=String(Math.floor(mins/60)%12||12).padStart(2,'0')+':'+String(mins%60).padStart(2,'0')+(mins>=720?' PM':' AM')
 $('place').textContent=p.roof>=0?sites[p.roof].n:near>=0?sites[near].n:p.x<-28?'Lab Lane':p.z<-17?'Library Walk':p.x>26?'Sports Court':p.z>34?'Main Gate':p.x>6&&p.z>8?'Dining Block':'Central Quad'
 $('risk').textContent=heat>0?'Spotted':hidden?'Hidden':p.low?'Crouched':'Unseen'
 $('stealth').style.color=heat>45?'#ff816e':heat>0?'#ffcd71':'var(--lime)'
 $('meter').firstElementChild.style.width=heat+'%'
 let hint=near>=0?((near<2&&p.roof<0)?'Take lift to '+sites[near].n:run.stage===4?'Hang out':run.goal<0?'Claim '+sites[near].short+' spot':run.goal===near?'Open clue':'Hang out'):route.length?'Stop walking':p.roof>=0?'Leave terrace':''
 if(hint!==promptKey){
 promptKey=hint;$('hint').innerHTML=hint?'<button><kbd>E</kbd>'+hint+'</button>':''
 if(hint)$('hint').firstChild.onclick=interact
 }
 drawMap($('mini'));if(modal==='map')drawMap($('map'),true)
}
function move(dt){
 grace=Math.max(0,grace-dt)
 let right=(+!!keys.KeyD-!!keys.KeyA)+stick[0],forward=(+!!keys.KeyW-!!keys.KeyS)-stick[1]
 if(right||forward)route=[]
 let sn=Math.sin(yaw),cs=Math.cos(yaw),dx=right*cs-forward*sn,dz=-right*sn-forward*cs
 if(route.length){
 let dest=route[0],d=dist(p,dest)
 if(d<.24){route.shift();if(!route.length){waypoint=-1;return}}
 dx=route[0].x-p.x;dz=route[0].z-p.z
 let look=route[Math.min(4,route.length-1)],target=Math.atan2(p.x-look.x,p.z-look.z)
 yaw+=Math.atan2(Math.sin(target-yaw),Math.cos(target-yaw))*Math.min(1,dt*4)
 }
 let mag=Math.hypot(dx,dz),speed=mag?(p.low?2.16:(keys.ShiftLeft||keys.ShiftRight||keys.run)?6.9:4.16):0
 p.speed=speed
 if(speed){
 let angle=Math.atan2(-dx,-dz)
 p.rot+=Math.atan2(Math.sin(angle-p.rot),Math.cos(angle-p.rot))*Math.min(1,dt*15)
 let can=q=>p.roof<0?openPath(q):inside(q,{x:blocks[p.roof][0],z:blocks[p.roof][1],w:blocks[p.roof][2],d:blocks[p.roof][3]},-.58)
 let nx=p.x+dx/mag*speed*dt,nz=p.z+dz/mag*speed*dt
 let oldx=p.x,oldz=p.z
 if(can({x:nx,z:p.z}))p.x=nx
 if(can({x:p.x,z:nz}))p.z=nz
 if(route.length&&oldx===p.x&&oldz===p.z){route=[];toast('Path blocked. Try moving around the corner.')}
 }
 if(keys.ArrowLeft||keys.KeyQ)yaw+=dt*1.9
 if(keys.ArrowRight)yaw-=dt*1.9
 if(p.act&&time>emoteEnd)p.act=null
 near=p.roof>=0?(dist(p,{x:sites[p.roof].rx,z:sites[p.roof].rz})<3?p.roof:-1):sites.findIndex(s=>dist(p,s)<(s.h?3.1:3.55))
 hidden=p.roof>=0||p.low&&bushes.some(b=>inside(p,b,.33))
 let seen=null
 if(!grace&&!hidden)for(let b of guards){
 let d=dist(p,b),dot=((p.x-b.x)*Math.sin(b.angle)+(p.z-b.z)*Math.cos(b.angle))/Math.max(d,.001)
 if(d<1.58||(d<b.reach*(p.low?.59:speed>5?1.29:1)*(p.act?1.4:1)&&dot>.891&&!blocked(p,b))){seen=b;break}
 }
 heat=clamp(heat+dt*(seen?(seen.role==='Warden'?61:49):-40),0,100)
 if(heat>=100){
 let lost=Math.min(25,run.points)
 Object.assign(p,{x:0,z:29,y:0,low:false,rot:0,roof:-1,act:null})
 heat=0;grace=4;route=[];keys={};stick=[0,0];yaw=0;pitch=.137
 submit({kind:'catch'});toast((seen?.role||'Patrol')+' caught you! Back at the quad'+(lost?' · −'+lost+' pts':''))
 }
}
function frame(now){
 let dt=Math.min(.065,(now-last)/1000);last=now;time+=dt
 if(!modal){elapsed+=dt;guards=guardsAt(elapsed);move(dt)}else p.speed=0
 if(!movieStop&&(!modal||now-lastRender>240)){
 world.render(p,yaw,pitch,guards,peers,time,dt);lastRender=now
 }
 if(time-lastHUD>.075){HUD();lastHUD=time;networkStep()}
 requestAnimationFrame(frame)
}
let last=performance.now(),lastHUD=-1,lastRender=-500
function start(){decorate();paintMission();frame(last);$('loading').hidden=true}
function networkStep(){if(net)net.step()}
import {room,codeForRoom} from './network.js'
import {memory} from './memory.js'
const stories=[
 ['Tomorrow’s voicemail','Your phone rings. It’s you, exactly one year from tonight. What are you begging your friends to start?','The audio cuts out after “Whatever happens, don’t forget…” Finish the warning.','A second message arrives from the friend who said no. What changed their mind?','You have ten seconds to reply to the future. What do you promise to do tomorrow?'],
 ['A fifth name','An extra name appears in your group chat. How does this stranger know your oldest inside joke?','They send a photo of something you left here last year. Describe it.','In the photo, one of you is wearing a uniform from 2050. What is their job?','The stranger asks for a memory in exchange for their name. Which one do you give up?'],
 ['Midnight founders','What campus problem would you fix if you could break one law of physics?','Your first customer is a chai seller who refuses to use a phone. How does it work for them?','It goes viral for a reason nobody expected. What do people actually use it for?','The sun is coming up. Name the project and the smallest way to test it today.'],
 ['The missing minute','At 11:59 every clock stops. Only the crew can move. What do you do first?','Something impossible is written on a wall in your own handwriting. Read it aloud.','You can start time again, but one campus rule will change forever. Which one?','It’s 12:01. What tiny detail proves the whole thing really happened?'],
 ['No one graduates','You find a ticket to your last night at college. Who should be there with you?','On the back is a campus tradition that hasn’t been invented yet. What is it?','The ticket only works if someone admits a ridiculous secret. Make one up.','Give the night a closing line that your friends will repeat ten years from now.']
]
const starter=[
 ['We place a paper cup in the middle and make one rule.','We want a room where every unfinished idea gets a second chance.','It begins with a borrowed scooter and a promise nobody remembers.'],
 ['A folded receipt has our names on it, dated next Thursday.','We build a version that works with just a coin and a bell.','A voice on the other side says, “I was there too.”'],
 ['Every stranger on campus knows our secret handshake.','Our worst idea becomes the only one people want to try.','None of this happened in the same timeline.'],
 ['We meet at sunrise with one notebook and no excuses.','Years later, the light is still on for the next crew.','We leave the key where the story began.']
]
const btn=(i,txt,ic='',cls='')=>'<button id="'+i+'" class="'+cls+'">'+(ic?icon(ic):'')+txt+'</button>'
function on(i,fn){if($(i))$(i).onclick=fn}
function release(){keys={};stick=[0,0];cameraDrag=null;$('joystick').firstElementChild.style.transform='';$('run').classList.remove('primary')}
function show(type,tag,title,html,wide=false){
 release();modal=type;$('eyebrow').textContent=tag;$('paneltitle').textContent=title;$('content').innerHTML=html
 $('overlay').hidden=false;$('panel').className=wide?'wide':'';$('panel').scrollTop=0;decorate();$('close').focus({preventScroll:true})
}
function closePanel(){modal='';$('overlay').hidden=true;$('content').innerHTML='';document.activeElement?.blur();release()}
function resetPos(){
 Object.assign(p,{x:0,y:0,z:29,rot:0,low:false,speed:0,roof:-1,act:null})
 pitch=.137;yaw=0;route=[];waypoint=-1;heat=0;near=-1;elapsed=0;grace=3;release()
}
function showMap(){
 let i=currentTarget()
 show('map','IIITD  /  FICTIONAL CAMPUS','Campus map','<canvas id="map" width="840" height="795"></canvas><small>White marks you. Red cones show patrols. Green marks the current route. Walking follows paths, even when a guard is nearby.</small><label>Destination<select id="dest">'+sites.map((s,j)=>'<option value="'+j+'" '+(j===i?'selected':'')+'>'+s.n+' · '+Math.ceil(dist(s,p))+' m'+(run.goal===j?' · Clue':'')+'</option>').join('')+'</select></label><div class="row even">'+btn('pin','Mark spot','flag')+btn('auto','Walk here','footprints','primary')+'</div>')
 drawMap($('map'),true)
 $('map').onclick=e=>{
 let r=e.currentTarget.getBoundingClientRect(),s=Math.min(r.width/840,r.height/795)*8.4,pt={x:(e.clientX-r.left-r.width/2)/s,z:(e.clientY-r.top-r.height/2)/s}
 let i=sites.map((v,i)=>({i,d:dist(v,pt)})).sort((a,b)=>a.d-b.d)[0].i
 $('dest').value=i;waypoint=i
 }
 $('dest').onchange=()=>{waypoint=+$('dest').value}
 on('pin',()=>{waypoint=+$('dest').value;route=[];closePanel();toast(sites[waypoint].n+' marked on your map')})
 on('auto',()=>walkTo(+$('dest').value))
}
function mission(){
 if(run.stage===4)return journal()
 let i=run.goal<0?currentTarget():run.goal
 show('mission',run.mode+'  /  '+(run.stage+1)+' of 4',$('title').textContent,'<p>'+(run.stage===0?'Pick any of seven hangouts. Use the glowing lifts at LHC and Old Boys’ Hostel to reach the terraces.':esc(sites[i].hint))+'</p><div class="card"><h3>'+sites[i].n+'</h3><small>'+Math.ceil(dist(p,sites[i]))+' m away · '+(sites[i].h?'Lift to the roof':'Ground level')+'</small>'+btn('walk','Walk to this spot','footprints','primary')+btn('choose','Choose on map','map')+'</div><p>Press E or tap the prompt at a spot. Add a line to the story for 100 points. Getting caught costs up to 25 points.</p><small>Crouch inside hedges for cover. A full detection bar sends you back to the quad. The warden spots you faster than a guard.</small>'+btn('plan','Story modes','shuffle'))
 on('walk',()=>walkTo(i));on('choose',showMap);on('plan',modes)
}
function archive(r){
 if(!r||!(r.chat.length+r.notes.length+r.chapters.length||r.hasAudio))return
 sessions=[r,...sessions.filter(s=>s.uid!==r.uid)].slice(0,12)
 if(!save('sessions',sessions))toast('Storage full. Export your journal to keep this session.')
}
function newNight(custom=null){
 if(net&&!net.host)return
 if(mem.recording){toast('Stop your recording first.');return}
 archive(run);run=fresh(custom?'Director':'Surprise',custom);resetPos();changed();closePanel();toast(run.mode+' night started · Find a hangout')
}
function modes(){
 if(net&&!net.host)return toast('The room host controls story mode.')
 show('modes','New night','Pick a story mode','<div class="card"><h3>Surprise</h3><p>Find a spot to reveal the premise. The game picks a new route as you play, so even the host goes in blind.</p>'+btn('random','Start surprise night','shuffle','primary')+'</div><div class="card"><h3>Director</h3><p>Write four scene prompts for your friends and choose where the next clues appear.</p>'+btn('write','Plan a night','pen-line')+'</div><small>Starting a night archives the current story in this browser. The journal holds the last 12 sessions.</small>')
 on('random',()=>newNight());on('write',()=>director(false))
}
function director(edit){
 if(net&&!net.host)return
 let old=edit?run.custom:read('draft',null),stage=edit?run.stage:0
 show('director','Director  /  host controls',edit?'Edit upcoming clues':'Plan a night','<label>Story name<input maxlength="54" id="plotName" value="'+esc(old?.title||'')+'" placeholder="The last metro"></label>'+[0,1,2,3].slice(stage).map(i=>'<div class="card"><h3>'+['Opening · any hangout','Second stop','Plot twist','Finale'][i]+'</h3>'+(i?'<select aria-label="Scene '+(i+1)+' destination" id="to'+i+'"><option value="-1">Random unused spot</option>'+sites.map((s,j)=>'<option value="'+j+'" '+(old?.route?.[i]===j?'selected':'')+'>'+s.n+'</option>').join('')+'</select>':'')+'<textarea id="q'+i+'" aria-label="Scene '+(i+1)+' prompt" maxlength="440" placeholder="'+esc(stories[0][i+1])+'">'+esc(old?.questions?.[i]||'')+'</textarea></div>').join('')+btn('go',edit?'Apply changes':'Start director night','play','primary')+(!edit?btn('draft','Save for later','save'):'')+'<small>Blank prompts use the example text. If the next stop is the one you’re at, the game picks another spot.</small>')
 function form(){
 let questions=old?.questions?.slice()||[],route=old?.route?.slice()||[-1]
 for(let i=stage;i<4;i++){questions[i]=$('q'+i).value.trim()||stories[0][i+1];if(i)route[i]=+$('to'+i).value}
 return {title:$('plotName').value.trim()||'A night of our own',questions,route}
 }
 on('draft',()=>{save('draft',form());toast('Draft saved on this device');closePanel()})
 on('go',()=>{
 if(!edit)return newNight(form())
 let custom=form();run.custom=custom;run.mode='Director';run.plot=custom.title
 if(stage&&custom.route[stage]>=0&&custom.route[stage]!==run.chapters.at(-1).site)run.goal=custom.route[stage]
 run.prompt=custom.questions[stage];changed();closePanel();toast('Updated the remaining clues')
 })
}
function ensureStory(){
 if(run.prompt||run.stage>=4)return
 if(!run.custom&&!run.deck){let s=pick(stories);run.deck=s.slice(1);run.plot=s[0]}
 if(run.custom)run.plot=run.custom.title
 run.prompt=(run.custom?.questions||run.deck)?.[run.stage]
}
function changed(){persist();paintMission();refreshFeed();net?.sync()}
function submit(e){
 if(net&&!net.host){if(!net.ready){toast('Connect to a room or leave it first.');return false}net.send({...e,uid:run.uid});return true}
 return accept(e,{...p,name:username})
}
function accept(e,from){
 if(e.uid&&e.uid!==run.uid)return false
 let text=String(e.text||'').trim().slice(0,e.kind==='note'?5000:600)
 let by=from.name
 if(e.kind==='catch'){run.caught++;run.points=Math.max(0,run.points-25)}
 else if(e.kind==='chat'&&text){run.chat.push({by,text});run.chat=run.chat.slice(-120)}
 else if(e.kind==='note'&&text){run.notes.push({by,text});run.notes=run.notes.slice(-35)}
 else if(e.kind==='scene'||e.kind==='reveal'){
 let i=e.site
 if(!Number.isInteger(i)||!sites[i]||e.stage!==run.stage||run.stage>=4||run.goal>=0&&i!==run.goal)return false
 let s=sites[i]
 if(Math.min(dist(from,s),s.h?dist(from,{x:s.rx,z:s.rz}):999)>6.1)return false
 ensureStory()
 if(e.kind==='scene'&&text){
 let gain=100+(run.stage===3&&run.caught===0?50:0)
 run.chapters.push({site:i,by,text,prompt:run.prompt});run.points+=gain;run.stage++;run.prompt=null
 let options=sites.map((_,n)=>n).filter(n=>!run.chapters.some(c=>c.site===n))
 let planned=run.custom?.route?.[run.stage]
 run.goal=run.stage===4?-1:planned>=0&&planned!==i?planned:pick(options)
 waypoint=-1;route=[]
 if(run.stage!==4)ensureStory()
 if(by!==username)toast(by+' wrote a scene · +'+gain+' pts')
 }
 }else return false
 changed()
 return true
}
function interact(){
 if(route.length&&near<0){route=[];return}
 route=[]
 if(p.roof>=0&&near<0){leaveRoof();toast('Back on the ground');return}
 if(near<0){toast('Find a diamond marker or press M for the map.');return}
 if(heat>0&&!hidden)return toast('Get out of sight before you settle in.')
 let i=near,s=sites[i]
 if(i<=1&&p.roof<0){
 Object.assign(p,{x:s.rx,z:s.rz+.65,roof:i,y:s.h+.13,speed:0,rot:0})
 yaw=i===0?-.9:.9;pitch=.24;waypoint=-1;heat=0;keys={};stick=[0,0];toast('Welcome to the terrace · E to hang out')
 return
 }
 hangout(i)
}
let sceneDraft={}
function hangout(i){
 let active=run.stage<4&&(run.stage===0||run.goal===i),stage=run.stage,s=sites[i]
 if(active&&!run.prompt){
 if(!submit({kind:'reveal',site:i,stage}))return
 if(!run.prompt){pendingReply=i+1;toast('Asking the host for a clue…');return}
 }
 let prior=run.chapters.at(-1),draftKey=run.uid+stage
 show('spot',active?'Scene '+(stage+1)+'  /  '+run.plot:'Hangout',s.n,
 (active?(prior?'<small>Last line by '+esc(prior.by)+' · '+esc(prior.text.slice(0,180))+'</small>':'')+'<div class="card"><div class="line">Your prompt</div><p>'+esc(run.prompt)+'</p></div><textarea id="line" maxlength="600" placeholder="What happens next? Add your crew’s line…">'+esc(sceneDraft[draftKey]||'')+'</textarea><div class="row">'+btn('spark','Give me an idea','shuffle','chip')+btn('talk','Crew chat','message-circle','chip')+'</div>'+btn('commit',stage===3?'Finish our story':'Save scene · +100 pts','check','primary'):'<p>'+(stage===4?'Your story is complete. Stay and hang out, or open the journal to relive the night.':'The next clue is at '+sites[run.goal].n+'. You can still hang out here.')+'</p>'+btn('talk','Crew chat','message-circle')+btn('next',stage===4?'Open journal':'Next mission',stage===4?'book-marked':'flag','primary'))+
 '<div class="card"><small>Optional avatar actions · fictional adults</small><div class="row even">'+btn('smoke','Virtual joint','cloud','chip')+btn('beer','Virtual beer','beer','chip')+'</div><small>Visible for 20 seconds. Chat with Enter. Actions increase detection range on the ground.</small></div>'+(p.roof>=0?btn('down','Take lift down','log-out'):''))
 on('next',mission);on('talk',chat)
 if(active){
 $('line').oninput=()=>sceneDraft[draftKey]=$('line').value
 on('spark',()=>{
 let note=run.notes.at(-1)?.text
 let arr=starter[stage].filter(t=>t!==$('line').value)
 if(note)arr.push('It all comes back to our note about “'+note.slice(0,74)+'”.')
 let idea=pick(arr)
 if($('line').value&&!starter[stage].includes($('line').value))idea=$('line').value+' '+idea
 $('line').value=idea.slice(0,600);$('line').oninput()
 })
 on('commit',()=>{
 let text=$('line').value.trim()
 if(!text)return toast('Write a line or use “Give me an idea”.')
 if(stage!==run.stage){toast('A friend already saved that scene.');return mission()}
 if(!submit({kind:'scene',stage,site:i,text}))return toast('Visit the current clue to save your line.')
 delete sceneDraft[draftKey];closePanel()
 if(net&&!net.host)return toast('Sent to the host')
 if(run.stage===4)return journal()
 toast('Scene saved · +100 pts · New clue on your map')
 })
 }
 for(let act of ['smoke','beer'])on(act,()=>{p.act=act;emoteEnd=time+20;closePanel();toast('Avatar action active · Enter to chat')})
 on('down',()=>{leaveRoof();closePanel()})
}
function refreshFeed(){
 if(modal!=='chat'||!$('log'))return
 $('log').innerHTML=run.chat.length?run.chat.map(m=>'<div class="card"><strong class="accent">'+esc(m.by)+'</strong><p>'+esc(m.text)+'</p></div>').join(''):'<p>What’s on your mind tonight? Drop a line or bring a thought from your notes.</p>'
 $('log').scrollTop=$('log').scrollHeight
}
function chat(){
 show('chat',net?'Crew room  /  '+net.code:'Solo  /  journal','Crew chat',
 (run.prompt&&run.stage<4&&(near===run.goal||run.stage===0)?'<small>'+esc(run.prompt)+'</small>':'')+
 '<div id="log" class="stack"></div><form id="sendform" class="row"><input id="msg" maxlength="600" placeholder="Say something…" aria-label="Chat message"><button class="primary" aria-label="Send">'+icon('send')+'</button></form><small>'+(net?'Everyone in the room can save the last 120 messages.':'Playing solo. Your messages stay in the journal until you share this night.')+'</small><div class="row wrap">'+btn('group','Friends','users','chip')+btn('note','Add note','sticky-note','chip')+btn('voice','Voice','mic','chip')+(near>=0?btn('resume','Hang out','star','chip'):'')+'</div>')
 refreshFeed();$('msg').focus()
 $('sendform').onsubmit=e=>{e.preventDefault();let text=$('msg').value.trim();if(text&&submit({kind:'chat',text}))$('msg').value=''}
 on('group',invite);on('note',note);on('voice',voice);on('resume',interact)
}
function note(prefill=''){
 show('note','Story journal','Bring an idea','<p>Paste a thought from any notes app or load a text or Markdown file. Review it before adding it.</p><input type="file" id="file" aria-label="Load note file" accept=".txt,.md,text/plain,text/markdown"><textarea id="idea" maxlength="5000" rows="6" placeholder="An idea, a goal, an inside joke…">'+esc(prefill)+'</textarea><small>'+(net?'This note will be shared with everyone in the room.':'Saved in this browser with the current story.')+'</small>'+btn('addNote',net?'Share with crew':'Add to journal','plus','primary'))
 $('file').onchange=async e=>{let f=e.target.files[0];if(f&&$('idea'))$('idea').value=(await f.slice(0,24000).text()).slice(0,5000)}
 on('addNote',()=>{let text=$('idea').value.trim();if(!text)return toast('Write or select a note first.');if(submit({kind:'note',text})){toast(net?'Shared with crew':'Idea saved');closePanel()}})
 // Notes are deliberately shared only after preview.

}
import {download,highlights,exportText,reel} from './memory.js'
let movieStop=null
const mem=memory((active,clip)=>{
 $('record').classList.toggle('live',active)
 $('record').innerHTML=icon(active?'square':'mic');decorate()
 if(clip&&clip.uid===run.uid){run.hasAudio=true;persist();if(modal==='voice'||modal==='journal')journal()}
},toast)
function voice(){
 if(mem.recording){
 show('voice','Microphone on','Recording…','<p id="duration">Local microphone · '+mem.seconds+' seconds</p>'+btn('stop','Stop and save','square','primary')+'<small>Recording stops after ten minutes. Press the red microphone to stop while playing.</small>')
 on('stop',()=>{mem.stop();closePanel()});return
 }
 show('voice','Private  /  this device','Record a memory','<p>Record people near this microphone. Remote players’ microphones are not included. The recording stays in this browser.</p><label>Optional speech recognition<select id="lang"><option value="">Audio only</option>'+(mem.speech?'<option value="en-IN">English (India)</option><option value="hi-IN">हिन्दी</option><option value="en-US">English (US)</option>':'')+'</select></label><small>'+(mem.speech?'For transcription, your browser may send audio to its speech provider. Review the transcript before sharing any text.':'Automatic transcription is unavailable here. Add a transcript in the journal.')+'</small><label class="check"><input type="checkbox" id="consent">Everyone present agrees to these recording and transcription options.</label>'+btn('startmic','Start recording','mic','primary')+btn('clips','Saved memories','book-marked'))
 on('startmic',async()=>{
 if(!$('consent').checked)return toast('Get everyone’s agreement before recording.')
 let lang=$('lang').value;$('startmic').disabled=true
 if(await mem.record(run.uid,lang)){if(modal==='voice')closePanel();toast('Recording · Use the red button to stop',4200)}
 else if($('startmic'))$('startmic').disabled=false
 })
 on('clips',()=>journal())
}
setInterval(()=>{if($('duration')&&mem.recording)$('duration').textContent='Local microphone · '+mem.seconds+' seconds'},1000)
let urls=[]
function freeURLs(){urls.forEach(u=>URL.revokeObjectURL(u));urls=[]}
function journal(r=run){
 const current=r===run
 let choices=[run,...sessions.filter(a=>a.uid!==run.uid)]
 let data=[...r.chapters,...r.notes,...r.chat].map(m=>m.text).join('\n')
 let h=highlights(data)
 show('journal',r.mode+'  /  '+r.points+' pts',r.plot||'Story journal',
 (choices.length>1?'<select id="saved" aria-label="Saved nights">'+choices.map((a,i)=>'<option value="'+i+'" '+(a.uid===r.uid?'selected':'')+'>'+(i?esc(a.date):'Current night')+' · '+esc(a.plot||'Campus nights')+'</option>').join('')+'</select>':'')+
 '<div class="row even">'+btn('doc','Document','file-text')+btn('movie','Make video','video')+'</div>'+
 (current?'<div class="row wrap">'+btn('ideaBtn','Add note','plus','chip')+btn('micBtn',mem.recording?'Stop recording':'Voice memory','mic','chip')+(r.stage===4?btn('again','New night','rotate-ccw','chip primary'):'')+'</div>':'')+
 (r.stage===4?'<p class="accent">All four scenes saved.'+(r.caught===0?' Clean run · 50 bonus points!':'')+'</p>':'')+
 (data?'':'<p>Find a hangout to start your first chapter. Add notes or record a memory anytime.</p>')+
 (h.tags.length?'<div class="card"><div class="line">Key words</div><strong>'+esc(h.tags.join(' · '))+'</strong><p>'+esc(h.key)+'</p></div>':'')+
 r.chapters.map((c,i)=>'<div class="card"><div class="line">0'+(i+1)+'  /  '+sites[c.site].n+'</div><small>'+esc(c.prompt)+'</small><p>'+esc(c.text)+'</p><small>'+esc(c.by)+'</small></div>').join('')+
 r.notes.map(c=>'<div class="card"><strong>Idea · '+esc(c.by)+'</strong><p>'+esc(c.text)+'</p></div>').join('')+
 '<div id="audios" class="stack"></div>'+
 (r.chat.length?'<details><summary>Crew chat · '+r.chat.length+'</summary>'+r.chat.map(c=>'<p><b>'+esc(c.by)+'</b> '+esc(c.text)+'</p>').join('')+'</details>':'')+
 '<small>Stories save to this browser. Markdown includes chat, notes and transcripts. The silent animated recap uses excerpts. Download audio clips separately.</small>',true)
 if($('saved'))$('saved').onchange=()=>journal(choices[+$('saved').value])
 on('ideaBtn',()=>note());on('micBtn',voice);on('again',modes)
 on('doc',async()=>exportText(r,sites,await mem.clips(r.uid)))
 on('movie',async()=>{if(mem.recording)return toast('Stop your recording first.');makeMovie(r,await mem.clips(r.uid))})
 mem.clips(r.uid).then(list=>{
 if(!$('audios')||modal!=='journal')return
 freeURLs()
 $('audios').innerHTML=list.map((c,i)=>{
 let u=URL.createObjectURL(c.blob);urls.push(u);let h=highlights(c.text)
 return '<div class="card"><h3>Voice memory · '+c.dur+'s</h3><small>Private'+(c.level==null?'':' · Sound detected in '+c.level+'% of samples')+'</small><audio controls src="'+u+'"></audio><textarea id="trans'+i+'" maxlength="10000" placeholder="Add a transcript or edit what you heard…">'+esc(c.text)+'</textarea>'+(h.tags.length?'<small class="accent">'+esc(h.tags.join(' · '))+'</small><p>'+esc(h.key)+'</p>':'')+'<div class="row wrap">'+btn('an'+i,'Save & analyze','save','chip')+btn('dl'+i,'Audio','download','chip')+(current?btn('talk'+i,'Use as note','sticky-note','chip'):'')+btn('del'+i,'Delete','trash-2','chip red')+'</div></div>'
 }).join('')
 list.forEach((c,i)=>{
 on('an'+i,async()=>{c.text=$('trans'+i).value.trim();if(await mem.update(c))journal(r);else toast('Could not save changes. Download the audio instead.')})
 on('dl'+i,()=>download(c.blob,'After-Hours-'+c.id+(c.blob.type.includes('mp4')?'.m4a':c.blob.type.includes('ogg')?'.ogg':'.webm')))
 on('talk'+i,()=>note($('trans'+i).value.slice(0,5000)))
 on('del'+i,async()=>{let b=$('del'+i);if(!b.dataset.sure){b.dataset.sure='yes';b.textContent='Delete permanently?';return}await mem.remove(c.id);journal(r)})
 });decorate()
 })
}
function makeMovie(r,clips){
 show('movie','3D replay','Making your video','<p>Keep this tab open and visible. The download starts when the reel is ready.</p><h3 class="accent" id="percent">0%</h3>'+btn('stopMovie','Cancel','x'))
 try{
 movieStop=reel(r,sites,clips,(i,f,j)=>{
 let s=sites[i],a=i===-1?{x:0,y:0,z:29-f*8}:s.h?{x:s.rx,y:s.h+.13,z:s.rz}:{x:s.x,y:0,z:s.z}
 let angle=[-.95,.85,0,.55,.46,.3,-.35][i]||0
 world.render({...a,rot:angle,speed:i<0?3:0},angle+(f-.5)*.58,.17+.04*Math.sin(f*pi),guards,{},time,.04)
 return $('world')
 },n=>{if($('percent'))$('percent').textContent=n+'%'},m=>{movieStop=null;toast(m);if(modal==='movie')journal(r)})
 on('stopMovie',()=>movieStop?.())
 }catch(e){toast('Video export unavailable here. Try Chrome or Edge.');journal(r)}
}
function invite(){
 if(net){
 show('invite',net.host?'Hosting  /  up to 8 players':'Crew room','Play together','<div class="card"><small>Room code</small><div class="row"><strong class="code grow">'+net.code+'</strong>'+btn('copy','Copy','copy','chip')+'</div><small class="accent" id="status">'+esc(net.status)+'</small></div><div id="players"></div><small>Friends can open their own copy and enter this code. Keep the host’s game open. Players can save the shared story, notes and chat.</small>'+btn('back','Back to campus','gamepad-2','primary')+btn('leave',net.host?'End room':'Leave room','log-out'))
 updatePeers(peers)
 on('copy',async()=>{try{await navigator.clipboard.writeText(net.code);toast('Room code copied')}catch{toast('Select the room code to copy it.')}})
 on('back',closePanel);on('leave',()=>{net.close();net=null;updatePeers({});closePanel();toast('Playing solo · Journal kept')})
 return
 }
 show('invite','Co-op  /  2–8 players','Invite friends','<label>Your name<input id="name" maxlength="18" autocomplete="off" value="'+esc(username)+'"></label>'+btn('host','Host this night','users','primary')+'<div class="row"><input id="code" maxlength="7" placeholder="Room code" aria-label="Room code" autocapitalize="characters">'+btn('join','Join room','plus')+'</div><small>Hosting shares this night’s story, chat and notes with anyone who has your code. Voice recordings stay local. Joining archives your solo night.</small><small>Rooms use PeerJS and direct WebRTC connections. Only share your code with people you trust. Some networks block peer connections.</small>'+btn('fresh','Plan a new night','shuffle'))
 function open(host){
 let code=host?codeForRoom():$('code').value.toUpperCase().trim()
 if(!/^[A-Z0-9]{7}$/.test(code))return toast('Enter the 7-character room code.')
 if(mem.recording)return toast('Stop your recording first.')
 username=$('name').value.trim()||'Rookie';save('name',username)
 net=room(code,host,localId,()=>({...p,name:username,elapsed}),()=>{
 let {custom,deck,hasAudio,...state}=run
 return state
 },accept,(r,initial)=>{
 if(!r||!Array.isArray(r.chapters)||!Array.isArray(r.notes)||!Array.isArray(r.chat)||!Number.isInteger(r.stage)||r.stage<0||r.stage>4||!/^([a-z0-9]){1,22}$/.test(r.uid))return
 let before=run.stage
 if(run.uid!==r.uid){archive(run);resetPos()}
 run=r;persist();paintMission();refreshFeed()
 if(initial){p.x=1.6;toast('Joined the crew')}
 if(pendingReply&&run.prompt){let i=pendingReply-1;pendingReply=0;hangout(i)}
 if(!initial&&run.stage!==before){route=[];waypoint=-1;toast(run.stage===4?'Story complete · Open your journal':'Crew updated the story')}
 },updatePeers,s=>{if($('status'))$('status').textContent=s;else toast(s)})
 invite()
 }
 on('host',()=>open(true));on('join',()=>open(false));on('fresh',modes)
}
let crewText=''
function updatePeers(group){
 peers=group
 if(net&&!net.host){let t=Object.values(group).find(o=>Number.isFinite(o.elapsed))?.elapsed;if(t!=null&&Math.abs(elapsed-t)>.26){elapsed=t;guards=guardsAt(elapsed)}}
 let names=[username+' (you)',...Object.values(group).map(v=>v.name)],text=names.join(' · ')
 if($('players')&&$('players').textContent!==text)$('players').textContent=text
 let name=net?'Crew · '+names.length:'Invite friends'
 if(crewText!==name){$('invite').querySelector('span').textContent=name;crewText=name}
}
function settings(){
 show('menu','After Hours  /  campus nights','Game menu',
 '<div class="row even">'+btn('resume','Resume','play','primary')+btn('fs','Fullscreen','maximize')+'</div>'+
 btn('mode','Story modes · '+esc(run.mode),'shuffle','left')+
 (run.stage<4&&(!net||net.host)?btn('edit','Edit upcoming clues','pen-line','left'):'')+btn('help','How to play','circle-help','left')+btn('respawn','Return to the quad','rotate-ccw','left')+
 '<small>Inspired by the <a target="_blank" rel="noopener" href="https://iiitd.ac.in/sites/default/files/docs/about/2024/Informationbrochure2024-252425.pdf#page=50">IIIT Delhi campus plan</a>. This is a fictional game map. Spots and patrols are invented.</small>')
 on('resume',closePanel);on('mode',modes);on('edit',()=>director(true));on('help',help)
 on('respawn',()=>{resetPos();closePanel()})
 on('fs',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{toast('Use your browser’s fullscreen control.')}})
}
function help(){
 show('help','Field guide','How to play',
 '<p>Walk with WASD or the touch joystick. Drag the scene or use the left and right arrows to turn. Hold Shift to run. Press C to crouch inside a hedge.</p><p>Open the map with M. Pick a spot and choose Walk here for automatic movement. Take over with WASD when a red cone approaches.</p><p>Use E at a lift and again on the roof. Add a story line at each of four stops. Each scene earns 100 points. Finish unseen for a 50-point bonus.</p><p>Enter opens chat. J opens the journal. The host controls the route and prompts. Anyone at the target can save the crew’s next chapter.</p>'+btn('mapBtn','Open map','map','primary'))
 on('mapBtn',showMap)
}
function close(){if(modal==='movie')movieStop?.();else {pendingReply=0;freeURLs();closePanel()}}
on('close',close);$('overlay').onclick=e=>{if(e.target===$('overlay'))close()}
on('invite',invite);on('settings',settings);on('journal',()=>journal());on('radar',showMap);on('mission',mission);on('chat',chat)
on('record',()=>{if(mem.recording)mem.stop();else voice()})
function crouch(){p.low=!p.low;$('duck').classList.toggle('primary',p.low)}
on('duck',crouch)
window.addEventListener('keydown',e=>{
 if(e.metaKey||e.ctrlKey||e.altKey)return
 if(e.code==='Escape'){if(modal)close();else settings();return}
 if(modal)return
 if(e.key==='Enter'&&document.activeElement?.tagName==='BUTTON'&&document.activeElement.matches(':focus-visible'))return
 if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Enter','Space'].includes(e.code))e.preventDefault()
 keys[e.code]=true
 if(e.repeat)return
 if(e.code==='KeyC')crouch()
 if(e.code==='KeyM')showMap()
 if(e.code==='KeyJ')journal()
 if(e.code==='KeyE')interact()
 if(e.code==='Enter')chat()
})
window.addEventListener('keyup',e=>delete keys[e.code])
window.addEventListener('blur',release)
const view=$('world')
view.onpointerdown=e=>{document.activeElement?.blur();cameraDrag=[e.clientX,e.clientY,e.pointerId];view.setPointerCapture(e.pointerId)}
view.onpointermove=e=>{
 if(!cameraDrag||cameraDrag[2]!==e.pointerId)return
 yaw-=(e.clientX-cameraDrag[0])*.006
 pitch=clamp(pitch+(e.clientY-cameraDrag[1])*.003,-.05,.54)
 cameraDrag=[e.clientX,e.clientY,e.pointerId]
}
view.onlostpointercapture=()=>cameraDrag=null
let joy=$('joystick')
joy.onpointerdown=e=>{joy.setPointerCapture(e.pointerId);joy.onpointermove(e)}
joy.onpointermove=e=>{
 if(!joy.hasPointerCapture(e.pointerId))return
 let r=joy.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,k=Math.max(1,Math.hypot(x,y)/32)
 stick=[x/k/32,y/k/32];joy.firstElementChild.style.transform='translate('+x/k+'px,'+y/k+'px)'
}
joy.onlostpointercapture=()=>{stick=[0,0];joy.firstElementChild.style.transform=''}
$('run').onpointerdown=e=>{e.currentTarget.setPointerCapture(e.pointerId);keys.run=true;e.currentTarget.classList.add('primary')}
$('run').onlostpointercapture=e=>{keys.run=false;e.currentTarget.classList.remove('primary')}
window.addEventListener('pagehide',()=>{net?.close();if(mem.recording)mem.stop()})
setInterval(()=>{if(document.hidden&&net)networkStep()},500)
start()


