import {Peer} from 'peerjs'
export const codeForRoom=()=>Array.from(crypto.getRandomValues(new Uint8Array(7)),n=>'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[n%31]).join('')
const key='ah-campus-v3-'
const clean=v=>Number.isFinite(v)?Math.max(-150,Math.min(v,150)):0
function player(p,uid){
 const col=[0x54ccbd,0xc48bff,0xf57193,0x68a4ed,0xee795a][uid.charCodeAt(0)%5]
 return {name:String(p.name||'Guest').slice(0,18),col,x:clean(p.x),y:clean(p.y),z:clean(p.z),rot:clean(p.rot),speed:clean(p.speed),low:!!p.low,act:['smoke','beer'].includes(p.act)?p.act:null}
}
export function room(code,host,uid,me,getRun,onEvent,onRun,onPlayers,onStatus){
 const group=key+code
 let bc,peer,server,active=true,linked=host,transport='',retryTimer=0,prev=0,cloud=false,received=Date.now(),lastNews='',remote=Object.create(null)
 const links=new Map()
 let status=text=>{if(active&&text!==lastNews){lastNews=text;onStatus(text)}}
 const post=(conn,m)=>{if(conn&&conn.open)try{conn.send(m)}catch{}}
 function toGuest(k,m){
 const link=links.get(k)
 if(!link)return
 if(link.conn)post(link.conn,m)
 else bc?.postMessage({to:k,from:uid,m})
 }
 function up(m){
 if(transport==='rtc')post(server,m)
 else if(transport==='local')bc?.postMessage({to:'host',from:uid,m})
 }
 function sync(){if(host)for(let k of links.keys())toGuest(k,{t:'run',run:getRun()})}
 function accept(k,conn,m){
 if(!active||!m||!k||k===uid||!/^[a-z0-9]{1,20}$/.test(k))return
 if(m.t==='hi'){
 if(links.size>=7&&!links.has(k)){if(conn)post(conn,{t:'full'});else bc.postMessage({to:k,from:uid,m:{t:'full'}});return}
 links.set(k,{conn,at:Date.now()});remote[k]=player(m.p,k)
 toGuest(k,{t:'hello',run:getRun()});return
 }
 let entry=links.get(k)
 if(!entry||entry.conn!==conn)return
 entry.at=Date.now()
 if(m.t==='bye'){delete remote[k];links.delete(k);conn?.close()}
 if(m.t==='p'&&m.p)remote[k]=player(m.p,k)
 if(m.t==='event'&&m.e)onEvent(m.e,remote[k])
 }
 function receive(source,m){
 if(!active||!m||(transport&&transport!==source))return
 if(m.t==='full'){status('This room is full.');return}
 received=Date.now()
 if(m.t==='hello'){
 transport=source;linked=true;clearTimeout(retryTimer)
 if(source==='local'&&peer){peer.destroy();peer=null}
 onRun(m.run,true);status(source==='local'?'Connected on this browser':'Connected to host')
 }
 if(!linked)return
 if(m.t==='run')onRun(m.run,false)
 if(m.t==='roster'){
 let all=Object.create(null)
 for(let [k,p] of Object.entries(m.all))if(k!==uid&&/^[a-z0-9]{1,20}$/.test(k)&&p)all[k]=player(p,k)
 if(all[m.host]&&Number.isFinite(m.all[m.host]?.elapsed))all[m.host].elapsed=m.all[m.host].elapsed
 onPlayers(all)
 }
 if(m.t==='bye'){linked=false;onPlayers({});status('Host left. Leave this room to play solo.')}
 }
 try{
 bc=new BroadcastChannel(group)
 bc.onmessage=({data})=>{if(host&&data.to==='host')accept(data.from,null,data.m);else if(!host&&data.to===uid)receive('local',data.m)}
 if(!host)bc.postMessage({to:'host',from:uid,m:{t:'hi',p:me()}})
 }catch{}
 function connect(){
 if(!active||transport==='local')return
 try{
 peer=new Peer(host?group:key+'player-'+uid,{debug:0})
 peer.on('open',()=>{
 cloud=true
 if(host)status('Online · Share the code with friends')
 else {
 server=peer.connect(group,{reliable:true,metadata:{uid}})
 server.on('open',()=>post(server,{t:'hi',p:me()}))
 server.on('data',m=>receive('rtc',m))
 server.on('close',()=>{if(transport==='rtc'){linked=false;onPlayers({});status('Connection closed. Leave and rejoin.')}})
 server.on('error',()=>status('Connection failed. Try another network.'))
 }
 })
 peer.on('connection',conn=>{
 if(!host){conn.close();return}
 const k=conn.metadata?.uid
 conn.on('data',m=>accept(k,conn,m))
 conn.on('close',()=>{if(links.get(k)?.conn===conn){links.delete(k);delete remote[k]}})
 conn.on('error',()=>{})
 })
 peer.on('error',e=>{if(!active||transport==='local')return
 status(host?'Online service unavailable · Same browser only':e.type==='peer-unavailable'?'Room not found. Check the code and host.':'Couldn’t connect. Try another network.')})
 peer.on('disconnected',()=>{cloud=false;if(host&&active)status('Offline · Same browser only')})
 }catch{status('Online service unavailable · Same browser only')}
 }
 retryTimer=setTimeout(connect,host?0:550)
 const limit=setTimeout(()=>{if(!host&&!linked)status('Room unreachable. Check the code or try another network.');else if(host&&!cloud)status('Offline · Same browser only')},15000)
 return {host,code,get status(){return lastNews||'Connecting…'},get ready(){return linked},sync,
 step(){
 if(!active||Date.now()-prev<75)return
 prev=Date.now()
 if(host){
 for(let [k,e] of links)if(Date.now()-e.at>30000){links.delete(k);delete remote[k];e.conn?.close()}
 const roster={t:'roster',host:uid,all:{...remote,[uid]:me()}}
 if(links.size)for(let k of links.keys())toGuest(k,roster)
 onPlayers(remote)
 }else if(linked){
 up({t:'p',p:me()})
 if(Date.now()-received>30000){linked=false;onPlayers({});status('Host is idle. Leave and rejoin when they return.')}
 }
 },
 send(e){if(linked)up({t:'event',e})},
 close(){active=false;clearTimeout(retryTimer);clearTimeout(limit);if(host){for(let k of links.keys())toGuest(k,{t:'bye'})}else up({t:'bye'});bc?.close();setTimeout(()=>peer?.destroy(),150)}
 }
}
