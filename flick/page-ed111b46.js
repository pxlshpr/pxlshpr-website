var Xt=Object.defineProperty;var Yt=(i,t,e)=>t in i?Xt(i,t,{enumerable:!0,configurable:!0,writable:!0,value:e}):i[t]=e;var _=(i,t,e)=>Yt(i,typeof t!="symbol"?t+"":t,e);var z=typeof window<"u"&&typeof document<"u",c=()=>performance.now(),w=(i,t,e)=>Math.min(e,Math.max(t,i)),$=i=>`${Math.floor(Math.max(0,i)/60)}:${String(Math.floor(Math.max(0,i)%60)).padStart(2,"0")}`,st=i=>new Promise(t=>setTimeout(t,i)),it=z?self.ManagedMediaSource||self.MediaSource:null,q=i=>String(i).split(":").reduce((t,e)=>t*60+ +e,0),Kt=i=>{let t=new URL(i,document.baseURI);return t.pathname.endsWith("/")&&(t.pathname+="index.json"),t.pathname.endsWith(".json")?{index:t.href}:{plain:t.href}},at=i=>{if(typeof i!="string")return Array.isArray(i)?i:[];if(/^\s*\[/.test(i))try{return JSON.parse(i)}catch(t){return console.warn(`Flick: the moments can't be read. ${t.message}`),[]}return i.split(/[|\n]/).map(t=>/^\s*([\d:.]+)(?:\s*[-–]\s*([\d:.]+))?\s+(.+?)\s*$/.exec(t)).filter(Boolean).map(([,t,e,s])=>({at:q(t),...e&&{to:q(e)},label:s}))},bt=({src:i,poster:t,moments:e,...s})=>{let a={...i&&Kt(i),...t&&{first:t},moments:at(e)};for(let n in s)s[n]!=null&&(a[n]=s[n]);return a},B={play:"Play",pause:"Pause",again:"Play again",place:"Place in the video",moments:"Moments in the video",video:"Video",getting:i=>i==null?"Getting the video":`Getting the video, ${i}%`,going:i=>`Going to ${i}`,weak:"Weak connection. Still trying.",gone:"The video isn't coming through.",retry:"Try again",sound:"Tap for sound",at:(i,t,e)=>`${i} of ${t}${e?`, ${e}`:""}`},yt=4,et=2500,nt=[5e3,7e3,1e4,15e3],V=[200,600,1300,2500],Mt=100,At=50,Et=30,Gt=8,vt=9e7,p={running:new Set,stores:new Map,front:null,ahead:[],timer:0,pulse:0,reply:250,rate:500,sure:!1,least:0,lately:[],last:-1e9,fetch:(i,t)=>fetch(i,t),*wanted(){let i=this.front,t=[];if(!(i&&!i.index)){if(i)for(let e of i.order())e>=i.focus&&i.at[e]<i.at[i.focus]+Gt?yield[i,e]:t.push([i,e]);for(let e of this.ahead)if(e!==i&&e.index)for(let s of e.first)e.here[s]||(yield[e,s]);yield*t}},soon(i,t,e){let s=i.piece(e);i.first=i.at.map((a,n)=>n).slice(s,s+t),this.ahead=[i,...this.ahead.filter(a=>a!==i)].slice(0,6),this.sync()},sync(i){if(i&&this.running.size){let a=[];for(let[n,r]of this.wanted())if(a.push(n.jobs.get(r)),a.length===2)break;for(let n of[...this.running])!a.includes(n)&&n.of-n.had>12e3&&this.drop(n)}clearTimeout(this.timer);let t=this.awaited(),e=c()-this.last>et,s=1/0;for(let[a,n]of this.wanted()){if(a.jobs.has(n))continue;let r=(a.again[n]||0)-c(),o=this.until()-c()-this.reply*1.15;if(this.running.size>=(t?2:yt)||t&&(e||!this.sure))break;if(this.running.size&&o>2){s=Math.min(s,o);break}if(r>0){s=Math.min(s,r);continue}this.get(a,n)}s<1/0&&(this.timer=setTimeout(()=>this.sync(),w(s,4,6e4))),this.running.size&&!this.pulse&&(this.pulse=setInterval(()=>this.look(),500))},awaited(){let i=this.front;if(!i||!i.index)return!1;let t=i.focus;for(;t<i.at.length&&i.here[t];)t++;return t<i.at.length&&i.at[t]<i.at[i.focus]+2&&i.jobs.has(t)},until(){let i=this.pace(),t=c();for(let e of this.running)t=Math.max(t,e.had?0:e.born+this.reply)+(e.of-e.had)/i;return t},midway(i){for(let t of this.running)if(t!==i&&t.had&&t.had<t.of)return!0;return!1},heard(i,t){let e=c(),s=e-this.last,a=t.had>i||this.midway(t),n=this.lately;if(this.last=e,s>(a?900:et)&&(n.length=0,this.sure=!1,this.least=0),this.least=Math.max(this.least,t.had/(e-t.born+1)),s>(a?900:120))return;n.push([s,i]);let r=0,o=0;for(let[h,f]of n)r+=h,o+=f;for(;n.length>1&&r-n[0][0]>500;){let[h,f]=n.shift();r-=h,o-=f}(r>60||o>6e4)&&(this.rate=w(o/Math.max(r,60),20,2e4),this.sure=!0)},silence(){let i=0;for(let[t]of this.lately)t>120&&(i=Math.max(i,t));return Math.min(i,500)},pace(){let i=c()-this.last;if(i<120||!this.midway())return this.rate;let t=i,e=0;for(let[s,a]of this.lately)t+=s,e+=a;return w(e/t,8,this.rate)},careful(){return .85*(c()-this.last>et?this.rate/2:this.sure?this.pace():this.least)},look(){if(!this.running.size){clearInterval(this.pulse),this.pulse=0;return}for(let i of[...this.running])c()-i.last>nt[Math.min(nt.length-1,i.store.tries[i.n]||0)]&&(i.quiet=!0,i.stop.abort())},drop(i){i.dropped=!0,i.store.jobs.delete(i.n),this.running.delete(i),i.stop.abort()},async get(i,t){let e={store:i,n:t,stop:new AbortController,parts:[],had:0,of:i.index.pieces.bytes[t],last:c(),born:c()};this.running.add(e),i.jobs.set(t,e);try{let s=await this.fetch(i.address(t),{signal:e.stop.signal,priority:this.running.size===1?"high":"auto",cache:i.tries[t]?"reload":"default",...i.how});if(!s.ok)throw Object.assign(new Error(`answered ${s.status}`),{status:s.status});if(e.last=c(),this.reply=w(Math.min(this.reply*.6+(e.last-e.born)*.4,this.reply*1.6),4,1500),s.body&&s.body.getReader)for(let a=s.body.getReader();;){let{done:n,value:r}=await a.read();if(n||e.dropped)break;e.parts.push(r),e.had+=r.length,e.last=c(),this.heard(r.length,e),i.tell("part",t),this.running.size<yt&&this.sync()}else{let a=new Uint8Array(await s.arrayBuffer());e.parts.push(a),e.had=a.length}if(e.dropped)return;if(e.had!==e.of)throw Object.assign(new Error(`came with ${e.had} of ${e.of} bytes`),{size:!0});i.here[t]=Lt(e.parts,e.had),i.tries[t]=0,i.quiet=0,i.took.push({bytes:e.had,ms:c()-e.born}),i.took.length>40&&i.took.shift()}catch(s){if(e.dropped)return;let a=i.tries[t]=(i.tries[t]||0)+1;i.quiet=(i.quiet||0)+1,i.again[t]=c()+V[Math.min(V.length,a)-1],i.tell("missed",t,{tries:a,status:s.status,size:s.size,why:e.quiet?"no answer":String(s.message||s)})}i.jobs.get(t)===e&&i.jobs.delete(t),this.running.delete(e),i.here[t]&&(i.tell("piece",t),this.tidy()),this.sync()},tidy(){let i=0,t=s=>s.here.reduce((a,n)=>a+(n?n.length:0),0),e=[...this.stores.values()].filter(s=>s.index).sort((s,a)=>s.used-a.used);for(let s of e)i+=t(s);for(let s of e){if(i<=vt)return;if(s!==this.front){i-=t(s),s.here=[],s.tell("gone");continue}for(let a of[...s.order(!0)].reverse()){if(i<=vt)break;s.here[a]&&Math.abs(a-s.focus)>20&&(i-=s.here[a].length,s.here[a]=void 0)}}},hurry(){for(let i of this.stores.values())i.again=[],i.quiet=0;for(let i of[...this.running])c()-i.last>1200&&this.drop(i);this.sync()}},Lt=(i,t)=>{if(i.length===1)return i[0];let e=new Uint8Array(t),s=0;for(let a of i)e.set(a,s),s+=a.length;return e},F=class i{static of(t){let e=typeof t.index=="object",s=e?(t.base||"")+t.index.key:new URL(t.index,document.baseURI).href,a=p.stores.get(s);return a||p.stores.set(s,a=new i(t,e?new URL(t.base||".",document.baseURI).href:s)),a.used=c(),a}constructor(t,e){Object.assign(this,{base:e,index:null,here:[],jobs:new Map,tries:[],again:[],first:[],focus:0,eyes:new Set,took:[],used:0,quiet:0,how:t.credentials?{credentials:t.credentials}:{}}),typeof t.index=="object"&&this.take(t.index)}take(t){if(t.flick!==1)throw new Error("made for another player");this.index=t,this.open=Uint8Array.from(atob(t.open),e=>e.charCodeAt(0)),this.at=t.pieces.at,this.all=t.pieces.bytes.reduce((e,s)=>e+s,0),this.long=t.seconds>Mt}ready(){return this.asked||=(async()=>{for(let t=0;!this.index;t++){let e=new AbortController,s=setTimeout(()=>e.abort(),nt[Math.min(t,3)]);try{let a=await p.fetch(this.base,{signal:e.signal,...this.how});if(a.status===404||a.status===410||a.status===403)throw this.asked=null,Object.assign(new Error(`the index answered ${a.status}`),{final:!0});if(!a.ok)throw new Error(`the index answered ${a.status}`);this.take(await a.json()),this.quiet=0}catch(a){if(a.final)throw a;this.quiet++,this.tell("missed",-1,{tries:t+1,why:String(a.message||a)}),await Promise.race([st(V[Math.min(t,V.length-1)]),new Promise(n=>{this.wake=n})])}finally{clearTimeout(s)}}return this})()}beside(t){let e=new URL(t,this.base);return e.search||(e.search=new URL(this.base).search),e.href}address(t){return this.beside(this.index.pieces.name.replace("{n}",t))}tell(t,e,s){for(let a of[...this.eyes])a(t,e,s)}piece(t){let e=this.at.length-1;for(;e>0&&this.at[e]>t+5e-4;)e--;return e}ends(t){return t+1<this.at.length?this.at[t+1]:this.index.seconds}*order(t){let e=this.focus,s=this.at.length-1,a=n=>!this.long||t||this.at[n]<this.at[e]+At&&this.at[n]>this.at[e]-Et;for(let n=e;n<=s&&a(n);n++)(t||!this.here[n])&&(yield n);for(let n=e-1;n>=0&&a(n);n--)(t||!this.here[n])&&(yield n)}since(t,e){if(this.here[t])return this.here[t].length>e?this.here[t].subarray(e):null;let s=this.jobs.get(t);if(!s||s.had<=e)return null;let a=[],n=0,r=0;for(let o of s.parts){if(n+o.length>e){let h=o.subarray(Math.max(0,e-n));a.push(h),r+=h.length}n+=o.length}return Lt(a,r)}lacks(t,e,s=0){let a=this.piece(t),n=p.careful(),r=n*p.silence(),o=0,h=0,f=0,l=0,u=!0,g=0;for(let b=a;b<this.at.length&&this.at[b]<t+4;b++){let M=this.index.pieces.bytes[b],L=this.had(b)*M,W=N=>M*w((N-this.at[b])/(this.ends(b)-this.at[b]),0,1);g+=Math.max(b===a&&!L?1:0,W(t+s)-L),o+=M-L,f+=Math.max(0,W(t+e)-L),o&&(h=Math.max(h,o+r-(this.ends(b)-t)*1e3*n)),u&&(l+=L),u&&=L===M}return{lack:Math.max(g,Math.min(h,f)),have:l}}had(t){return this.here[t]?1:this.jobs.has(t)?this.jobs.get(t).had/this.jobs.get(t).of:0}bytes(){let t=0;return this.at.forEach((e,s)=>{t+=this.here[s]?this.here[s].length:this.jobs.has(s)?this.jobs.get(s).had:0}),t}whole(){return this.at.every((t,e)=>this.here[e])}},St=(i,t)=>{for(let e=0;e<i.length;e++)if(i.start(e)<=t+.06&&i.end(e)>=t)return i.end(e);return t},rt=(i,t,e)=>{for(let s=0;s<i.length;s++)if(i.start(s)<=t+.06&&i.end(s)>=e-.06)return!0;return!1},ot=class{constructor(t,e,s){_(this,"kind","pieces");_(this,"fed",new Set);_(this,"half",null);_(this,"t",0);_(this,"dead",!1);_(this,"buffer",null);_(this,"begun",!1);_(this,"held",!1);_(this,"runs",()=>null);this.video=t,this.store=e,this.tell=s,this.source=new it,self.ManagedMediaSource&&(t.disableRemotePlayback=!0);let a=URL.createObjectURL(this.source),n=new Promise(r=>this.source.addEventListener("sourceopen",r,{once:!0}));t.src=a,Promise.all([n,e.ready()]).then(()=>{if(URL.revokeObjectURL(a),this.dead)return;let r=this.buffer=this.source.addSourceBuffer(e.index.type);r.addEventListener("updateend",()=>this.pump()),r.addEventListener("error",()=>this.fail("a piece was refused")),r.addEventListener("bufferedchange",o=>{o.removedRanges&&o.removedRanges.length&&this.check()}),this.pump()}).catch(r=>this.fail(String(r.message||r),r.final))}fail(t,e){this.dead||(this.dead=!0,this.tell("failed",{why:t,final:e}))}has(t,e=0){let s=this.video;return rt(s.buffered,t,Math.min(t+e,(this.store.index?this.store.index.seconds:1/0)-.1))}want(t,e){this.t=t,this.store.index&&(this.store.focus=this.store.piece(t),p.sync(e),this.pump())}check(){if(!this.buffer||this.dead)return;let t=this.store,e=this.buffer.buffered;for(let s of[...this.fed])rt(e,t.at[s]+.1,t.ends(s)-.15)||this.fed.delete(s);this.pump()}add(t){try{return this.buffer.appendBuffer(t),!0}catch(e){if(e.name!=="QuotaExceededError")return this.fail(`${e.name}: ${e.message}`),!1;let s=this.store,a=[...this.fed].filter(n=>s.at[n]<this.t-8||s.at[n]>this.t+25).sort((n,r)=>Math.abs(s.at[r]-this.t)-Math.abs(s.at[n]-this.t))[0];return a===void 0?this.full=c():(this.fed.delete(a),this.buffer.remove(s.at[a],s.ends(a))),!1}}holds(){let[t,e]=this.runs()||[],s=this.video,a=t==null?1:St(s.buffered,t)-t;return a>.15?!1:this.store.lacks(t,e,this.least(t,a)).lack>0}least(t,e=0){let s=this.video;return e<.03&&(t>.2||s.seeking||s.currentTime>.2)?.3:0}pump(){let{buffer:t,source:e,store:s}=this;if(this.dead||!t||t.updating)return;if(e.readyState==="closed")return this.fail("the phone closed it");if(!this.begun){this.begun=!0,this.add(s.open);return}if(this.full&&c()-this.full<1e3||(this.held=this.holds()))return;let a=s.piece(this.t),n=s.at.length-1,r=l=>!s.long||s.at[l]<this.t+At&&s.at[l]>this.t-Et,o=a;for(;o<=n&&this.fed.has(o);)o++;if(this.half){let l=this.half,u=s.since(l.n,l.at),g=o!==l.n&&o<=n&&(s.here[o]||s.had(o)>0),b=!u&&c()-l.last>700;if(g&&Math.abs(l.n-a)>1||b){try{t.abort()}catch{}this.half=null}else{if(!u)return;this.add(u)&&(l.at+=u.length,l.last=c(),l.at>=s.index.pieces.bytes[l.n]&&(this.fed.add(l.n),this.half=null));return}}if(o<=n&&r(o)){if(s.here[o]){this.add(s.here[o])&&this.fed.add(o);return}let l=s.since(o,0);if(l&&l.length>6e3&&s.at[o]-this.t<1.5){this.add(l)&&(l.length<s.index.pieces.bytes[o]?this.half={n:o,at:l.length,last:c()}:this.fed.add(o));return}}let h=e.readyState==="ended",f=s.at.map((l,u)=>u).filter(l=>s.here[l]&&!this.fed.has(l)&&r(l));if(f.length&&(!h||s.whole()||s.long)){let l=f.sort((u,g)=>Math.abs(u-a)-Math.abs(g-a))[0];this.add(s.here[l])&&this.fed.add(l);return}if(o>n&&!h)try{e.endOfStream()}catch{}}end(){if(this.dead==="over")return;this.dead="over";let t=this.video;t.removeAttribute("src");try{t.load()}catch{}}},ht=class{constructor(t,e){_(this,"kind","plain");_(this,"dead",!1);this.video=t,t.disableRemotePlayback=!1,t.src=e}has(t,e=0){return rt(this.video.buffered,t,Math.min(t+e,(this.video.duration||1/0)-.1))}want(){}pump(){}check(){}end(){if(!this.dead){this.dead=!0,this.video.removeAttribute("src");try{this.video.load()}catch{}}}},d={video:null,owner:null,take(i){if(!this.video){let t=this.video=document.createElement("video");t.playsInline=!0,t.setAttribute("playsinline",""),t.setAttribute("webkit-playsinline",""),t.preload="auto",t.controls=!1,t.tabIndex=-1,t.setAttribute("aria-hidden","true"),t.disablePictureInPicture=!0;for(let e of["play","playing","pause","ended","seeked","waiting","stalled","loadedmetadata","loadeddata","progress","error","volumechange","timeupdate"])t.addEventListener(e,()=>this.owner&&this.owner._heard(e))}if(this.owner!==i){let t=this.owner;this.owner=null,t&&t._lose(),this.owner=i,i._frame.insertBefore(this.video,i._stillEl)}return this.video}},Jt=(i,t)=>{let e=document.createElement("canvas"),s=Math.min(1,t/i.videoWidth);return e.width=Math.round(i.videoWidth*s),e.height=Math.round(i.videoHeight*s),e.getContext("2d").drawImage(i,0,0,e.width,e.height),e},A=class A{constructor(t,e){_(this,"w",0);_(this,"h",0);_(this,"seconds",0);_(this,"first",null);_(this,"sheet",null);_(this,"strip",null);_(this,"eyes",new Set);_(this,"asked",0);this.url=t,this.at=e}static of(t,e){return A.all.has(t)||A.all.set(t,new A(t,e)),A.all.get(t)}tell(){for(let t of[...this.eyes])t()}look(t){t<=this.asked||(this.asked=t,A.queue=A.queue.then(()=>this.go(t)).catch(()=>{}))}async go(t){if(!this.eyes.size)return void(this.asked=0);let e=document.createElement("video"),s=c()+4e4,a=(o,h)=>new Promise((f,l)=>{e.addEventListener(o,f,{once:!0}),e.addEventListener("error",l,{once:!0}),setTimeout(l,h)}),n=400,r=async o=>{for(;document.hidden||d.owner&&d.owner._wish&&d.owner._here()<1;)await st(200);let h=a("seeked",8e3),f=new Promise(u=>{let g=(b,M)=>{n=2500,Math.abs(M.mediaTime-o)<.3?u():e.requestVideoFrameCallback(g)};e.requestVideoFrameCallback?e.requestVideoFrameCallback(g):u()});e.currentTime=o,await h;let l=c();for(;c()-l<n&&!await Promise.race([f.then(()=>!0),st(100)]););};e.muted=!0,e.playsInline=!0,e.preload="auto";try{let o=a("loadedmetadata",2e4);if(e.src=this.url,await o,this.meet(e),await r(Math.max(.001,Math.min(this.at,e.duration-.1))),this.first=Jt(e,720),this.tell(),t<2||!this.strip||this.seconds>Mt||this.w*this.h>4e6)return;for(let h=0;h<this.strip.n&&c()<s;h++)this.strip.have[h]||(await r((h+.5)/this.strip.n*this.seconds),this.take(e,h))}finally{e.removeAttribute("src"),e.load()}}meet(t){if(this.strip||!t.videoWidth||!t.duration||!isFinite(t.duration))return;this.w=t.videoWidth,this.h=t.videoHeight,this.seconds=t.duration;let e=w(Math.round(this.seconds),10,16),s=Math.round(Math.min(180,this.h,Math.sqrt(26e3*this.h/this.w))),a=Math.max(2,Math.round(s*this.w/this.h));this.strip={src:this.url,n:e,across:e,w:a,h:s,have:[]},this.sheet=document.createElement("canvas"),this.sheet.width=e*a,this.sheet.height=s,this.tell()}take(t,e){let{w:s,h:a,have:n}=this.strip;this.sheet.getContext("2d").drawImage(t,e*s,0,s,a),n[e]=!0,this.tell()}pass(t){if(this.meet(t),!this.strip||t.seeking||t.readyState<2)return;let e=Math.min(this.strip.n-1,Math.floor(t.currentTime/this.seconds*this.strip.n));this.strip.have[e]||this.take(t,e)}};_(A,"all",new Map),_(A,"queue",Promise.resolve());var lt=A,Qt={play:'<path d="M7.5 4.6v14.8c0 .9 1 1.5 1.8 1l11.6-7.4c.7-.5.7-1.5 0-2L9.3 3.6c-.8-.5-1.8.1-1.8 1z"/>',pause:'<path d="M7.9 4h1.7c.9 0 1.6.7 1.6 1.6v12.8c0 .9-.7 1.6-1.6 1.6H7.9c-.9 0-1.6-.7-1.6-1.6V5.6C6.3 4.7 7 4 7.9 4zm6.5 0h1.7c.9 0 1.6.7 1.6 1.6v12.8c0 .9-.7 1.6-1.6 1.6h-1.7c-.9 0-1.6-.7-1.6-1.6V5.6c0-.9.7-1.6 1.6-1.6z"/>',again:'<path d="M12 5.2V2.4c0-.6-.7-.9-1.1-.5L6.7 5.9c-.3.3-.3.7 0 1l4.2 4c.4.4 1.1.1 1.1-.5V7.5a5.7 5.7 0 1 1-5.6 6.7c-.1-.6-.6-1-1.2-1-.7 0-1.3.6-1.1 1.3A8 8 0 1 0 12 5.2z"/>',sound:'<path d="M11.3 4.7 7 8.3H4.2C3.5 8.3 3 8.8 3 9.5v5c0 .7.5 1.2 1.2 1.2H7l4.3 3.6c.7.5 1.7.1 1.7-.8v-13c0-.9-1-1.4-1.7-.8zM16 8.5a1 1 0 0 1 1.4 0 5 5 0 0 1 0 7 1 1 0 0 1-1.4-1.4 3 3 0 0 0 0-4.2 1 1 0 0 1 0-1.4zm2.7-2.7a1 1 0 0 1 1.4 0 8.8 8.8 0 0 1 0 12.4 1 1 0 0 1-1.4-1.4 6.8 6.8 0 0 0 0-9.6 1 1 0 0 1 0-1.4z"/>'},T=i=>`<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${Qt[i]}</svg>`,xt=`
  :host {
    --_ground: var(--flick-ground, #fff);
    --_ink: var(--flick-ink, #1d1d20);
    --_soft: var(--flick-soft, #66666c);
    --_line: var(--flick-line, #dcdce0);
    --_accent: var(--flick-accent, #e5476d);
    --_on: var(--flick-on-accent, #fff);
    --_empty: var(--flick-empty, #ececef);
    --_h: var(--flick-strip-height, 58px);
    --_wide: var(--flick-strip-width, 680px);
    --_gutter: var(--flick-gutter, 0px);
    --_gap: var(--flick-gap, 10px);
    --_round: var(--flick-radius, 0px);
    display: block;
    position: relative;
    color: var(--_ink);
    font: 500 15px/1.2 var(--flick-font, system-ui, -apple-system, sans-serif);
    -webkit-tap-highlight-color: transparent;
    -webkit-text-size-adjust: 100%;
    -webkit-touch-callout: none;
    -webkit-user-select: none;
    user-select: none;
  }
  /* a page that says it is dark (color-scheme) gets a dark one, unless it says otherwise */
  @supports (color: light-dark(#fff, #000)) {
    :host {
      --_ground: var(--flick-ground, light-dark(#fff, #212025));
      --_ink: var(--flick-ink, light-dark(#1d1d20, #f4f3f6));
      --_soft: var(--flick-soft, light-dark(#66666c, #a9a8b0));
      --_line: var(--flick-line, light-dark(#dcdce0, #403f47));
      --_empty: var(--flick-empty, light-dark(#ececef, #2b2a30));
    }
  }
  :host([hidden]) {
    display: none;
  }
  :host([fill]) {
    display: flex;
    flex-direction: column;
    width: 100%;
    height: 100%;
  }
  * {
    box-sizing: border-box;
  }
  button {
    font: inherit;
    color: inherit;
    background: none;
    border: 0;
    margin: 0;
    padding: 0;
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
  }
  svg {
    display: block;
    width: 24px;
    height: 24px;
  }
  [hidden] {
    display: none !important;
  }
  :focus {
    outline: 0;
  }
  :focus-visible {
    outline: 3px solid var(--_accent);
    outline-offset: 2px;
  }
  .sr {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: 0;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  /* the picture: exactly its own shape, in whatever box it is given, from before it starts */
  .stage {
    position: relative;
    display: grid;
    place-items: center;
    min-height: 0;
  }
  :host([fill]) .stage {
    flex: 1 1 0;
    container-type: size;
  }
  .frame {
    /* no higher than leaves the strip on the screen as well */
    --_most: var(--flick-max-height, calc(100vh - var(--_h) - var(--_gap) - var(--_row, 0px) - 24px));
    position: relative;
    overflow: hidden;
    width: 100%;
    aspect-ratio: var(--_r, 0.5625);
    max-height: var(--_most);
    border-radius: var(--_round);
    background-color: var(--_empty);
    cursor: pointer;
    touch-action: manipulation;
  }
  :host(:not([fill])) .frame {
    width: min(100%, var(--_most) * var(--_r, 0.5625));
  }
  :host([fill]) .frame {
    width: min(100cqw, 100cqh * var(--_r, 0.5625));
    max-height: none;
  }
  @supports (height: 1svh) {
    .frame {
      --_most: var(--flick-max-height, calc(100svh - var(--_h) - var(--_gap) - var(--_row, 0px) - 24px));
    }
  }
  @supports not (width: 1cqw) {
    :host([fill]) .frame {
      width: 100%;
      height: 100%;
      aspect-ratio: auto;
      background-color: transparent;
    }
    :host([fill]) .frame > * {
      object-fit: contain !important;
    }
  }
  .frame > img,
  .frame > video,
  .frame > canvas {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    pointer-events: none;
    -webkit-user-drag: none;
  }
  .frame > canvas {
    opacity: 0;
    transition: opacity 0.16s;
    filter: blur(4px);
    transform: scale(1.03);
  }
  .frame > canvas.sharp {
    filter: none;
    transform: none;
  }
  .frame > canvas.on {
    opacity: 1;
    transition: none;
  }

  /* something is on its way: light goes over the picture. Never a grey layer */
  .light {
    position: absolute;
    inset: 0;
    overflow: hidden;
    pointer-events: none;
    opacity: 0;
    transition: opacity 0.2s;
  }
  .light::before {
    content: "";
    position: absolute;
    inset: 0 -60%;
    background-image: linear-gradient(
      105deg,
      rgb(255 255 255 / 0) 38%,
      rgb(255 255 255 / 0.42) 50%,
      rgb(255 255 255 / 0) 62%
    );
    transform: translateX(-60%);
  }
  [data-busy] .light {
    opacity: 1;
  }
  [data-busy] .light::before {
    animation: flick-light 1.25s linear infinite;
  }
  @keyframes flick-light {
    to {
      transform: translateX(60%);
    }
  }

  /* the button in the middle, before the first time and at the end; words over the picture stand on a ground of their
     own */
  .big {
    position: absolute;
    left: 50%;
    top: 50%;
    width: 82px;
    height: 82px;
    margin: -41px 0 0 -41px;
    border-radius: 50%;
    background-color: var(--_ground);
    color: var(--_ink);
    display: grid;
    place-items: center;
    box-shadow: 0 4px 18px rgb(0 0 0 / 0.24);
    transition:
      transform 0.18s cubic-bezier(0.3, 1.4, 0.5, 1),
      opacity 0.14s;
  }
  .big svg {
    width: 40px;
    height: 40px;
  }
  .big.off {
    opacity: 0;
    transform: scale(0.7);
    pointer-events: none;
  }
  .big:active {
    transform: scale(0.93);
  }
  .pulse {
    position: absolute;
    left: 50%;
    top: 50%;
    width: 74px;
    height: 74px;
    margin: -37px 0 0 -37px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    background-color: var(--_ground);
    color: var(--_ink);
    pointer-events: none;
    opacity: 0;
  }
  .pulse svg {
    width: 34px;
    height: 34px;
  }
  .pulse.on {
    animation: flick-pulse 0.5s cubic-bezier(0.2, 0.7, 0.3, 1);
  }
  @keyframes flick-pulse {
    0% {
      opacity: 0.95;
      transform: scale(0.82);
    }
    45% {
      opacity: 0.95;
      transform: none;
    }
    100% {
      opacity: 0;
      transform: scale(1.12);
    }
  }
  .says {
    position: absolute;
    left: 50%;
    bottom: 14px;
    transform: translate(-50%, 8px);
    display: flex;
    align-items: center;
    gap: 10px;
    width: max-content;
    max-width: calc(100% - 20px);
    min-height: 36px;
    margin: 0;
    padding: 7px 16px;
    border-radius: 18px;
    background-color: var(--_ground);
    color: var(--_ink);
    font-variant-numeric: tabular-nums;
    font-weight: 600;
    white-space: nowrap;
    box-shadow: 0 2px 12px rgb(0 0 0 / 0.2);
    opacity: 0;
    pointer-events: none;
    transition:
      opacity 0.16s,
      transform 0.2s;
  }
  .says.on {
    opacity: 1;
    transform: translate(-50%, 0);
  }
  .says.can {
    pointer-events: auto;
    white-space: normal;
    flex-wrap: wrap;
    justify-content: center;
    padding: 8px 8px 8px 16px;
    border-radius: 26px;
  }
  .says.can span {
    flex: 1 1 9em;
    text-align: center;
    text-wrap: balance;
  } /* narrower than that, and the button goes under the words */
  .says button {
    flex: 0 0 auto;
    min-height: 36px;
    padding: 0 14px;
    border-radius: 18px;
    background-color: var(--_accent);
    color: var(--_on);
    font-weight: 650;
  }
  .ear {
    position: absolute;
    left: 10px;
    top: 10px;
    display: flex;
    align-items: center;
    gap: 6px;
    min-height: 40px;
    padding: 0 15px 0 11px;
    border-radius: 20px;
    background-color: var(--_ground);
    color: var(--_ink);
    font-weight: 600;
    box-shadow: 0 2px 12px rgb(0 0 0 / 0.2);
  }

  /* the strip: the whole video at a glance, and the one place to drag */
  .bar {
    display: flex;
    align-items: stretch;
    gap: 8px;
    width: calc(100% - 2 * var(--_gutter));
    max-width: var(--_wide);
    height: var(--_h);
    margin: var(--_gap) auto 0;
    flex: 0 0 auto;
  }
  .toggle {
    flex: 0 0 46px;
    display: grid;
    place-items: center;
    border-radius: 10px;
    background-color: var(--_ground);
    box-shadow: inset 0 0 0 1px var(--_line);
    color: var(--_ink);
  }
  .toggle:active {
    transform: scale(0.95);
  }
  .toggle svg {
    width: 26px;
    height: 26px;
  }
  .strip {
    position: relative;
    flex: 1 1 0;
    min-width: 0;
    touch-action: none;
    cursor: pointer;
    border-radius: 10px;
  }
  .film {
    position: absolute;
    inset: 0;
    overflow: hidden;
    border-radius: 10px;
    background-color: var(--_empty);
  }
  .film canvas {
    position: absolute;
    left: 0;
    top: 0;
    width: 100%;
    height: 100%;
  }
  .veil {
    position: absolute;
    top: 0;
    bottom: 0;
    overflow: hidden;
    transition:
      left 0.22s linear,
      width 0.22s linear,
      opacity 0.25s;
  }
  .veil::before {
    content: "";
    position: absolute;
    inset: 0;
    background-color: var(--_ground);
    opacity: 0.68;
  }
  .veil::after {
    content: "";
    position: absolute;
    top: 0;
    bottom: 0;
    left: 0;
    width: 220px;
    background-image: linear-gradient(100deg, rgb(255 255 255 / 0), rgb(255 255 255 / 0.85) 50%, rgb(255 255 255 / 0));
    animation: flick-come 1.5s linear infinite;
  }
  .veil.calm::after {
    animation: none;
    opacity: 0;
  }
  @keyframes flick-come {
    from {
      transform: translateX(-230px);
    }
    to {
      transform: translateX(var(--_w, 400px));
    }
  }
  .mark {
    position: absolute;
    bottom: -7px;
    width: 8px;
    height: 8px;
    margin-left: -4px;
    border-radius: 50%;
    color: var(--_accent);
    background-color: currentColor;
    box-shadow: 0 0 0 1.5px var(--_ground);
    pointer-events: none;
    transition: transform 0.2s;
  }
  .mark.on {
    transform: scale(1.35);
  }
  /* this and the marks are coloured the way words are: what darkens a page on somebody's phone (Noir, Dark Reader)
     makes white grounds black, but leaves light words light */
  .head {
    position: absolute;
    left: 0;
    top: -5px;
    bottom: -5px;
    width: 6px;
    margin-left: -3px;
    border-radius: 3px;
    color: #fff;
    background-color: currentColor;
    box-shadow:
      0 0 0 1px rgb(0 0 0 / 0.28),
      0 1px 5px rgb(0 0 0 / 0.4);
    pointer-events: none;
    will-change: transform;
  }
  .dragging .head {
    width: 8px;
    margin-left: -4px;
  }
  .time {
    position: absolute;
    left: 0;
    bottom: calc(100% + 13px);
    display: block;
    padding: 6px 11px;
    border-radius: 15px;
    background-color: var(--_ground);
    color: var(--_ink);
    font-weight: 650;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
    box-shadow: 0 2px 12px rgb(0 0 0 / 0.24);
    pointer-events: none;
    opacity: 0;
    transition: opacity 0.12s;
    will-change: transform;
  }
  .dragging .time {
    opacity: 1;
  }

  /* the moments: a tap goes there */
  /* no wider than the player, however many there are, and whatever it stands in (width 0 is what a flex or grid item
     is measured by) */
  .moments {
    flex: 0 0 auto;
    width: 0;
    min-width: min(100%, var(--_wide) + 2 * var(--_gutter));
    display: flex;
    gap: 8px;
    margin: calc(var(--_gap) + 2px) auto 0;
    padding: 2px var(--_gutter);
    overflow-x: auto;
    overflow-y: hidden;
    scrollbar-width: none;
    overscroll-behavior-x: contain;
  }
  .moments::-webkit-scrollbar {
    display: none;
  }
  @media (hover: hover) and (pointer: fine) {
    .moments {
      flex-wrap: wrap;
      justify-content: center;
    }
  } /* a mouse has no way to push a row sideways */
  .moment {
    position: relative;
    flex: 0 0 auto;
    display: inline-flex;
    align-items: center;
    gap: 7px;
    min-height: 40px;
    padding: 0 15px;
    border-radius: 20px;
    overflow: hidden;
    background-color: var(--_ground);
    color: var(--_ink);
    box-shadow: inset 0 0 0 1px var(--_line);
    white-space: nowrap;
    transition:
      background-color 0.15s,
      color 0.15s;
  }
  .moment > * {
    position: relative;
  }
  .moment b {
    font: var(--flick-moment-font, inherit);
    font-weight: 600;
  }
  .moment i {
    font-style: normal;
    font-variant-numeric: tabular-nums;
    font-size: 13px;
    color: var(--_soft);
  }
  .moment.on {
    background-color: var(--_accent);
    color: var(--_on);
    box-shadow: none;
  }
  .moment.on i {
    color: inherit;
  }
  .moment.busy::before {
    content: "";
    position: absolute;
    inset: 0 -60%;
    background-image: linear-gradient(
      105deg,
      rgb(255 255 255 / 0) 36%,
      rgb(255 255 255 / 0.75) 50%,
      rgb(255 255 255 / 0) 64%
    );
    animation: flick-light 1s linear infinite;
  }
  .moment:active {
    transform: scale(0.97);
  }

  @media (prefers-reduced-motion: reduce) {
    *,
    *::before,
    *::after {
      animation: none !important;
      transition: none !important;
    }
    .light::before {
      display: none;
    }
    .veil::after,
    .moment.busy::before {
      display: none;
    }
    .moment.busy {
      box-shadow: inset 0 0 0 3px var(--_accent);
    }
  }
`,D=null,Zt=i=>{try{D||(D=new CSSStyleSheet,D.replaceSync(xt)),i.adoptedStyleSheets=[D]}catch{let t=document.createElement("style");t.textContent=xt,i.append(t)}},te=`
  <div class="stage" part="stage">
    <div class="frame" part="frame">
      <img alt="" part="first" draggable="false" hidden>
      <canvas></canvas>
      <div class="light"></div>
      <button class="big" part="big" type="button">${T("play")}</button>
      <div class="pulse"></div>
      <button class="ear" part="sound" type="button" hidden>${T("sound")}<span></span></button>
      <p class="says" part="says"><span></span><button type="button" hidden></button></p>
    </div>
  </div>
  <div class="bar" part="bar">
    <button class="toggle" part="toggle" type="button">${T("play")}</button>
    <div class="strip" part="strip" role="slider" tabindex="0" aria-valuemin="0">
      <div class="film" part="film"><canvas></canvas></div>
      <div class="marks"></div>
      <i class="head" part="head"></i>
      <span class="time" part="time" aria-hidden="true"></span>
    </div>
  </div>
  <div class="moments" part="moments" role="group" hidden></div>
  <p class="sr" role="status"></p>`.replace(/>\s+</g,"><"),Tt=1,dt=(i,t)=>i.includes(t)?t:i.find(e=>t&&typeof t=="object"?e.at===t.at&&e.label===t.label:e.label===t)||null,kt=({start:i},t,e=Tt)=>{let s=typeof i=="string"&&/^[\d:.]+$/.test(i)?q(i):i,a=s==null||isFinite(s)?null:dt(t,s);return{t:a?Math.max(0,a.at-e):Math.max(0,+s||0),moment:a}},ee=330,H=z&&"IntersectionObserver"in self?new IntersectionObserver(i=>{for(let t of i)t.target._seenBy(t.isIntersecting,t.intersectionRatio);ct()},{rootMargin:"150px",threshold:[0,.5,.75,1]}):null,Ct=()=>matchMedia("(prefers-reduced-motion: reduce)").matches,C=new Map,ct=()=>{let i=d.owner;if(!C.size||Ct()||i&&i._wish&&!i._byItself||i&&i._wish&&C.get(i)>=.5)return;i&&i._wish&&(i.pause(),i._byItself=!0);let[t,e]=[...C].reduce((s,a)=>a[1]>s[1]?a:s);e<.5||!(t._rests()||t._byItself)||(t._byItself=t._mute=!0,t._play())},P=class P extends(z?HTMLElement:class{}){constructor(){super();let t=this.attachShadow({mode:"open"});t.innerHTML=te,Zt(t);let e=a=>t.querySelector(a);Object.assign(this,{_frame:e(".frame"),_firstEl:e(".frame > img"),_stillEl:e(".frame > canvas"),_big:e(".big"),_pulse:e(".pulse"),_ear:e(".ear"),_says:e(".says"),_bar:e(".bar"),_toggle:e(".toggle"),_strip:e(".strip"),_film:e(".film"),_filmCanvas:e(".film canvas"),_marks:e(".marks"),_head:e(".head"),_time:e(".time"),_moments:e(".moments"),_sr:e(".sr")}),this._given={},this._list=[],this._chips=[],this._dots=[],this._lit=null,this._litBusy=!1,this._w=0,this._mute=!1,this._until=[],this._state="rest",this._reset(),this._frame.addEventListener("click",a=>{a.composedPath().some(n=>n===this._says||n===this._ear)||(this._wish&&!this._over?this._tapPause():this.play())}),this._ear.addEventListener("click",()=>{d.loud=!0,this.muted=!1,d.owner===this&&this._wish&&this._run()}),this._says.lastElementChild.addEventListener("click",()=>this._retry()),this._toggle.addEventListener("click",()=>this.toggle()),this._moments.addEventListener("click",a=>{let n=a.target.closest(".moment");n&&this.go(this._list[this._chips.indexOf(n)])});let s=this._strip;s.addEventListener("pointerdown",a=>this._down(a)),s.addEventListener("pointermove",a=>this._move(a)),s.addEventListener("pointerup",a=>this._up(a)),s.addEventListener("pointercancel",a=>this._up(a,!0)),s.addEventListener("lostpointercapture",a=>this._up(a,!0)),s.addEventListener("keydown",a=>this._key(a));for(let a of["pointerdown","pointermove","pointerup","touchstart","touchmove","touchend","touchcancel","mousedown","wheel"])s.addEventListener(a,n=>n.stopPropagation(),{passive:!0});for(let a of["touchend","click"])s.addEventListener(a,()=>this._allowed());s.addEventListener("contextmenu",a=>a.preventDefault()),this._eye=(a,n,r)=>this._came(a,n,r),this._look_again=()=>this._scouted()}_reset(){Object.assign(this,{_wish:!1,_over:!1,_t:this._starts().t,_aim:null,_drag:null,_feed:null,_bad:null,_loose:!1,_byItself:!1,_went:null,_told:null,_faults:0,_nudged:0,_turns:0})}_rests(){return!(this._feed||this._loose||this._over||this._bad||this._drag)}_starts(){let{t,moment:e}=kt(this._given,this._list,this._runUp());return{t:Math.min(t,Math.max(0,(this.seconds||1/0)-.3)),moment:e}}_runUp(){return this.hasAttribute("run-up")?+this.getAttribute("run-up"):Tt}get video(){return this._video||{}}set video(t){t=t||{};let e=JSON.stringify(t);if(e!==this._same){if(this._same=e,this._video=t,(this._feed||this._wish)&&this.stop(),this._store&&this._store.eyes.delete(this._eye),this._scout&&this._scout.eyes.delete(this._look_again),this._given=t=bt(t),this._store=this._scout=this._sheet=this._sheetAsked=null,this._drawn="",this._firstOnly=this._known=!1,this._list=[],this._reset(),this._still(null),t.index)try{this._store=F.of(t),this._store.eyes.add(this._eye)}catch(s){this._note("fault",{what:"index",why:String(s.message||s)}),this._store=null}else t.plain&&(this._scout=lt.of(t.plain,this._starts().t),this._scout.eyes.add(this._look_again));this._setMoments(t.moments),this._know(),this._paint(),this._near&&this._ready()}}attributeChangedCallback(t){if(t==="muted")return void(this.muted=this.hasAttribute("muted"));this._later||=Promise.resolve().then(()=>{this._later=null;let e={};for(let s of P.observedAttributes)s!=="muted"&&this.hasAttribute(s)&&(e[s]=/^(width|height|seconds)$/.test(s)?+this.getAttribute(s):this.getAttribute(s));e.moments==null&&this._ownMoments&&(e.moments=this._ownMoments),this.video=e})}get moments(){return this._list}set moments(t){this._ownMoments=t,JSON.stringify(at(t))!==JSON.stringify(this._given.moments||[])&&(this._given={...this._given,moments:at(t)},this._setMoments(this._given.moments),this._paint())}get src(){return this.getAttribute("src")??""}set src(t){t==null?this.removeAttribute("src"):this.setAttribute("src",t)}get poster(){return this.getAttribute("poster")??""}set poster(t){t==null?this.removeAttribute("poster"):this.setAttribute("poster",t)}get currentTime(){return d.owner===this&&this._feed&&!this._aim&&!this._drag?d.video.currentTime:this._t}set currentTime(t){if(t=Math.max(0,+t||0),this._wish||d.owner===this&&this._feed)return void this.jump(t,{stay:!0});this._rests()&&(this._given={...this._given,start:t}),this._over=!1,this._t=Math.min(t,this.seconds||1/0),this._still(this._t>.2?this._t:null),this._place(),this._paint()}get duration(){return this.seconds||NaN}get paused(){return!this._wish}get ended(){return this._over}get muted(){return d.owner===this&&this._feed?d.video.muted:this._mute}set muted(t){this._mute=!!t,d.owner===this&&this._feed&&(d.video.muted=this._mute),this._paint()}get words(){return this._words||(this._words={...B})}set words(t){this._words={...B,...t},this._icon=this._saidAt=null,this._setMoments(this._given.moments),this._know(),this._paint()}_word(t,...e){let s=(this._words||B)[t];return typeof s=="function"?s(...e):s}get seconds(){let t=this._store&&this._store.index;return(t?t.seconds:this._given.seconds||this._scout&&this._scout.seconds)||(d.owner===this&&isFinite(d.video.duration)?d.video.duration:0)||0}get at(){return this._t}get state(){return this._state}_know(){let t=this._given,e=this._store&&this._store.index,s=this._scout||{},a=e?e.w:t.width||s.w,n=e?e.h:t.height||s.h;a&&n&&this._frame.style.setProperty("--_r",(a/n).toFixed(5));let r=t.first||e&&e.first&&this._store.beside(e.first),o=this._firstEl;r&&o.dataset.of!==r?(o.dataset.of=r,o.src=r,o.hidden=!1):r||(o.hidden=!0,o.removeAttribute("src"),delete o.dataset.of);let h=t.strip&&typeof t.strip=="object"?t.strip:e&&e.strip?{...e.strip,src:typeof t.strip=="string"?t.strip:this._store.beside(e.strip.src)}:s.strip;this._stripIs=h||null,this._strip.setAttribute("aria-label",this._word("place")),this._strip.setAttribute("aria-valuemax",Math.round(this.seconds)),this._moments.setAttribute("aria-label",this._word("moments")),t.label&&(this.setAttribute("role","group"),this.setAttribute("aria-label",t.label)),this._rests()&&(this._t=this._starts().t),this._place(!0),this.seconds&&!this._known&&(this._known=!0,this._tell("loadedmetadata"),this._tell("durationchange"))}_setMoments(t){this._list=t.map(e=>({...e,at:q(e&&e.at),...e&&e.to!=null&&{to:q(e.to)}})).filter(e=>isFinite(e.at)).sort((e,s)=>e.at-s.at),this._list.forEach((e,s)=>{let a=this._list[s+1];e._to=e.to||Math.min(a?Math.max(a.at,e.at+1):1/0,e.at+4)}),this._moments.hidden=!this._list.length,this._frame.style.setProperty("--_row",this._list.length?"56px":"0px"),this._lit=null,this._chips=this._list.map(e=>{let s=document.createElement("button"),a=document.createElement("b"),n=document.createElement("i");return s.className="moment",s.type="button",s.setAttribute("part","moment"),a.textContent=e.label,n.textContent=$(Math.round(e.at)),s.append(a,n),s}),this._moments.replaceChildren(...this._chips),this._rests()&&(this._t=this._starts().t),this._dots=this._list.map(()=>{let e=document.createElement("i");return e.className="mark",e.setAttribute("part","mark"),e}),this._marks.replaceChildren(...this._dots),this._place(!0)}connectedCallback(){for(let t of["moments","words","video","src","poster","muted","loop","autoplay","fill"])if(Object.prototype.hasOwnProperty.call(this,t)){let e=this[t];delete this[t],this[t]=e}this._size||=new ResizeObserver(()=>this._resized()),this._size.observe(this._film),H?H.observe(this):(this._seenBy(!0,1),ct()),this._toggleLook(),this._paint()}disconnectedCallback(){queueMicrotask(()=>{this.isConnected||(H&&H.unobserve(this),C.delete(this),this._size.disconnect(),this._near=!1,d.owner===this&&this.stop())})}_resized(){this._w=this._film.clientWidth,this._h=this._film.clientHeight,this._film.style.setProperty("--_w",this._w+"px"),this._draw(),this._place(!0),this._rests()&&this._lit&&this._bring(this._lit,!1,!0)}_seenBy(t,e){this._near=t,this.autoplay?C.set(this,t?e:0):C.delete(this),t&&(this._ready(),e>=.5&&this._eager()>1&&this._store&&this._store.ready().then(()=>{this._near&&!this._feed&&this.ahead(1)},()=>{}))}_eager(){let t=this.getAttribute("preload");return t==="none"||navigator.connection&&navigator.connection.saveData?0:t==="metadata"?1:2}_ready(){this._store&&!this._store.index&&this._store.ready().then(t=>{t===this._store&&(this._know(),this._strips(),this._paint())},t=>{this._firstOnly=!0,this._note("fault",{what:"index",why:t.message}),console.warn(`Flick: ${this._given.index} can't be read (${t.message}).`)}),this._scout&&this._scout.look(this._eager()),this._strips()}_strips(){let t=this._stripIs;if(this._scout&&t===this._scout.strip&&(this._sheet=this._scout.sheet),!t||this._sheet||this._sheetAsked===t.src)return this._draw();this._sheetAsked=t.src;let e=new Image;e.decoding="async",e.onload=()=>{this._sheetAsked===t.src&&(this._sheet=e,this._draw(),this._stillAt!=null&&this._still(this._stillAt))},e.onerror=()=>{this._sheetAsked===t.src&&(this._sheetAsked=null,setTimeout(()=>this._near&&this._strips(),4e3))},e.src=t.src}_scouted(){this._know(),this._strips(),this._still(this._stillAt??null),this._paint()}ahead(t=2,e){this._store&&(this._strips(),this._store.ready().then(s=>{s===this._store&&p.soon(s,t,e??this._t)},()=>{}))}static ahead(t,e=2,s){let a=bt(t);if(!a.index)return;let n=F.of(a);n.ready().then(()=>{p.soon(n,e,s??kt(a,a.moments).t),n.index.strip&&(new Image().src=n.beside(n.index.strip.src))},()=>{})}play(t){return this._play(t),new Promise(e=>{this._until.push(e),this._paint()})}_play(t,e=null){let s=this._over,a=w(t??(s?0:this._t),0,Math.max(0,(this.seconds||1/0)-.3));t==null&&this._rests()&&(e=this._starts().moment),this._wish=!0,this._over=!1,this._bad=null,this._clock={what:this._feed?"jump":"start",since:c()},d.owner!==this||!this._feed?this._begin(a,e):(t!=null||s)&&this._aimAt(a,e),this._run(),this._paint()}pause(){this._wish=this._byItself=!1,d.owner===this&&d.video.pause(),this._paint()}toggle(){this._wish&&!this._over?this._tapPause():this.play()}jump(t,{stay:e=!1,moment:s=null}={}){if(s=dt(this._list,s),e&&!this._wish&&d.owner===this&&this._feed)return this._over=!1,this._clock={what:"jump",since:c()},this._aimAt(w(t,0,this.seconds-.05),s),this._paint();this._play(t,s)}go(t){let e=dt(this._list,t)||t;e&&isFinite(e.at)&&this.jump(Math.max(0,e.at-this._runUp()),{moment:e})}stop(){let t=this._feed;d.owner===this&&(d.owner=null,d.video.pause()),t&&t.end(),p.front===this._store&&(p.front=null,p.sync(!0)),clearInterval(this._beating),this._beating=0,cancelAnimationFrame(this._raf),this._raf=0,this._reset(),this._still(null),this._place(),this._paint()}facts(){let t=this._store,e=d.owner===this?d.video:null;return{state:this._state,at:e&&!this._aim&&!this._drag?e.currentTime:this._t,seconds:this.seconds,kind:this._feed?this._feed.kind:null,here:this._here(),wish:this._wish,aim:this._aim&&{...this._aim,moment:this._aim.moment&&this._aim.moment.label},pieces:t&&t.index?t.at.map((s,a)=>+t.had(a).toFixed(2)):null,fed:this._feed&&this._feed.fed?[...this._feed.fed].sort((s,a)=>s-a):null,says:this._says.classList.contains("on")?this._says.firstElementChild.textContent:"",moment:this._lit&&this._lit.label,paused:e&&e.paused,ready:e&&e.readyState,seeking:e&&e.seeking,muted:e&&e.muted}}_begin(t,e){let s=d.take(this),a=this._given,n=this._store&&this._store.index;this._loose=!1,this._t=t,this._feed&&this._feed.end();let r=a.plain||n&&n.plain&&this._store.beside(n.plain),o=it&&this._store&&!this._firstOnly&&(!n||it.isTypeSupported(n.type));if(s.muted=this._mute=this._mute&&!(this._byItself&&d.loud),s.defaultMuted=!1,s.playbackRate=1,o){p.front=this._store,this._store.used=c();let h=this._feed=new ot(s,this._store,(f,l)=>{this._feed===h&&this._trouble(f,l)});h.runs=()=>this._wish&&!this._drag&&!this._over?[this._aim?this._aim.t:s.currentTime,this._enough()]:null,this._store.ready().then(f=>{this._feed===h&&(this._know(),this._strips(),h.want(this._drag?this._drag.t:this._aim?this._aim.t:this._t,!0))},()=>{})}else if(r)p.front&&(p.front=null),this._feed=new ht(s,r);else return this._note("fault",{what:"nothing to play"}),this._gone(a.index?"its pieces are of no use here, and there is no ordinary file beside them (plain)":"it has no src");this._aimAt(t,e),this._beating||(this._beating=setInterval(()=>this._beat(),100))}_enough(){let t=this._aim;return t&&t.stall||this._stood&&c()-this._stood.over<8e3?2:t&&t.ready?.6:1.2}_memory(t){let e=this._store;return!!e&&!!e.index&&!!e.here[e.piece(t)]}_aimAt(t,e=null){let s=d.video,a=this._feed.has(t,.1);this._aim={t,moment:e,since:c(),here:a,first:!s.readyState,ready:this._memory(t)},this._t=t,this._moved=c(),this._lastTime=-1,this._nudged=this._turns=0,!a&&!(this._aim.first&&t<.2)?this._still(t):a&&this._soften(this._aim),this._feed.want(t,!0),s.readyState?s.seeking||Math.abs(s.currentTime-t)>.004?s.currentTime=t:this._aim.sought=c():this._later_t=t,this._look(),this._place(),this._raf||this._tick()}_soften(t){setTimeout(()=>{this._aim===t&&!this._drag&&this._still(t.t)},45)}_run(){let t=d.video,e=t&&d.owner===this&&t.play();e&&e.catch(s=>{if(!(d.owner!==this||!this._wish||s.name!=="NotAllowedError")){if(!t.muted)return t.muted=!0,this._note("fault",{what:"no sound without a tap"}),this._run();this._wish=!1,this._loose=!0,this._paint()}})}_allowed(){let t=d.video;this._wish&&d.owner===this&&(t.paused||t.muted&&!this._mute)&&(t.muted=this._mute,this._run())}_look(){let t=d.video;!t.requestVideoFrameCallback||this._looking||(this._looking=!0,t.requestVideoFrameCallback((e,s)=>{this._looking=!1,d.owner===this&&(this._shown(s.mediaTime),(this._aim||this._drag)&&this._look())}))}_shown(t){let e=d.video,s=this._aim;if(this._drag)return this._chased(t);s&&!s.stall&&!e.seeking&&e.readyState>=2&&t>s.t-.12&&t<s.t+4&&this._landed()}_landed(){let t=this._aim,e=this._clock;!t.stall&&!this._rests()&&this._tell("seeked"),this._aim=null,this._still(null),this._moved=c(),this._turns=0,this._faults=Math.max(0,this._faults-1),e&&!t.stall&&(this._note(e.what==="start"?"began":"jumped",{took:Math.round(c()-e.since),to:+t.t.toFixed(2),here:t.here,kind:this._feed.kind,kbit:Math.round(p.rate*8)}),this._clock=null),t.stall&&(this._stood={since:t.since,over:c()}),t.stall&&this._note("went on",{after:Math.round(c()-t.since),at:+t.t.toFixed(2),kbit:Math.round(p.rate*8)}),this._paint(),this._raf||this._tick()}_tapPause(){this.pause(),this._pulse.innerHTML=T("pause"),this._pulse.classList.remove("on"),this._pulse.offsetWidth,this._pulse.classList.add("on")}_lose(){let t=d.video;t.readyState>=2&&!this._aim?(this._t=t.currentTime,this._snap(t)):this._t>.2&&this._still(this._t),this._feed&&this._feed.end(),p.front===this._store&&(p.front=null),clearInterval(this._beating),this._beating=0,cancelAnimationFrame(this._raf),this._raf=0,this._feed=null,this._aim=null,this._drag=null,this._wish=!1,this._looking=!1,this._loose=!0,this._place(),this._paint()}_heard(t){let e=d.video;if(t==="loadedmetadata"&&this._later_t!=null){let s=this._later_t;this._later_t=null,Math.abs(e.currentTime-s)>.01&&(e.currentTime=s)}t==="loadedmetadata"&&!this.seconds&&this._place(!0),t==="loadedmetadata"&&this._scout&&this._scout.meet(e),t==="playing"&&(this._loose=!1),t==="volumechange"&&this._tell("volumechange"),t==="seeked"&&this._drag&&(this._look(),e.seeking||this._chased(e.currentTime)),(t==="seeked"||t==="loadeddata")&&this._aim&&(this._aim.sought=c()),t==="pause"&&this._wish&&!this._drag&&!e.ended&&!this._aim&&e.readyState>2&&d.owner===this&&(this._wish=!1,this._loose=!0),t==="ended"&&!this._drag&&this._end(),t==="error"&&e.error&&this._feed&&!this._feed.dead&&this._trouble("failed",{why:`the video itself: ${e.error.code} ${e.error.message||""}`}),t==="progress"&&this._feed&&this._feed.kind==="plain"&&this._place(!0),this._paint()}_end(){if(this._t=this.seconds||d.video.currentTime,this._over=!0,this._wish=!1,this._aim=null,this._place(),this._paint(),this.hasAttribute("loop"))return this.play(0);this._say("flick-end",{})}_came(t,e,s){let a=d.owner===this&&this._feed;if(t==="missed"){this._note("fault",{what:e<0?"index":"piece "+e,...s});let n=s.status&&s.status<500&&s.status!==408&&s.status!==429;if(a&&(n&&s.tries>1||s.size&&s.tries>2))return this._trouble("failed",{why:`piece ${e} ${s.why}`,final:!0})}a&&this._feed.pump(),!(t==="part"&&c()-(this._heardPart||0)<90)&&(this._heardPart=c(),this._place(!0),t!=="part"&&this._store.index&&this._say("flick-here",{here:this._here(),bytes:this._store.bytes(),of:this._store.all}))}_trouble(t,{why:e,final:s}={}){this._note("fault",{what:t,why:e});let a=this._drag?this._drag.t:this._aim?this._aim.t:d.video.currentTime||this._t,n=this._store&&this._store.index,r=this._given.plain||n&&n.plain;if(this._feed.kind==="plain")return this._gone(e);if(s||++this._faults>2){if(!r)return this._gone(e);this._firstOnly=!0}let o=this._drag;this._begin(a,this._aim&&this._aim.moment),this._drag=o,this._wish&&!o&&this._run(),this._paint()}_gone(t){this._bad="gone",console.warn(`Flick can't play ${this._given.index||this._given.plain||"a <flick-video>"}: ${t}`),this._paint()}_retry(){this._firstOnly=!1,this._faults=0,this._bad=null,this._feed&&this._feed.end(),this._feed=null,this._store&&(this._store.tries=[],this._store.wake&&this._store.wake()),p.hurry(),this.play(this._t)}_beat(){let t=d.video,e=this._feed;if(d.owner!==this||!e)return;e.held&&e.pump();let s=t.currentTime;if(Math.abs(s-this._lastTime)>.001&&(this._lastTime=s,this._moved=c(),this._aim&&this._aim.stall&&!t.seeking&&t.readyState>2&&s>this._aim.t+.12&&this._landed()),this._aim&&!this._aim.stall&&!this._drag&&!t.seeking&&t.readyState>=2){let{t:r,sought:o}=this._aim;(!t.paused&&s>r+.05&&s<r+4||o&&c()-o>(t.paused?120:800))&&this._landed()}let a=c()-this._moved,n=this._aim;if(a<=900&&(this._nudged=0),!this._drag&&!n&&!this._over&&e.kind==="pieces"&&this._store.index&&this._store.focus!==this._store.piece(s)&&e.want(s),this._wish&&!this._drag&&!this._over&&!document.hidden){let r=this.seconds&&s>this.seconds-.25;if(!n&&a>260&&r)return this._end();let o=this._stood&&c()-this._stood.over<1e3;if(!n&&a>(o?120:t.readyState<3||!e.has(s,.35)?260:600))this._aim={t:s,since:o?this._stood.since:this._moved,stall:!0},e.want(s,!0),this._paint();else if(a>900&&e.has(n?n.t:s,.3)){let h=++this._nudged,f=this._turns;if(h===1)this._note("fault",{what:"stood still",at:+s.toFixed(2),ready:t.readyState,seeking:t.seeking,paused:t.paused}),this._run();else if(h===8<<f){if(f>1)return this._trouble("stood still for good",{why:`ready ${t.readyState}`});this._turns++,this._nudged=0,this._moved=c(),t.currentTime=(n?n.t:s)+.03,this._run()}}}(n||this._drag||this._bad)&&this._paint()}_x(t){let e=this._film.getBoundingClientRect();return{x:t.clientX-e.left,y:t.clientY<e.top?e.top-t.clientY:t.clientY>e.bottom?t.clientY-e.bottom:0,w:e.width||1}}_down(t){if(t.button||this._drag||!this.seconds&&!this._given.seconds&&!this._store)return;try{this._strip.setPointerCapture(t.pointerId)}catch{}let{x:e,w:s}=this._x(t),a=w(e/s,0,1)*this.seconds;this._over=!1,this._bad=null,this._byItself=!1,this._drag={id:t.pointerId,x:e,pos:w(e,0,s),t:a,since:c(),seeks:0,spent:0},d.owner!==this||!this._feed?this._begin(a):d.video.pause(),this._aim=null,this._strip.classList.add("dragging"),this._to(a)}_move(t){let e=this._drag;if(!e||t.pointerId!==e.id)return;let{x:s,y:a,w:n}=this._x(t),r=a>150?.2:a>80?.45:1;e.pos=r===1&&!e.fine?w(s,0,n):w(e.pos+(s-e.x)*r,0,n),e.fine=r<1||e.fine&&Math.abs(e.pos-s)>6,e.x=s,this._to(e.pos/n*this.seconds)}_up(t,e){let s=this._drag;if(!s||t&&t.pointerId!==s.id)return;if(this._strip.classList.remove("dragging"),this._drag=null,clearTimeout(this._rest),s.seeks&&this._note("dragged",{ms:Math.round(c()-s.since),pictures:s.seeks,each:Math.round(s.spent/s.seeks)}),this._clock={what:"jump",since:c()},this._wish=!0,this._over=!1,d.owner!==this||!this._feed)return this._play(s.t);let a=Math.min(s.t,this.seconds-.3),n=d.video;this._aimAt(Math.abs(n.currentTime-a)<.02&&!n.seeking?n.currentTime:Math.max(0,a)),this._run(),this._paint()}_to(t){let e=this._drag;e.t=this._t=w(t,0,Math.max(0,this.seconds-.03)),this._place(),this._chase(),this._paint(),clearTimeout(this._rest),this._rest=setTimeout(()=>{this._drag===e&&this._feed&&!this._feed.has(e.t)&&this._feed.want(e.t,!0)},130)}_chase(){let t=this._drag,e=d.video,s=this._feed;if(!t||!s||d.owner!==this)return;if(!e.readyState||!s.has(t.t)){this._still(t.t),s.want(t.t),t.busy=0;return}if(t.slow&&Math.abs(e.currentTime-t.t)>.05&&this._still(t.t),t.busy&&c()-t.busy<400)return;if(Math.abs(e.currentTime-t.t)<.008){e.seeking||this._still(null);return}let a=t.busy=c();t.asked=t.t,this._look(),e.currentTime=t.t,setTimeout(()=>{this._drag===t&&t.busy===a&&(t.slow=!0,this._still(t.t))},90)}_chased(t){let e=this._drag;if(!(e.busy&&(t<e.asked-.15||t>e.asked+.05))){if(e.busy){let s=c()-e.busy;e.seeks++,e.spent+=s,e.busy=0,s<45&&(e.slow=!1)}this._feed.has(e.t)&&(!e.slow||Math.abs(d.video.currentTime-e.t)<.05)&&this._still(null),this._chase()}}_key(t){let e={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1,PageUp:5,PageDown:-5}[t.key],s=this.seconds,a=null;if(e?a=this._t+e*(t.shiftKey?.1:1):t.key==="Home"?a=0:t.key==="End"&&(a=s-.5),a==null){(t.key===" "||t.key==="Enter")&&(t.preventDefault(),t.stopPropagation(),this.toggle());return}if(t.preventDefault(),t.stopPropagation(),d.owner!==this||!this._feed)return this._begin(w(a,0,s)),this._paint();this.jump(w(a,0,Math.max(0,s-.05)),{stay:!0})}_draw(){let t=this._stripIs,e=this._sheet,s=this._filmCanvas,a=this._w,n=this._h;if(!t||!e||!a||!n)return;let r=t.have&&t.have.filter(Boolean).length,o=[a,n,t.src,devicePixelRatio,r].join();if(this._drawn===o)return;this._drawn=o;let h=Math.min(3,devicePixelRatio||1),f=Math.min(t.w/t.h,.8),l=Math.max(1,Math.round(a/(n*f))),u=a/l,g=s.getContext("2d");s.width=Math.round(a*h),s.height=Math.round(n*h),g.imageSmoothingQuality="high";for(let b=0;b<l;b++){let M=w(Math.floor((b+.5)/l*t.n),0,t.n-1),L=M%t.across*t.w,W=Math.floor(M/t.across)*t.h,N=Math.min(t.w,t.h*u/n),wt=Math.min(t.h,t.w*n/u);t.have&&!t.have[M]||g.drawImage(e,L+(t.w-N)/2,W+(t.h-wt)/2,N,wt,Math.round(b*u*h),0,Math.ceil(u*h),s.height)}}_still(t){let e=this._stillEl,s=this._stripIs,a=this._sheet,n=e.getContext("2d");if(this._stillAt=t,t==null){let u=!this._given.first&&this._scout&&this._scout.first,g=!!u&&this._rests()&&this._t===this._scout.at;return g&&(e.width=u.width,e.height=u.height,n.drawImage(u,0,0)),e.classList.toggle("sharp",g),void e.classList.toggle("on",g)}if(!s||!a)return;let r=w(t/this.seconds*s.n-.5,0,s.n-1),o=u=>u<s.n&&(!s.have||s.have[u]),h=Math.floor(r),f=r-h;if((!o(h)||!o(h+1))&&(h=o(h)?h:h+1,f=0),!o(h))return void e.classList.remove("on");(e.width!==s.w||e.height!==s.h)&&(e.width=s.w,e.height=s.h);let l=(u,g)=>{n.globalAlpha=g,n.drawImage(a,u%s.across*s.w,Math.floor(u/s.across)*s.h,s.w,s.h,0,0,s.w,s.h)};l(h,1),f>.02&&l(h+1,f),e.classList.remove("sharp"),e.classList.add("on")}_snap(t){try{let e=this._stillEl,s=Math.min(1,720/t.videoWidth);e.width=t.videoWidth*s,e.height=t.videoHeight*s,e.getContext("2d").drawImage(t,0,0,e.width,e.height),e.classList.add("on","sharp"),this._stillAt=null}catch{}}_here(){let t=this._store;if(t&&t.index&&(!this._feed||this._feed.kind==="pieces"))return t.bytes()/t.all;if(d.owner!==this||!this.seconds)return 0;let e=0,s=d.video.buffered;for(let a=0;a<s.length;a++)e+=s.end(a)-s.start(a);return w(e/this.seconds,0,1)}_place(t){let e=this.seconds,s=this._w;if(!e||!s)return;let a=w(this._t/e,0,1)*s;if(this._head.style.transform=`translateX(${a.toFixed(2)}px)`,this._t!==this._timedAt&&c()-(this._timed||0)>240&&(this._timed=c(),this._timedAt=this._t,this._tell("timeupdate")),this._drag){let h=this._momentAt(this._t),f=$(this._t)+(h?` ${h.label}`:"");this._time.textContent!==f&&(this._time.textContent=f,this._timeW=this._time.offsetWidth),this._time.style.transform=`translateX(${w(a-this._timeW/2,-4,s-this._timeW+4).toFixed(1)}px)`}if(!t)return;this._dots.forEach((h,f)=>{h.style.left=`${(w(this._list[f].at/e,0,1)*100).toFixed(2)}%`});let n=this._veils||[],r=new Set,o=e/400;this._veils=this._missing(e).map(([h,f])=>{let l=n.find(u=>!r.has(u)&&(Math.abs(u.b-f)<o||Math.abs(u.a-h)<o));return l?r.add(l):(l={el:document.createElement("i")},l.el.className="veil",this._film.append(l.el)),(l.a!==h||l.b!==f)&&(l.a=h,l.b=f,l.el.style.left=`${(h/e*100).toFixed(2)}%`,l.el.style.width=`${((f-h)/e*100).toFixed(2)}%`),l.el.classList.toggle("calm",!this._feed||this._bad==="gone"),l}),n.forEach(h=>{r.has(h)||h.el.remove()})}_missing(t){let e=[],s=this._store,a=(n,r)=>{let o=e[e.length-1];o&&n-o[1]<t/200?o[1]=r:r-n>.02&&e.push([n,r])};if(!this._feed)return e;if(this._feed.kind==="pieces"){if(!s.index)return[[0,t]];let n=s.focus;for(;n<s.at.length&&s.here[n];)n++;s.at.forEach((r,o)=>{s.here[o]||a(o===n?r+s.had(o)*(s.ends(o)-r):r,s.ends(o))})}else{let n=d.video.buffered,r=0;for(let o=0;o<n.length;o++)a(r,n.start(o)),r=n.end(o);r<t-.15&&a(r,t)}return e.slice(0,12)}_momentAt(t){let e=null;for(let s of this._list)t>=s.at-.05&&t<s._to&&(e=s);return e}_tick(){cancelAnimationFrame(this._raf),this._raf=0,!(d.owner!==this||this._drag||!this._feed)&&(this._aim||(this._t=d.video.currentTime,this._place(),this._light(),this._scout&&this._scout.pass(d.video)),(this._wish||this._aim)&&(this._raf=requestAnimationFrame(()=>this._tick())))}_light(){let t=this._aim&&this._aim.moment,e=this._went,s=this._t;t?this._went=t:e&&(this._drag||s>=e.at||s<e.at-3)&&(this._went=null);let a=this._rests(),n=a?this._starts().moment:t||this._went||this._momentAt(s),r=!!t;if(!a&&n!==this._told&&(this._told=n,n&&this._say("flick-moment",{moment:{at:n.at,to:n.to,label:n.label}})),n===this._lit&&r===this._litBusy)return;let o=this._lit;this._lit=n,this._litBusy=r,this._chips.forEach((h,f)=>{let l=this._list[f]===n;h.classList.toggle("on",l),h.classList.toggle("busy",l&&r),l?h.setAttribute("aria-current","true"):h.removeAttribute("aria-current"),this._dots[f].classList.toggle("on",l)}),n&&n!==o&&this._bring(n,!!t,a)}_bring(t,e,s){let a=this._chips[this._list.indexOf(t)],n=this._moments,r=n.clientWidth;if(!a||n.scrollWidth<=r)return;let o=a.offsetLeft,h=o+a.offsetWidth,f=n.scrollLeft,l=e?o<f+12?o-40:h>f+r-12?h-r+40:null:o-(r-a.offsetWidth)/2;l!=null&&n.scrollTo({left:l,behavior:s||Ct()?"auto":"smooth"})}_toggleLook(){let t=this._wish&&!this._over?"pause":this._over?"again":"play";this._icon!==t&&(this._icon=t,this._toggle.innerHTML=T(t),this._toggle.setAttribute("aria-label",this._word(t)),this._big.innerHTML=T(this._over?"again":"play"),this._big.setAttribute("aria-label",this._word(this._over?"again":"play")))}_ears(){let t=d.video,e=this._store&&this._store.index,s=d.owner===this&&!!this._feed&&this._wish&&!this._drag&&t.muted,a=e?/mp4a|opus/i.test(e.type):t&&(t.audioTracks?t.audioTracks.length:t.webkitAudioDecodedByteCount)!==0;this._ear.hidden!==!(s&&a)&&(this._ear.hidden=!(s&&a),this._ear.lastElementChild.textContent=this._word("sound"))}_paint(){let t=this._aim,e=t?c()-t.since:0,s=this._bad?"trouble":this._drag?"drag":this._over?"end":this._rests()?"rest":t&&(!t.here||e>120)?"wait":this._wish?"play":"pause";this._toggleLook(),this._light(),this._ears(),this._big.classList.toggle("off",!(s==="rest"||s==="end"||this._loose&&!this._wish));let a=!!t&&e>90,n=this._frame;a!==n.hasAttribute("data-busy")&&n.toggleAttribute("data-busy",a);let r="",o=!1;if(this._bad==="gone")r=this._word("gone"),o=!0;else if(a&&e>ee){let u=this._store,g=this._feed&&this._feed.kind==="pieces"&&u;this._feed.has(t.t,t.stall?.5:.1)||t.here?r=t.stall||t.t<.3?"":this._word("going",$(t.moment?Math.round(t.moment.at):t.t)):e>25e3&&(!g||u.quiet>3)?(r=this._word("gone"),o=!0):e>5e3&&(!g||u.quiet>0||!u.bytes())?r=this._word("weak"):r=this._word("getting",this._percent(t))}let h=this._says;r&&h.firstElementChild.textContent!==r&&(h.firstElementChild.textContent=r),h.classList.toggle("on",!!r),h.classList.toggle("can",o),h.lastElementChild.hidden===o&&(h.lastElementChild.hidden=!o,h.lastElementChild.textContent=this._word("retry"));let f=o?r:a&&e>1500?this._word("getting",null):"";this._sr.textContent!==f&&(this._sr.textContent=f);let l=Math.round(this._t);if(l!==this._saidAt||s!==this._state){this._saidAt=l;let u=this._momentAt(this._t);this._strip.setAttribute("aria-valuenow",l),this._strip.setAttribute("aria-valuetext",this._word("at",$(this._t),$(this.seconds),u&&u.label))}if(this._wish!==this._wished&&(this._wished=this._wish,this._tell(this._wish?"play":"pause")),s!==this._state){this._state=s,this.dataset.state=s,this._place(!0),this._say("flick-state",{state:s,at:this._t});let u={play:"playing",wait:"waiting",drag:"seeking",end:"ended",trouble:"error"}[s];u&&this._tell(u)}if(s!=="wait"&&this._until.length)for(let u of this._until.splice(0))u()}_percent(t){let e=this._store;if(!this._feed||this._feed.kind!=="pieces")return null;if(!e.index)return 0;let s=t.stall?Math.min(St(d.video.buffered,t.t)+.07,e.index.seconds-.01):t.t,{lack:a,have:n}=e.lacks(s,this._wish?this._enough():0,this._wish?this._feed.least(s):0);return t.most=Math.max(t.most||0,Math.min(99,Math.round(100*n/(n+a))))}_tell(t){this.dispatchEvent(new Event(t))}_say(t,e){this.dispatchEvent(new CustomEvent(t,{detail:e,bubbles:!0,composed:!0}))}_note(t,e){this._say("flick-note",{what:t,...e})}};_(P,"observedAttributes","src plain poster first strip width height seconds moments start label muted".split(" ")),_(P,"words",B);var S=P;for(let i of["autoplay","loop","fill"])Object.defineProperty(S.prototype,i,{get(){return this.hasAttribute(i)},set(t){this.toggleAttribute(i,!!t)},configurable:!0,enumerable:!0});Object.assign(S,{line:p,Store:F});var I=z&&customElements.get("flick-video")||S,oe=I.words;z&&I===S&&(customElements.define("flick-video",S),addEventListener("online",()=>p.hurry()),document.addEventListener("visibilitychange",()=>{let i=d.owner,t=d.video;if(i){if(document.hidden){i._wish&&(i._wish=!1,i._loose=!0,t.pause(),i._paint());return}p.hurry(),ct(),i._feed&&(i._feed.check(),t.error||i._feed.source&&i._feed.source.readyState==="closed"?i._trouble("came back to nothing",{}):t.paused&&!i._drag&&t.readyState&&(t.currentTime=t.currentTime+.001))}}));var k=i=>document.querySelector(i),ut=new URLSearchParams(location.search),x=k("#films"),mt=matchMedia("(prefers-reduced-motion: reduce)").matches,It=i=>new Promise(t=>setTimeout(t,i)),G=(i,t,e)=>Math.min(e,Math.max(t,i)),U=[{name:"berry",title:"Berry ice cream",accent:"#ff6f91",on:"#3a0713",seconds:21.9,moments:[{at:4.7,label:"all the berries"},{at:7.2,label:"the chop"},{at:12.6,label:"turning purple"},{at:16.4,label:"ready to eat"}]},{name:"sea",title:"A day by the sea",accent:"#5cc8ee",on:"#04222e",seconds:22.375,moments:[{at:2.83,label:"getting ready"},{at:6.78,label:"a bite"},{at:11.51,label:"the big wave"},{at:18.21,label:"pink sky"}]},{name:"cafe",title:"Coffee break",accent:"#ff8a70",on:"#3b0d04",seconds:14.042,moments:[{at:2.88,label:"that laugh"},{at:5.8,label:"a quiet minute"},{at:8.28,label:"the swirl"},{at:11.13,label:"first spoon"}]},{name:"train",title:"The blue train",accent:"#ffc93c",on:"#2c2000",seconds:16,moments:[{at:1.9,label:"here it comes"},{at:8,label:"off again"},{at:12.4,label:"and gone"}]}],se=/^(100\.|127\.|localhost)/.test(location.hostname),ie=matchMedia("(display-mode: standalone)").matches||!!navigator.standalone,ae=matchMedia("(min-width: 900px)"),y=0,Q=!1,j=1,ne=()=>{},Ft=i=>({index:`clips/${i.name}/index.json`,moments:i.moments,label:i.title,width:1080,height:1920,seconds:i.seconds,first:`clips/${i.name}/first.jpg`}),K=[],ft=[],_t=[],m=U.map((i,t)=>{let e=document.createElement("section"),s=document.createElement("div"),a=document.createElement("flick-video"),n=document.createElement("h1"),r=document.createElement("i");return a.setAttribute("fill",""),a.setAttribute("run-up","0"),a.style.setProperty("--flick-accent",i.accent),a.style.setProperty("--flick-on-accent",i.on),a.video=Ft(i),e.addEventListener("click",o=>{t!==y&&(o.stopPropagation(),o.preventDefault(),Z(t,!0))},!0),s.append(a),e.append(s),x.append(e),n.textContent=i.title,k("#titles").append(n),k("#dots").append(r),K.push(n),ft.push(r),_t.push(s),a.addEventListener("flick-note",o=>{o.detail.what==="began"&&(Q=!0)}),a.addEventListener("flick-state",gt),a});function zt(){let i=x.scrollLeft/j;U.forEach((t,e)=>{let s=G(e-i,-1,1),a=Math.abs(s);_t[e].style.opacity=ae.matches?1-.45*a:1,m[e].style.setProperty("--near",(1-a).toFixed(3)),K[e].setAttribute("aria-hidden",a>.5),_t[e].style.transform=a<.001||mt?"none":`rotateY(${(-26*s).toFixed(2)}deg) scale(${(1-.1*a).toFixed(4)})`,K[e].style.opacity=G(1-a*2.2,0,1),K[e].style.transform=`translateX(${(s*90).toFixed(1)}px)`,ft[e].style.opacity=(.3+.7*(1-a)).toFixed(3),ft[e].style.width=`${(8+18*(1-a)).toFixed(1)}px`}),gt()}function Rt(i){i===y||!m[i]||(m[y].stop(),y=i,Vt(),Q&&m[i].play(),Bt(i),Ut(),m[i+1]&&m[i+1].ahead(2))}var O=null,Ot=0;function Z(i,t){!m[i]||i===y||(t&&(Q=!0),O=i,Ot=performance.now(),Rt(i),x.scrollTo({left:i*j,behavior:mt?"auto":"smooth"}))}var Ut=()=>{k("#back").disabled=!y,k("#on").disabled=y===m.length-1};k("#back").onclick=()=>Z(y-1);k("#on").onclick=()=>Z(y+1);addEventListener("keydown",i=>{i.defaultPrevented||i.metaKey||i.ctrlKey||i.altKey||(i.key==="ArrowRight"||i.key==="ArrowLeft"?(i.preventDefault(),Z(y+(i.key==="ArrowRight"?1:-1))):i.key===" "&&[document.body,x].includes(i.target)&&(i.preventDefault(),Q=!0,m[y].toggle()))});var pt,Wt=()=>{let i=Math.round(x.scrollLeft/j);if(O!==null&&i!==O&&performance.now()-Ot<1500){pt=setTimeout(Wt,80);return}O=null,Rt(i)};x.addEventListener("scroll",()=>{requestAnimationFrame(zt),clearTimeout(pt),pt=setTimeout(Wt,60)},{passive:!0});for(let i of["touchstart","wheel"])x.addEventListener(i,()=>{O=null},{passive:!0});var Nt=()=>{j=x.firstElementChild.offsetWidth||1,x.style.scrollSnapType="none",x.scrollLeft=y*j,x.style.scrollSnapType="",zt()};addEventListener("resize",Nt);var jt=new Set;function Bt(i){if(jt.has(i)||mt)return;jt.add(i);let t=m[i].shadowRoot,e="cubic-bezier(.2, .85, .25, 1)",s="cubic-bezier(.3, 1.55, .5, 1)",a={fill:"backwards"};t.querySelector(".film").animate([{clipPath:"inset(0 100% 0 0 round 15px)"},{clipPath:"inset(0 0 0 0 round 15px)"}],{duration:900,delay:80,easing:e,...a}),t.querySelector(".head").animate([{opacity:0},{opacity:1}],{duration:260,delay:60,...a}),t.querySelector(".toggle").animate([{opacity:0,transform:"scale(.6)"},{opacity:1,transform:"none"}],{duration:420,easing:s,...a}),t.querySelectorAll(".moment").forEach((n,r)=>n.animate([{opacity:0,transform:"translateY(22px) scale(.86)"},{opacity:1,transform:"none"}],{duration:460,delay:240+r*70,easing:s,...a})),t.querySelectorAll(".mark").forEach((n,r)=>n.animate([{transform:"scale(0)"},{transform:"none"}],{duration:380,delay:420+r*90,easing:s,...a}))}var $t=k("#glow").getContext("2d"),tt=document.createElement("canvas"),X=tt.getContext("2d");tt.width=200;tt.height=434;var Dt=0,Pt=0,J=0,R=0,Y=48,E={all:0,late:0},qt=i=>{let t=i.shadowRoot,e=t.querySelector(".frame > canvas.on"),s=t.querySelector("video"),a=t.querySelector(".frame > img");return e||(s&&s.readyState>1?s:a.complete&&a.naturalWidth?a:null)};function Ht(i){if(J=0,R&&i-R<400&&(E.all++,i-R>25&&E.late++),R=i,E.all>90&&(E.late>E.all*.2&&(Y=Math.min(Y*1.6,260)),ne({what:"smooth",pictures:E.all,late:E.late,pace:Math.round(Y),state:m[y].state}),E.all=E.late=0),i-Pt>Y){Pt=i;let t=x.scrollLeft/j,e=G(Math.floor(t),0,m.length-1),s=t-e,a=qt(m[e]),n=s>.01&&m[e+1]&&qt(m[e+1]);try{a&&(X.globalAlpha=1,X.drawImage(a,0,0,200,434)),n&&(X.globalAlpha=G(s,0,1),X.drawImage(n,0,0,200,434)),(a||n)&&($t.globalAlpha=document.body.classList.contains("lit")?.26:1,$t.drawImage(tt,0,0),document.body.classList.add("lit"))}catch{}}i<Dt||["play","wait","drag"].includes(m[y].state)?J=requestAnimationFrame(Ht):R=0}function gt(){Dt=performance.now()+900,J||(J=requestAnimationFrame(Ht))}m.forEach(i=>{i.shadowRoot.querySelector(".frame > img").addEventListener("load",gt)});var v={slow:!1,free:0,rate:0,reply:600};I.line.fetch=async(i,t={})=>{let e=performance.now(),s=await fetch(i,t);if(!v.slow||!s.ok||!/\.m4s/.test(i))return s;let a=new Uint8Array(await s.arrayBuffer()),n=0,r=Math.max(performance.now(),e+v.reply);if(await It(r-performance.now()),t.signal&&t.signal.aborted)throw t.signal.reason;return new Response(new ReadableStream({async pull(o){let h=Math.min(7e3,a.length-n);if(r=v.free=Math.max(r,v.free)+h/v.rate,r>performance.now()&&await It(r-performance.now()),t.signal&&t.signal.aborted)return o.error(t.signal.reason);o.enqueue(a.subarray(n,n+=h)),n>=a.length&&o.close()}},{highWaterMark:0}))};k("#line").onclick=()=>{v.slow=!v.slow,v.free=0,document.body.classList.toggle("slow",v.slow),k("#line").setAttribute("aria-pressed",v.slow),k("#speed").textContent=v.slow?"Slow line":"Full speed",m.forEach(i=>{i.video=null}),I.line.stores.clear(),I.line.ahead=[],m.forEach((i,t)=>{i.video=Ft(U[t])}),Vt()};var Vt=async()=>{let i=U[y];i.rate||=(async()=>{let t=await(await fetch(`clips/${i.name}/index.json`)).json();return t.pieces.bytes.reduce((e,s)=>e+s,0)/t.seconds/1e3})(),v.rate=await i.rate*1.35};if(ut.has("touches")?ut.get("touches")!=="off":se||ie){let i=new Map,t=(a,n,r)=>{let o=i.get(a);o||(o=document.createElement("i"),o.className="finger",document.body.append(o),i.set(a,o)),o.style.transform=`translate(${n}px, ${r}px)`},e=a=>{let n=i.get(a);n&&(i.delete(a),n.classList.add("off"),setTimeout(()=>n.remove(),340))},s={capture:!0,passive:!0};for(let a of["touchstart","touchmove"])addEventListener(a,n=>{for(let r of n.changedTouches)t(r.identifier,r.clientX,r.clientY)},s);for(let a of["touchend","touchcancel"])addEventListener(a,n=>{for(let r of n.changedTouches)e(r.identifier)},s)}y=Math.max(0,U.findIndex(i=>i.name===ut.get("film")));Nt();Ut();Bt(y);m[y+1]&&m[y+1].ahead(1);window.els=m;window.ready=!0;
