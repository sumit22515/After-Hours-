export function download(blob,name){
 const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000)
}
export function highlights(text){
 let words=text.toLowerCase().match(/[\p{L}\p{M}]{4,}/gu)||[],skip=new Set('with from have could would what into they your their than when does some every where like just about them that then this there here were more which these will because make want should need know been very also think going after before only something myself really everyone inside never night around still back friends most campus idea another thing'.split(' ')),counts=new Map()
 for(let w of words)if(!skip.has(w))counts.set(w,(counts.get(w)||0)+1)
 let tags=[...counts].sort((a,b)=>b[1]-a[1]).slice(0,5).map(a=>a[0])
 let lines=text.split(/\n+|(?<=[.!?।])\s+/).map(l=>l.trim()).filter(l=>l.length>10)
 let score=l=>tags.filter(t=>l.toLowerCase().includes(t)).length+(/could|tomorrow|build|let.s|what if|try|make|start/i.test(l)?1.5:0)
 let key=lines.sort((a,b)=>score(b)-score(a))[0]||''
 return {tags,key:key.slice(0,335)}
}
function store(mode,fn){return new Promise((yes,no)=>{
 if(!window.indexedDB){no();return}
 let q=indexedDB.open('AfterHoursMedia',1)
 q.onupgradeneeded=()=>q.result.createObjectStore('audio',{keyPath:'id'})
 q.onerror=()=>no(q.error)
 q.onsuccess=()=>{
 const db=q.result,tx=db.transaction('audio',mode),job=fn(tx.objectStore('audio'))
 tx.oncomplete=()=>{db.close();yes(job.result)};tx.onerror=()=>{db.close();no(tx.error)};tx.onabort=()=>no(tx.error)
 }
})}
export function memory(onState,notify){
 let recorder,listener,stream,timeout,live=false,temp=[],timer,started,context
 const Speech=window.SpeechRecognition||window.webkitSpeechRecognition
 async function record(uid,language){
 if(live)return
 if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){notify('Recording needs microphone support in a secure browser.');return false}
 try{
 stream=await navigator.mediaDevices.getUserMedia({audio:true})
 let chunks=[],text='',volume=0,samples=0
 recorder=new MediaRecorder(stream)
 recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
 recorder.onstop=async()=>{
 let dur=Math.round((Date.now()-started)/1000)
 stream.getTracks().forEach(t=>t.stop());live=false;clearTimeout(timeout);clearInterval(timer);listener?.stop();context?.close().catch(()=>{})
 onState(false)
 const blob=new Blob(chunks,{type:recorder.mimeType||'audio/webm'})
 if(!blob.size)return notify('No audio captured. Please try again.')
 await new Promise(done=>setTimeout(done,450))
 const clip={id:Date.now(),uid,blob,text:text.trim(),dur,level:samples?Math.round(100*volume/samples):null}
 try{await store('readwrite',s=>s.put(clip));notify('Voice memory saved in this browser.')}
 catch{temp.push(clip);notify('Local storage unavailable. Download this clip before closing.')}
 onState(false,clip)
 }
 started=Date.now();recorder.start(1000);live=true
 timeout=setTimeout(stop,600000)
 try{
 context=new AudioContext();const analyser=context.createAnalyser();context.createMediaStreamSource(stream).connect(analyser);analyser.fftSize=1024
 let data=new Uint8Array(1024)
 timer=setInterval(()=>{analyser.getByteTimeDomainData(data);let rms=Math.sqrt(data.reduce((a,x)=>a+(x-128)**2,0)/1024);samples++;if(rms>3)volume++},160)
 }catch{}
 listener=null
 if(Speech&&language)try{
 listener=new Speech();listener.continuous=true;listener.lang=language;listener.interimResults=false
 listener.onresult=e=>{for(let i=e.resultIndex;i<e.results.length;i++)if(e.results[i].isFinal)text+=' '+e.results[i][0].transcript}
 listener.onerror=e=>{if(live&&e.error!=='no-speech')notify('Speech recognition unavailable. Audio is still recording.')}
 listener.start()
 }catch{notify('Speech recognition unavailable. Audio is still recording.')}
 onState(true);return true
 }catch(e){stream?.getTracks().forEach(t=>t.stop());notify('Microphone unavailable. Check permission or add a note.');return false}
 }
 function stop(){if(recorder?.state==='recording')recorder.stop()}
 async function clips(uid){let items=await store('readonly',s=>s.getAll()).catch(()=>[]);return [...items,...temp].filter(c=>c.uid===uid).reverse()}
 async function update(clip){try{await store('readwrite',s=>s.put(clip));temp=temp.filter(t=>t.id!==clip.id);return true}catch{return false}}
 async function remove(id){temp=temp.filter(c=>c.id!==id);return store('readwrite',s=>s.delete(id)).catch(()=>{})}
 return {record,stop,clips,remove,update,speech:!!Speech,get recording(){return live},get seconds(){return Math.floor((Date.now()-started)/1000)}}
}
export function exportText(run,sites,clips){
 let parts=['# '+(run.plot||'After Hours'),'Campus nights  ·  '+run.date+'  ·  '+run.mode+'  ·  '+run.points+' points',run.caught+' patrol encounters',...run.chapters.flatMap((c,i)=>['## '+(i+1)+'. '+sites[c.site].n,c.prompt,c.by+' — '+c.text])]
 if(run.notes.length)parts.push('## Ideas',...run.notes.map(c=>c.by+' — '+c.text))
 if(run.chat.length)parts.push('## Crew chat',...run.chat.map(c=>c.by+' — '+c.text))
 for(let c of clips)parts.push('## Voice memory · '+c.dur+'s',c.text||'Audio only · Download the recording separately.')
 let h=highlights(parts.slice(3).join('\n'))
 if(h.tags.length)parts.push('## Key words',h.tags.join(' · '),h.key)
 download(new Blob([parts.join('\n\n')],{type:'text/markdown;charset=utf-8'}),'After-Hours.md')
}
export function reel(run,sites,clips,render,onProgress,end){
 const c=document.createElement('canvas');c.width=1280;c.height=720
 if(!window.MediaRecorder||!c.captureStream)throw new Error('Video export needs a browser with MediaRecorder.')
 const ctx=c.getContext('2d'),stream=c.captureStream(24),parts=[]
 let format=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm','video/mp4'].find(t=>MediaRecorder.isTypeSupported(t))
 const recorder=new MediaRecorder(stream,{...(format?{mimeType:format}:{}),videoBitsPerSecond:4400000})
 let items=[{label:'AFTER HOURS   /   '+run.date,line:run.plot||'Campus nights',site:-1},...run.chapters.map(c=>({site:c.site,label:sites[c.site].n+'   /   '+c.by,line:c.text}))]
 let extras=[...run.notes,...run.chat].slice(-3)
 for(let e of extras)items.push({site:2,label:'CREW NOTES   /   '+e.by,line:e.text})
 for(let e of clips.filter(c=>c.text).slice(0,2))items.push({site:6,label:'VOICE MEMORY',line:highlights(e.text).key||e.text})
 items.push({site:0,label:'UNTIL NEXT TIME',line:run.points+' points · '+run.chapters.length+' scenes'})
 let cancelled=false
 recorder.ondataavailable=e=>{if(e.data.size)parts.push(e.data)}
 recorder.onstop=()=>{
 stream.getTracks().forEach(t=>t.stop())
 if(!cancelled&&parts.length)download(new Blob(parts,{type:recorder.mimeType}),'After-Hours.'+(recorder.mimeType.includes('mp4')?'mp4':'webm'))
 end(cancelled?'Export cancelled':parts.length?'Video exported':'Could not record video')
 }
 recorder.start();const start=performance.now(),duration=4200
 function draw(){
 let t=(performance.now()-start)/duration,index=Math.floor(t),f=t-index
 if(index>=items.length||cancelled){recorder.stop();return}
 let item=items[index],frame=render(item.site,f,index)
 let scale=Math.max(1280/frame.width,720/frame.height),w=frame.width*scale,h=frame.height*scale
 ctx.drawImage(frame,(1280-w)/2,(720-h)/2,w,h)
 let grad=ctx.createLinearGradient(0,130,0,720);grad.addColorStop(0,'#0d102600');grad.addColorStop(.84,'#0d1026e9');ctx.fillStyle=grad;ctx.fillRect(0,0,1280,720)
 ctx.globalAlpha=Math.min(1,f*7,(1-f)*7);ctx.save();ctx.translate(64,18*(1-Math.min(1,f*6)))
 ctx.fillStyle='#c1fc73';ctx.font='bold 25px DM, sans-serif';ctx.fillText(item.label.toUpperCase(),0,446,1150)
 ctx.fillStyle='#fff';ctx.font='bold 42px DM, sans-serif'
 let lines=['']
 for(let word of item.line.slice(0,320).split(/\s+/)){
 let last=lines.at(-1);if(last&&ctx.measureText(last+' '+word).width>1120)lines.push(word);else lines[lines.length-1]=(last+' '+word).trim()
 }
 lines.slice(0,4).forEach((l,i)=>ctx.fillText(l+(lines.length>4&&i===3?'…':''),0,509+i*51,1150))
 ctx.restore();ctx.globalAlpha=1;ctx.fillStyle='#c1fc73';ctx.fillRect(0,713,1280*t/items.length,7)
 onProgress(Math.round(t*100/items.length));requestAnimationFrame(draw)
 }
 draw()
 return ()=>cancelled=true
}
