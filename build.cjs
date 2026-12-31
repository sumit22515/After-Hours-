const fs=require('node:fs'), {buildSync}=require('esbuild');
const read=p=>fs.readFileSync(p,'utf8');
const bundle=buildSync({entryPoints:['main.js'],bundle:true,minify:true,charset:'utf8',write:false,legalComments:'inline',target:'es2021'}).outputFiles[0].text
const css=read('style.css').replace(/file\((.*?)\)/g,(_,file)=>'url(data:font/woff2;base64,'+fs.readFileSync('node_modules/'+file).toString('base64')+')');
const html=read('page.html').replace('/*style*/',()=>css).replace('/*script*/',()=>bundle.replace(/<\/script/gi,'<\\/script'))
fs.mkdirSync('dist',{recursive:true})
const notices=['three','peerjs','peerjs-js-binarypack','webrtc-adapter','@msgpack/msgpack','sdp','eventemitter3','lucide','@fontsource/archivo-black','@fontsource-variable/dm-sans'].map(p=>p+'\\n'+read('node_modules/'+p+(p==='webrtc-adapter'?'/LICENSE.md':'/LICENSE'))).join('\n\n')
fs.writeFileSync('dist/index.html',html.replace('</body>',()=>'<template id="third-party-notices">'+notices.replaceAll('&','&amp;').replaceAll('<','&lt;')+'</template></body>'))
console.log('Ready', html.length)
