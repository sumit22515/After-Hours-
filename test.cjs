const fs=require('node:fs'), esbuild=require('esbuild'),assert=require('node:assert/strict')
const main=fs.readFileSync('main.js','utf8')
function fn(name){
 const i=main.indexOf('function '+name+'(')
 if(i<0)throw Error(name)
 let tail=main.indexOf('\n}',i)
 if(main.slice(i,main.indexOf('\n',i)).trimEnd().endsWith('}'))tail=main.indexOf('\n',i)-2
 return main.slice(i,tail+2)
}
const code=`
import {sites,blocks,pi,clamp,dist,bushes,openPath,inside,blocked,guardsAt} from './world.js'
import {highlights} from './memory.js'
import {room,codeForRoom} from './network.js'
const id=()=>Math.random().toString(32).slice(2),pick=a=>a[Math.floor(Math.random()*a.length)],changed=()=>{},username='Test',toast=()=>{},net=null
let p={},route=[],waypoint=-1,grace=1,keys={},stick=[0,0],yaw=0,time=0,heat=0,near=-1,hidden=false,guards=[],pitch=0
${main.slice(main.indexOf('const stories='),main.indexOf('const starter='))}
${['fresh','groundSpot','pathfind','move','ensureStory','accept','submit'].map(fn).join('\n')}
let run=fresh()
export async function test(assert){
 for(let s of [-1,0,1,2,3,4,5,6])for(let i=0;i<7;i++){
 if(i===s)continue
 p={...s<0?{x:0,z:29}:groundSpot(s),y:0,rot:0,low:false,roof:-1,speed:0}
 route=pathfind(i)
 assert.ok(route.length,'No path '+s+' to '+i)
 for(let tick=0;tick<3000&&route.length;tick++)move(1/30)
 assert.ok(dist(p,sites[i])<3.1,'Missed '+s+' to '+i+' '+JSON.stringify(p))
 }
 console.log('All 49 routes reached interaction range.')
 for(let k=0;k<24;k++){
 let scripted=k%2
 run=scripted?fresh('Director',{questions:['a','b','c','d'],route:[-1,2,4,0],title:'Test'}):fresh()
 for(let stage=0;stage<4;stage++){
 let site=stage===0?1:run.goal
 p=sites[site]
 assert.ok(submit({kind:'reveal',site,stage}))
 assert.ok(run.prompt)
 if(scripted)assert.equal(run.prompt,'abcd'[stage])
 assert.ok(submit({kind:'scene',site,stage,text:'We try the next clue.'}))
 assert.ok(!submit({kind:'scene',site,stage,text:'Duplicate'}))
 }
 assert.equal(run.points,450);assert.equal(run.stage,4);assert.equal(new Set(run.chapters.map(c=>c.site)).size,4)
 }
 submit({kind:'catch'});assert.equal(run.points,425)
 assert.ok(highlights('The moon finds the moon. What if we build a telescope?').tags.includes('moon'))
 console.log('24 complete stories passed with bonus, penalty, duplicate and highlight checks.')
 let code=codeForRoom(),sent,received,joined=false,visible=false,guests={},noop=()=>{}
 let host=room(code,true,'abc',()=>({x:0,z:0,name:'One'}),()=>({stage:run.stage}),e=>sent=e,noop,v=>{guests=v},noop)
 let guest=room(code,false,'def',()=>({x:4,z:2,name:'Two'}),noop,noop,(r,first)=>{received=r;joined=joined||first},v=>{visible=v.abc?.name==='One'},noop)
 let pause=()=>new Promise(r=>setTimeout(r,75))
 await pause();host.step();guest.step();await pause()
 assert.ok(joined&&visible);assert.equal(guests.def.x,4)
 guest.send({kind:'chat',text:'Moon'});run.stage=3;host.sync();await pause()
 assert.equal(received.stage,3);assert.equal(sent.text,'Moon')
 guest.close();host.close();console.log('Two local peers exchanged names, positions, chat and mission state.')
}
`
esbuild.build({stdin:{contents:code,resolveDir:process.cwd()},platform:'node',bundle:true,format:'cjs',write:false,plugins:[{name:'local-only',setup(b){b.onResolve({filter:/^peerjs$/},()=>({path:'p',namespace:'no-net'}));b.onLoad({filter:/.*/,namespace:'no-net'},()=>({contents:'export class Peer {on(){} destroy(){}}'}))}}]}).then(r=>{
 const m={exports:{}};new Function('module','exports','require',r.outputFiles[0].text)(m,m.exports,require);return m.exports.test(assert)
}).catch(e=>{console.error(e);process.exit(1)})

