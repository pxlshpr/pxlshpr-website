var qt=Object.defineProperty;var Nt=(i,t,e)=>t in i?qt(i,t,{enumerable:!0,configurable:!0,writable:!0,value:e}):i[t]=e;var m=(i,t,e)=>Nt(i,typeof t!="symbol"?t+"":t,e);var z=typeof window<"u"&&typeof document<"u",u=()=>performance.now(),b=(i,t,e)=>Math.min(e,Math.max(t,i)),O=i=>`${Math.floor(Math.max(0,i)/60)}:${String(Math.floor(Math.max(0,i)%60)).padStart(2,"0")}`,Y=i=>new Promise(t=>setTimeout(t,i)),G=z?self.ManagedMediaSource||self.MediaSource:null,P=i=>String(i).split(":").reduce((t,e)=>t*60+ +e,0),Wt=i=>{let t=new URL(i,document.baseURI);return t.pathname.endsWith("/")&&(t.pathname+="index.json"),t.pathname.endsWith(".json")?{index:t.href}:{plain:t.href}},K=i=>{if(typeof i!="string")return Array.isArray(i)?i:[];if(/^\s*\[/.test(i))try{return JSON.parse(i)}catch(t){return console.warn(`Flick: the moments can't be read. ${t.message}`),[]}return i.split(/[|\n]/).map(t=>/^\s*([\d:.]+)(?:\s*[-–]\s*([\d:.]+))?\s+(.+?)\s*$/.exec(t)).filter(Boolean).map(([,t,e,s])=>({at:P(t),...e&&{to:P(e)},label:s}))},_t=({src:i,poster:t,moments:e,...s})=>{let n={...i&&Wt(i),...t&&{first:t},moments:K(e)};for(let a in s)s[a]!=null&&(n[a]=s[a]);return n},W={play:"Play",pause:"Pause",again:"Play again",place:"Place in the video",moments:"Moments in the video",video:"Video",getting:i=>i==null?"Getting the video":`Getting the video, ${i}%`,going:i=>`Going to ${i}`,weak:"Weak connection. Still trying.",gone:"The video isn't coming through.",retry:"Try again",sound:"Tap for sound",at:(i,t,e)=>`${i} of ${t}${e?`, ${e}`:""}`},pt=4,J=2500,Q=[5e3,7e3,1e4,15e3],B=[200,600,1300,2500],bt=100,vt=50,yt=30,Ut=8,mt=9e7,g={running:new Set,stores:new Map,front:null,ahead:[],timer:0,pulse:0,reply:250,rate:500,sure:!1,least:0,lately:[],last:-1e9,fetch:(i,t)=>fetch(i,t),*wanted(){let i=this.front,t=[];if(!(i&&!i.index)){if(i)for(let e of i.order())e>=i.focus&&i.at[e]<i.at[i.focus]+Ut?yield[i,e]:t.push([i,e]);for(let e of this.ahead)if(e!==i&&e.index)for(let s of e.first)e.here[s]||(yield[e,s]);yield*t}},soon(i,t,e){let s=i.piece(e);i.first=i.at.map((n,a)=>a).slice(s,s+t),this.ahead=[i,...this.ahead.filter(n=>n!==i)].slice(0,6),this.sync()},sync(i){if(i&&this.running.size){let n=[];for(let[a,r]of this.wanted())if(n.push(a.jobs.get(r)),n.length===2)break;for(let a of[...this.running])!n.includes(a)&&a.of-a.had>12e3&&this.drop(a)}clearTimeout(this.timer);let t=this.awaited(),e=u()-this.last>J,s=1/0;for(let[n,a]of this.wanted()){if(n.jobs.has(a))continue;let r=(n.again[a]||0)-u(),o=this.until()-u()-this.reply*1.15;if(this.running.size>=(t?2:pt)||t&&(e||!this.sure))break;if(this.running.size&&o>2){s=Math.min(s,o);break}if(r>0){s=Math.min(s,r);continue}this.get(n,a)}s<1/0&&(this.timer=setTimeout(()=>this.sync(),b(s,4,6e4))),this.running.size&&!this.pulse&&(this.pulse=setInterval(()=>this.look(),500))},awaited(){let i=this.front;if(!i||!i.index)return!1;let t=i.focus;for(;t<i.at.length&&i.here[t];)t++;return t<i.at.length&&i.at[t]<i.at[i.focus]+2&&i.jobs.has(t)},until(){let i=this.pace(),t=u();for(let e of this.running)t=Math.max(t,e.had?0:e.born+this.reply)+(e.of-e.had)/i;return t},midway(i){for(let t of this.running)if(t!==i&&t.had&&t.had<t.of)return!0;return!1},heard(i,t){let e=u(),s=e-this.last,n=t.had>i||this.midway(t),a=this.lately;if(this.last=e,s>(n?900:J)&&(a.length=0,this.sure=!1,this.least=0),this.least=Math.max(this.least,t.had/(e-t.born+1)),s>(n?900:120))return;a.push([s,i]);let r=0,o=0;for(let[h,f]of a)r+=h,o+=f;for(;a.length>1&&r-a[0][0]>500;){let[h,f]=a.shift();r-=h,o-=f}(r>60||o>6e4)&&(this.rate=b(o/Math.max(r,60),20,2e4),this.sure=!0)},silence(){let i=0;for(let[t]of this.lately)t>120&&(i=Math.max(i,t));return Math.min(i,500)},pace(){let i=u()-this.last;if(i<120||!this.midway())return this.rate;let t=i,e=0;for(let[s,n]of this.lately)t+=s,e+=n;return b(e/t,8,this.rate)},careful(){return .85*(u()-this.last>J?this.rate/2:this.sure?this.pace():this.least)},look(){if(!this.running.size){clearInterval(this.pulse),this.pulse=0;return}for(let i of[...this.running])u()-i.last>Q[Math.min(Q.length-1,i.store.tries[i.n]||0)]&&(i.quiet=!0,i.stop.abort())},drop(i){i.dropped=!0,i.store.jobs.delete(i.n),this.running.delete(i),i.stop.abort()},async get(i,t){let e={store:i,n:t,stop:new AbortController,parts:[],had:0,of:i.index.pieces.bytes[t],last:u(),born:u()};this.running.add(e),i.jobs.set(t,e);try{let s=await this.fetch(i.address(t),{signal:e.stop.signal,priority:this.running.size===1?"high":"auto",cache:i.tries[t]?"reload":"default",...i.how});if(!s.ok)throw Object.assign(new Error(`answered ${s.status}`),{status:s.status});if(e.last=u(),this.reply=b(Math.min(this.reply*.6+(e.last-e.born)*.4,this.reply*1.6),4,1500),s.body&&s.body.getReader)for(let n=s.body.getReader();;){let{done:a,value:r}=await n.read();if(a||e.dropped)break;e.parts.push(r),e.had+=r.length,e.last=u(),this.heard(r.length,e),i.tell("part",t),this.running.size<pt&&this.sync()}else{let n=new Uint8Array(await s.arrayBuffer());e.parts.push(n),e.had=n.length}if(e.dropped)return;if(e.had!==e.of)throw Object.assign(new Error(`came with ${e.had} of ${e.of} bytes`),{size:!0});i.here[t]=kt(e.parts,e.had),i.tries[t]=0,i.quiet=0,i.took.push({bytes:e.had,ms:u()-e.born}),i.took.length>40&&i.took.shift()}catch(s){if(e.dropped)return;let n=i.tries[t]=(i.tries[t]||0)+1;i.quiet=(i.quiet||0)+1,i.again[t]=u()+B[Math.min(B.length,n)-1],i.tell("missed",t,{tries:n,status:s.status,size:s.size,why:e.quiet?"no answer":String(s.message||s)})}i.jobs.get(t)===e&&i.jobs.delete(t),this.running.delete(e),i.here[t]&&(i.tell("piece",t),this.tidy()),this.sync()},tidy(){let i=0,t=s=>s.here.reduce((n,a)=>n+(a?a.length:0),0),e=[...this.stores.values()].filter(s=>s.index).sort((s,n)=>s.used-n.used);for(let s of e)i+=t(s);for(let s of e){if(i<=mt)return;if(s!==this.front){i-=t(s),s.here=[],s.tell("gone");continue}for(let n of[...s.order(!0)].reverse()){if(i<=mt)break;s.here[n]&&Math.abs(n-s.focus)>20&&(i-=s.here[n].length,s.here[n]=void 0)}}},hurry(){for(let i of this.stores.values())i.again=[],i.quiet=0;for(let i of[...this.running])u()-i.last>1200&&this.drop(i);this.sync()}},kt=(i,t)=>{if(i.length===1)return i[0];let e=new Uint8Array(t),s=0;for(let n of i)e.set(n,s),s+=n.length;return e},R=class i{static of(t){let e=typeof t.index=="object",s=e?(t.base||"")+t.index.key:new URL(t.index,document.baseURI).href,n=g.stores.get(s);return n||g.stores.set(s,n=new i(t,e?new URL(t.base||".",document.baseURI).href:s)),n.used=u(),n}constructor(t,e){Object.assign(this,{base:e,index:null,here:[],jobs:new Map,tries:[],again:[],first:[],focus:0,eyes:new Set,took:[],used:0,quiet:0,how:t.credentials?{credentials:t.credentials}:{}}),typeof t.index=="object"&&this.take(t.index)}take(t){if(t.flick!==1)throw new Error("made for another player");this.index=t,this.open=Uint8Array.from(atob(t.open),e=>e.charCodeAt(0)),this.at=t.pieces.at,this.all=t.pieces.bytes.reduce((e,s)=>e+s,0),this.long=t.seconds>bt}ready(){return this.asked||=(async()=>{for(let t=0;!this.index;t++){let e=new AbortController,s=setTimeout(()=>e.abort(),Q[Math.min(t,3)]);try{let n=await g.fetch(this.base,{signal:e.signal,...this.how});if(n.status===404||n.status===410||n.status===403)throw this.asked=null,Object.assign(new Error(`the index answered ${n.status}`),{final:!0});if(!n.ok)throw new Error(`the index answered ${n.status}`);this.take(await n.json()),this.quiet=0}catch(n){if(n.final)throw n;this.quiet++,this.tell("missed",-1,{tries:t+1,why:String(n.message||n)}),await Promise.race([Y(B[Math.min(t,B.length-1)]),new Promise(a=>{this.wake=a})])}finally{clearTimeout(s)}}return this})()}beside(t){let e=new URL(t,this.base);return e.search||(e.search=new URL(this.base).search),e.href}address(t){return this.beside(this.index.pieces.name.replace("{n}",t))}tell(t,e,s){for(let n of[...this.eyes])n(t,e,s)}piece(t){let e=this.at.length-1;for(;e>0&&this.at[e]>t+5e-4;)e--;return e}ends(t){return t+1<this.at.length?this.at[t+1]:this.index.seconds}*order(t){let e=this.focus,s=this.at.length-1,n=a=>!this.long||t||this.at[a]<this.at[e]+vt&&this.at[a]>this.at[e]-yt;for(let a=e;a<=s&&n(a);a++)(t||!this.here[a])&&(yield a);for(let a=e-1;a>=0&&n(a);a--)(t||!this.here[a])&&(yield a)}since(t,e){if(this.here[t])return this.here[t].length>e?this.here[t].subarray(e):null;let s=this.jobs.get(t);if(!s||s.had<=e)return null;let n=[],a=0,r=0;for(let o of s.parts){if(a+o.length>e){let h=o.subarray(Math.max(0,e-a));n.push(h),r+=h.length}a+=o.length}return kt(n,r)}lacks(t,e,s=0){let n=this.piece(t),a=g.careful(),r=a*g.silence(),o=0,h=0,f=0,l=0,d=!0,p=0;for(let w=n;w<this.at.length&&this.at[w]<t+4;w++){let k=this.index.pieces.bytes[w],E=this.had(w)*k,q=N=>k*b((N-this.at[w])/(this.ends(w)-this.at[w]),0,1);p+=Math.max(w===n&&!E?1:0,q(t+s)-E),o+=k-E,f+=Math.max(0,q(t+e)-E),o&&(h=Math.max(h,o+r-(this.ends(w)-t)*1e3*a)),d&&(l+=E),d&&=E===k}return{lack:Math.max(p,Math.min(h,f)),have:l}}had(t){return this.here[t]?1:this.jobs.has(t)?this.jobs.get(t).had/this.jobs.get(t).of:0}bytes(){let t=0;return this.at.forEach((e,s)=>{t+=this.here[s]?this.here[s].length:this.jobs.has(s)?this.jobs.get(s).had:0}),t}whole(){return this.at.every((t,e)=>this.here[e])}},xt=(i,t)=>{for(let e=0;e<i.length;e++)if(i.start(e)<=t+.06&&i.end(e)>=t)return i.end(e);return t},Z=(i,t,e)=>{for(let s=0;s<i.length;s++)if(i.start(s)<=t+.06&&i.end(s)>=e-.06)return!0;return!1},tt=class{constructor(t,e,s){m(this,"kind","pieces");m(this,"fed",new Set);m(this,"half",null);m(this,"t",0);m(this,"dead",!1);m(this,"buffer",null);m(this,"begun",!1);m(this,"held",!1);m(this,"runs",()=>null);this.video=t,this.store=e,this.tell=s,this.source=new G,self.ManagedMediaSource&&(t.disableRemotePlayback=!0);let n=URL.createObjectURL(this.source),a=new Promise(r=>this.source.addEventListener("sourceopen",r,{once:!0}));t.src=n,Promise.all([a,e.ready()]).then(()=>{if(URL.revokeObjectURL(n),this.dead)return;let r=this.buffer=this.source.addSourceBuffer(e.index.type);r.addEventListener("updateend",()=>this.pump()),r.addEventListener("error",()=>this.fail("a piece was refused")),r.addEventListener("bufferedchange",o=>{o.removedRanges&&o.removedRanges.length&&this.check()}),this.pump()}).catch(r=>this.fail(String(r.message||r),r.final))}fail(t,e){this.dead||(this.dead=!0,this.tell("failed",{why:t,final:e}))}has(t,e=0){let s=this.video;return Z(s.buffered,t,Math.min(t+e,(this.store.index?this.store.index.seconds:1/0)-.1))}want(t,e){this.t=t,this.store.index&&(this.store.focus=this.store.piece(t),g.sync(e),this.pump())}check(){if(!this.buffer||this.dead)return;let t=this.store,e=this.buffer.buffered;for(let s of[...this.fed])Z(e,t.at[s]+.1,t.ends(s)-.15)||this.fed.delete(s);this.pump()}add(t){try{return this.buffer.appendBuffer(t),!0}catch(e){if(e.name!=="QuotaExceededError")return this.fail(`${e.name}: ${e.message}`),!1;let s=this.store,n=[...this.fed].filter(a=>s.at[a]<this.t-8||s.at[a]>this.t+25).sort((a,r)=>Math.abs(s.at[r]-this.t)-Math.abs(s.at[a]-this.t))[0];return n===void 0?this.full=u():(this.fed.delete(n),this.buffer.remove(s.at[n],s.ends(n))),!1}}holds(){let[t,e]=this.runs()||[],s=this.video,n=t==null?1:xt(s.buffered,t)-t;return n>.15?!1:this.store.lacks(t,e,this.least(t,n)).lack>0}least(t,e=0){let s=this.video;return e<.03&&(t>.2||s.seeking||s.currentTime>.2)?.3:0}pump(){let{buffer:t,source:e,store:s}=this;if(this.dead||!t||t.updating)return;if(e.readyState==="closed")return this.fail("the phone closed it");if(!this.begun){this.begun=!0,this.add(s.open);return}if(this.full&&u()-this.full<1e3||(this.held=this.holds()))return;let n=s.piece(this.t),a=s.at.length-1,r=l=>!s.long||s.at[l]<this.t+vt&&s.at[l]>this.t-yt,o=n;for(;o<=a&&this.fed.has(o);)o++;if(this.half){let l=this.half,d=s.since(l.n,l.at),p=o!==l.n&&o<=a&&(s.here[o]||s.had(o)>0),w=!d&&u()-l.last>700;if(p&&Math.abs(l.n-n)>1||w){try{t.abort()}catch{}this.half=null}else{if(!d)return;this.add(d)&&(l.at+=d.length,l.last=u(),l.at>=s.index.pieces.bytes[l.n]&&(this.fed.add(l.n),this.half=null));return}}if(o<=a&&r(o)){if(s.here[o]){this.add(s.here[o])&&this.fed.add(o);return}let l=s.since(o,0);if(l&&l.length>6e3&&s.at[o]-this.t<1.5){this.add(l)&&(l.length<s.index.pieces.bytes[o]?this.half={n:o,at:l.length,last:u()}:this.fed.add(o));return}}let h=e.readyState==="ended",f=s.at.map((l,d)=>d).filter(l=>s.here[l]&&!this.fed.has(l)&&r(l));if(f.length&&(!h||s.whole()||s.long)){let l=f.sort((d,p)=>Math.abs(d-n)-Math.abs(p-n))[0];this.add(s.here[l])&&this.fed.add(l);return}if(o>a&&!h)try{e.endOfStream()}catch{}}end(){if(this.dead==="over")return;this.dead="over";let t=this.video;t.removeAttribute("src");try{t.load()}catch{}}},et=class{constructor(t,e){m(this,"kind","plain");m(this,"dead",!1);this.video=t,t.disableRemotePlayback=!1,t.src=e}has(t,e=0){return Z(this.video.buffered,t,Math.min(t+e,(this.video.duration||1/0)-.1))}want(){}pump(){}check(){}end(){if(!this.dead){this.dead=!0,this.video.removeAttribute("src");try{this.video.load()}catch{}}}},c={video:null,owner:null,take(i){if(!this.video){let t=this.video=document.createElement("video");t.playsInline=!0,t.setAttribute("playsinline",""),t.setAttribute("webkit-playsinline",""),t.preload="auto",t.controls=!1,t.tabIndex=-1,t.setAttribute("aria-hidden","true"),t.disablePictureInPicture=!0;for(let e of["play","playing","pause","ended","seeked","waiting","stalled","loadedmetadata","loadeddata","progress","error","volumechange","timeupdate"])t.addEventListener(e,()=>this.owner&&this.owner._heard(e))}if(this.owner!==i){let t=this.owner;this.owner=null,t&&t._lose(),this.owner=i,i._frame.insertBefore(this.video,i._stillEl)}return this.video}},Ht=(i,t)=>{let e=document.createElement("canvas"),s=Math.min(1,t/i.videoWidth);return e.width=Math.round(i.videoWidth*s),e.height=Math.round(i.videoHeight*s),e.getContext("2d").drawImage(i,0,0,e.width,e.height),e},x=class x{constructor(t,e){m(this,"w",0);m(this,"h",0);m(this,"seconds",0);m(this,"first",null);m(this,"sheet",null);m(this,"strip",null);m(this,"eyes",new Set);m(this,"asked",0);this.url=t,this.at=e}static of(t,e){return x.all.has(t)||x.all.set(t,new x(t,e)),x.all.get(t)}tell(){for(let t of[...this.eyes])t()}look(t){t<=this.asked||(this.asked=t,x.queue=x.queue.then(()=>this.go(t)).catch(()=>{}))}async go(t){if(!this.eyes.size)return void(this.asked=0);let e=document.createElement("video"),s=u()+4e4,n=(o,h)=>new Promise((f,l)=>{e.addEventListener(o,f,{once:!0}),e.addEventListener("error",l,{once:!0}),setTimeout(l,h)}),a=400,r=async o=>{for(;document.hidden||c.owner&&c.owner._wish&&c.owner._here()<1;)await Y(200);let h=n("seeked",8e3),f=new Promise(d=>{let p=(w,k)=>{a=2500,Math.abs(k.mediaTime-o)<.3?d():e.requestVideoFrameCallback(p)};e.requestVideoFrameCallback?e.requestVideoFrameCallback(p):d()});e.currentTime=o,await h;let l=u();for(;u()-l<a&&!await Promise.race([f.then(()=>!0),Y(100)]););};e.muted=!0,e.playsInline=!0,e.preload="auto";try{let o=n("loadedmetadata",2e4);if(e.src=this.url,await o,this.meet(e),await r(Math.max(.001,Math.min(this.at,e.duration-.1))),this.first=Ht(e,720),this.tell(),t<2||!this.strip||this.seconds>bt||this.w*this.h>4e6)return;for(let h=0;h<this.strip.n&&u()<s;h++)this.strip.have[h]||(await r((h+.5)/this.strip.n*this.seconds),this.take(e,h))}finally{e.removeAttribute("src"),e.load()}}meet(t){if(this.strip||!t.videoWidth||!t.duration||!isFinite(t.duration))return;this.w=t.videoWidth,this.h=t.videoHeight,this.seconds=t.duration;let e=b(Math.round(this.seconds),10,16),s=Math.round(Math.min(180,this.h,Math.sqrt(26e3*this.h/this.w))),n=Math.max(2,Math.round(s*this.w/this.h));this.strip={src:this.url,n:e,across:e,w:n,h:s,have:[]},this.sheet=document.createElement("canvas"),this.sheet.width=e*n,this.sheet.height=s,this.tell()}take(t,e){let{w:s,h:n,have:a}=this.strip;this.sheet.getContext("2d").drawImage(t,e*s,0,s,n),a[e]=!0,this.tell()}pass(t){if(this.meet(t),!this.strip||t.seeking||t.readyState<2)return;let e=Math.min(this.strip.n-1,Math.floor(t.currentTime/this.seconds*this.strip.n));this.strip.have[e]||this.take(t,e)}};m(x,"all",new Map),m(x,"queue",Promise.resolve());var st=x,Bt={play:'<path d="M7.5 4.6v14.8c0 .9 1 1.5 1.8 1l11.6-7.4c.7-.5.7-1.5 0-2L9.3 3.6c-.8-.5-1.8.1-1.8 1z"/>',pause:'<path d="M7.9 4h1.7c.9 0 1.6.7 1.6 1.6v12.8c0 .9-.7 1.6-1.6 1.6H7.9c-.9 0-1.6-.7-1.6-1.6V5.6C6.3 4.7 7 4 7.9 4zm6.5 0h1.7c.9 0 1.6.7 1.6 1.6v12.8c0 .9-.7 1.6-1.6 1.6h-1.7c-.9 0-1.6-.7-1.6-1.6V5.6c0-.9.7-1.6 1.6-1.6z"/>',again:'<path d="M12 5.2V2.4c0-.6-.7-.9-1.1-.5L6.7 5.9c-.3.3-.3.7 0 1l4.2 4c.4.4 1.1.1 1.1-.5V7.5a5.7 5.7 0 1 1-5.6 6.7c-.1-.6-.6-1-1.2-1-.7 0-1.3.6-1.1 1.3A8 8 0 1 0 12 5.2z"/>',sound:'<path d="M11.3 4.7 7 8.3H4.2C3.5 8.3 3 8.8 3 9.5v5c0 .7.5 1.2 1.2 1.2H7l4.3 3.6c.7.5 1.7.1 1.7-.8v-13c0-.9-1-1.4-1.7-.8zM16 8.5a1 1 0 0 1 1.4 0 5 5 0 0 1 0 7 1 1 0 0 1-1.4-1.4 3 3 0 0 0 0-4.2 1 1 0 0 1 0-1.4zm2.7-2.7a1 1 0 0 1 1.4 0 8.8 8.8 0 0 1 0 12.4 1 1 0 0 1-1.4-1.4 6.8 6.8 0 0 0 0-9.6 1 1 0 0 1 0-1.4z"/>'},C=i=>`<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${Bt[i]}</svg>`,gt=`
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
`,U=null,Dt=i=>{try{U||(U=new CSSStyleSheet,U.replaceSync(gt)),i.adoptedStyleSheets=[U]}catch{let t=document.createElement("style");t.textContent=gt,i.append(t)}},Vt=`
  <div class="stage" part="stage">
    <div class="frame" part="frame">
      <img alt="" part="first" draggable="false" hidden>
      <canvas></canvas>
      <div class="light"></div>
      <button class="big" part="big" type="button">${C("play")}</button>
      <div class="pulse"></div>
      <button class="ear" part="sound" type="button" hidden>${C("sound")}<span></span></button>
      <p class="says" part="says"><span></span><button type="button" hidden></button></p>
    </div>
  </div>
  <div class="bar" part="bar">
    <button class="toggle" part="toggle" type="button">${C("play")}</button>
    <div class="strip" part="strip" role="slider" tabindex="0" aria-valuemin="0">
      <div class="film" part="film"><canvas></canvas></div>
      <div class="marks"></div>
      <i class="head" part="head"></i>
      <span class="time" part="time" aria-hidden="true"></span>
    </div>
  </div>
  <div class="moments" part="moments" role="group" hidden></div>
  <p class="sr" role="status"></p>`.replace(/>\s+</g,"><"),Mt=1,it=(i,t)=>i.includes(t)?t:i.find(e=>t&&typeof t=="object"?e.at===t.at&&e.label===t.label:e.label===t)||null,wt=({start:i},t,e=Mt)=>{let s=typeof i=="string"&&/^[\d:.]+$/.test(i)?P(i):i,n=s==null||isFinite(s)?null:it(t,s);return{t:n?Math.max(0,n.at-e):Math.max(0,+s||0),moment:n}},Xt=330,H=z&&"IntersectionObserver"in self?new IntersectionObserver(i=>{for(let t of i)t.target._seenBy(t.isIntersecting,t.intersectionRatio);nt()},{rootMargin:"150px",threshold:[0,.5,.75,1]}):null,At=()=>matchMedia("(prefers-reduced-motion: reduce)").matches,S=new Map,nt=()=>{let i=c.owner;if(!S.size||At()||i&&i._wish&&!i._byItself||i&&i._wish&&S.get(i)>=.5)return;i&&i._wish&&(i.pause(),i._byItself=!0);let[t,e]=[...S].reduce((s,n)=>n[1]>s[1]?n:s);e<.5||!(t._rests()||t._byItself)||(t._byItself=t._mute=!0,t._play())},F=class F extends(z?HTMLElement:class{}){constructor(){super();let t=this.attachShadow({mode:"open"});t.innerHTML=Vt,Dt(t);let e=n=>t.querySelector(n);Object.assign(this,{_frame:e(".frame"),_firstEl:e(".frame > img"),_stillEl:e(".frame > canvas"),_big:e(".big"),_pulse:e(".pulse"),_ear:e(".ear"),_says:e(".says"),_bar:e(".bar"),_toggle:e(".toggle"),_strip:e(".strip"),_film:e(".film"),_filmCanvas:e(".film canvas"),_marks:e(".marks"),_head:e(".head"),_time:e(".time"),_moments:e(".moments"),_sr:e(".sr")}),this._given={},this._list=[],this._chips=[],this._dots=[],this._lit=null,this._litBusy=!1,this._w=0,this._mute=!1,this._until=[],this._state="rest",this._reset(),this._frame.addEventListener("click",n=>{n.composedPath().some(a=>a===this._says||a===this._ear)||(this._wish&&!this._over?this._tapPause():this.play())}),this._ear.addEventListener("click",()=>{c.loud=!0,this.muted=!1,c.owner===this&&this._wish&&this._run()}),this._says.lastElementChild.addEventListener("click",()=>this._retry()),this._toggle.addEventListener("click",()=>this.toggle()),this._moments.addEventListener("click",n=>{let a=n.target.closest(".moment");a&&this.go(this._list[this._chips.indexOf(a)])});let s=this._strip;s.addEventListener("pointerdown",n=>this._down(n)),s.addEventListener("pointermove",n=>this._move(n)),s.addEventListener("pointerup",n=>this._up(n)),s.addEventListener("pointercancel",n=>this._up(n,!0)),s.addEventListener("lostpointercapture",n=>this._up(n,!0)),s.addEventListener("keydown",n=>this._key(n));for(let n of["pointerdown","pointermove","pointerup","touchstart","touchmove","touchend","touchcancel","mousedown","wheel"])s.addEventListener(n,a=>a.stopPropagation(),{passive:!0});for(let n of["touchend","click"])s.addEventListener(n,()=>this._allowed());s.addEventListener("contextmenu",n=>n.preventDefault()),this._eye=(n,a,r)=>this._came(n,a,r),this._look_again=()=>this._scouted()}_reset(){Object.assign(this,{_wish:!1,_over:!1,_t:this._starts().t,_aim:null,_drag:null,_feed:null,_bad:null,_loose:!1,_byItself:!1,_went:null,_told:null,_faults:0,_nudged:0,_turns:0})}_rests(){return!(this._feed||this._loose||this._over||this._bad||this._drag)}_starts(){let{t,moment:e}=wt(this._given,this._list,this._runUp());return{t:Math.min(t,Math.max(0,(this.seconds||1/0)-.3)),moment:e}}_runUp(){return this.hasAttribute("run-up")?+this.getAttribute("run-up"):Mt}get video(){return this._video||{}}set video(t){t=t||{};let e=JSON.stringify(t);if(e!==this._same){if(this._same=e,this._video=t,(this._feed||this._wish)&&this.stop(),this._store&&this._store.eyes.delete(this._eye),this._scout&&this._scout.eyes.delete(this._look_again),this._given=t=_t(t),this._store=this._scout=this._sheet=this._sheetAsked=null,this._drawn="",this._firstOnly=this._known=!1,this._list=[],this._reset(),this._still(null),t.index)try{this._store=R.of(t),this._store.eyes.add(this._eye)}catch(s){this._note("fault",{what:"index",why:String(s.message||s)}),this._store=null}else t.plain&&(this._scout=st.of(t.plain,this._starts().t),this._scout.eyes.add(this._look_again));this._setMoments(t.moments),this._know(),this._paint(),this._near&&this._ready()}}attributeChangedCallback(t){if(t==="muted")return void(this.muted=this.hasAttribute("muted"));this._later||=Promise.resolve().then(()=>{this._later=null;let e={};for(let s of F.observedAttributes)s!=="muted"&&this.hasAttribute(s)&&(e[s]=/^(width|height|seconds)$/.test(s)?+this.getAttribute(s):this.getAttribute(s));e.moments==null&&this._ownMoments&&(e.moments=this._ownMoments),this.video=e})}get moments(){return this._list}set moments(t){this._ownMoments=t,JSON.stringify(K(t))!==JSON.stringify(this._given.moments||[])&&(this._given={...this._given,moments:K(t)},this._setMoments(this._given.moments),this._paint())}get src(){return this.getAttribute("src")??""}set src(t){t==null?this.removeAttribute("src"):this.setAttribute("src",t)}get poster(){return this.getAttribute("poster")??""}set poster(t){t==null?this.removeAttribute("poster"):this.setAttribute("poster",t)}get currentTime(){return c.owner===this&&this._feed&&!this._aim&&!this._drag?c.video.currentTime:this._t}set currentTime(t){if(t=Math.max(0,+t||0),this._wish||c.owner===this&&this._feed)return void this.jump(t,{stay:!0});this._rests()&&(this._given={...this._given,start:t}),this._over=!1,this._t=Math.min(t,this.seconds||1/0),this._still(this._t>.2?this._t:null),this._place(),this._paint()}get duration(){return this.seconds||NaN}get paused(){return!this._wish}get ended(){return this._over}get muted(){return c.owner===this&&this._feed?c.video.muted:this._mute}set muted(t){this._mute=!!t,c.owner===this&&this._feed&&(c.video.muted=this._mute),this._paint()}get words(){return this._words||(this._words={...W})}set words(t){this._words={...W,...t},this._icon=this._saidAt=null,this._setMoments(this._given.moments),this._know(),this._paint()}_word(t,...e){let s=(this._words||W)[t];return typeof s=="function"?s(...e):s}get seconds(){let t=this._store&&this._store.index;return(t?t.seconds:this._given.seconds||this._scout&&this._scout.seconds)||(c.owner===this&&isFinite(c.video.duration)?c.video.duration:0)||0}get at(){return this._t}get state(){return this._state}_know(){let t=this._given,e=this._store&&this._store.index,s=this._scout||{},n=e?e.w:t.width||s.w,a=e?e.h:t.height||s.h;n&&a&&this._frame.style.setProperty("--_r",(n/a).toFixed(5));let r=t.first||e&&e.first&&this._store.beside(e.first),o=this._firstEl;r&&o.dataset.of!==r?(o.dataset.of=r,o.src=r,o.hidden=!1):r||(o.hidden=!0,o.removeAttribute("src"),delete o.dataset.of);let h=t.strip&&typeof t.strip=="object"?t.strip:e&&e.strip?{...e.strip,src:typeof t.strip=="string"?t.strip:this._store.beside(e.strip.src)}:s.strip;this._stripIs=h||null,this._strip.setAttribute("aria-label",this._word("place")),this._strip.setAttribute("aria-valuemax",Math.round(this.seconds)),this._moments.setAttribute("aria-label",this._word("moments")),t.label&&(this.setAttribute("role","group"),this.setAttribute("aria-label",t.label)),this._rests()&&(this._t=this._starts().t),this._place(!0),this.seconds&&!this._known&&(this._known=!0,this._tell("loadedmetadata"),this._tell("durationchange"))}_setMoments(t){this._list=t.map(e=>({...e,at:P(e&&e.at),...e&&e.to!=null&&{to:P(e.to)}})).filter(e=>isFinite(e.at)).sort((e,s)=>e.at-s.at),this._list.forEach((e,s)=>{let n=this._list[s+1];e._to=e.to||Math.min(n?Math.max(n.at,e.at+1):1/0,e.at+4)}),this._moments.hidden=!this._list.length,this._frame.style.setProperty("--_row",this._list.length?"56px":"0px"),this._lit=null,this._chips=this._list.map(e=>{let s=document.createElement("button"),n=document.createElement("b"),a=document.createElement("i");return s.className="moment",s.type="button",s.setAttribute("part","moment"),n.textContent=e.label,a.textContent=O(Math.round(e.at)),s.append(n,a),s}),this._moments.replaceChildren(...this._chips),this._rests()&&(this._t=this._starts().t),this._dots=this._list.map(()=>{let e=document.createElement("i");return e.className="mark",e.setAttribute("part","mark"),e}),this._marks.replaceChildren(...this._dots),this._place(!0)}connectedCallback(){for(let t of["moments","words","video","src","poster","muted","loop","autoplay","fill"])if(Object.prototype.hasOwnProperty.call(this,t)){let e=this[t];delete this[t],this[t]=e}this._size||=new ResizeObserver(()=>this._resized()),this._size.observe(this._film),H?H.observe(this):(this._seenBy(!0,1),nt()),this._toggleLook(),this._paint()}disconnectedCallback(){queueMicrotask(()=>{this.isConnected||(H&&H.unobserve(this),S.delete(this),this._size.disconnect(),this._near=!1,c.owner===this&&this.stop())})}_resized(){this._w=this._film.clientWidth,this._h=this._film.clientHeight,this._film.style.setProperty("--_w",this._w+"px"),this._draw(),this._place(!0),this._rests()&&this._lit&&this._bring(this._lit,!1,!0)}_seenBy(t,e){this._near=t,this.autoplay?S.set(this,t?e:0):S.delete(this),t&&(this._ready(),e>=.5&&this._eager()>1&&this._store&&this._store.ready().then(()=>{this._near&&!this._feed&&this.ahead(1)},()=>{}))}_eager(){let t=this.getAttribute("preload");return t==="none"||navigator.connection&&navigator.connection.saveData?0:t==="metadata"?1:2}_ready(){this._store&&!this._store.index&&this._store.ready().then(t=>{t===this._store&&(this._know(),this._strips(),this._paint())},t=>{this._firstOnly=!0,this._note("fault",{what:"index",why:t.message}),console.warn(`Flick: ${this._given.index} can't be read (${t.message}).`)}),this._scout&&this._scout.look(this._eager()),this._strips()}_strips(){let t=this._stripIs;if(this._scout&&t===this._scout.strip&&(this._sheet=this._scout.sheet),!t||this._sheet||this._sheetAsked===t.src)return this._draw();this._sheetAsked=t.src;let e=new Image;e.decoding="async",e.onload=()=>{this._sheetAsked===t.src&&(this._sheet=e,this._draw(),this._stillAt!=null&&this._still(this._stillAt))},e.onerror=()=>{this._sheetAsked===t.src&&(this._sheetAsked=null,setTimeout(()=>this._near&&this._strips(),4e3))},e.src=t.src}_scouted(){this._know(),this._strips(),this._still(this._stillAt??null),this._paint()}ahead(t=2,e){this._store&&(this._strips(),this._store.ready().then(s=>{s===this._store&&g.soon(s,t,e??this._t)},()=>{}))}static ahead(t,e=2,s){let n=_t(t);if(!n.index)return;let a=R.of(n);a.ready().then(()=>{g.soon(a,e,s??wt(n,n.moments).t),a.index.strip&&(new Image().src=a.beside(a.index.strip.src))},()=>{})}play(t){return this._play(t),new Promise(e=>{this._until.push(e),this._paint()})}_play(t,e=null){let s=this._over,n=b(t??(s?0:this._t),0,Math.max(0,(this.seconds||1/0)-.3));t==null&&this._rests()&&(e=this._starts().moment),this._wish=!0,this._over=!1,this._bad=null,this._clock={what:this._feed?"jump":"start",since:u()},c.owner!==this||!this._feed?this._begin(n,e):(t!=null||s)&&this._aimAt(n,e),this._run(),this._paint()}pause(){this._wish=this._byItself=!1,c.owner===this&&c.video.pause(),this._paint()}toggle(){this._wish&&!this._over?this._tapPause():this.play()}jump(t,{stay:e=!1,moment:s=null}={}){if(s=it(this._list,s),e&&!this._wish&&c.owner===this&&this._feed)return this._over=!1,this._clock={what:"jump",since:u()},this._aimAt(b(t,0,this.seconds-.05),s),this._paint();this._play(t,s)}go(t){let e=it(this._list,t)||t;e&&isFinite(e.at)&&this.jump(Math.max(0,e.at-this._runUp()),{moment:e})}stop(){let t=this._feed;c.owner===this&&(c.owner=null,c.video.pause()),t&&t.end(),g.front===this._store&&(g.front=null,g.sync(!0)),clearInterval(this._beating),this._beating=0,cancelAnimationFrame(this._raf),this._raf=0,this._reset(),this._still(null),this._place(),this._paint()}facts(){let t=this._store,e=c.owner===this?c.video:null;return{state:this._state,at:e&&!this._aim&&!this._drag?e.currentTime:this._t,seconds:this.seconds,kind:this._feed?this._feed.kind:null,here:this._here(),wish:this._wish,aim:this._aim&&{...this._aim,moment:this._aim.moment&&this._aim.moment.label},pieces:t&&t.index?t.at.map((s,n)=>+t.had(n).toFixed(2)):null,fed:this._feed&&this._feed.fed?[...this._feed.fed].sort((s,n)=>s-n):null,says:this._says.classList.contains("on")?this._says.firstElementChild.textContent:"",moment:this._lit&&this._lit.label,paused:e&&e.paused,ready:e&&e.readyState,seeking:e&&e.seeking,muted:e&&e.muted}}_begin(t,e){let s=c.take(this),n=this._given,a=this._store&&this._store.index;this._loose=!1,this._t=t,this._feed&&this._feed.end();let r=n.plain||a&&a.plain&&this._store.beside(a.plain),o=G&&this._store&&!this._firstOnly&&(!a||G.isTypeSupported(a.type));if(s.muted=this._mute=this._mute&&!(this._byItself&&c.loud),s.defaultMuted=!1,s.playbackRate=1,o){g.front=this._store,this._store.used=u();let h=this._feed=new tt(s,this._store,(f,l)=>{this._feed===h&&this._trouble(f,l)});h.runs=()=>this._wish&&!this._drag&&!this._over?[this._aim?this._aim.t:s.currentTime,this._enough()]:null,this._store.ready().then(f=>{this._feed===h&&(this._know(),this._strips(),h.want(this._drag?this._drag.t:this._aim?this._aim.t:this._t,!0))},()=>{})}else if(r)g.front&&(g.front=null),this._feed=new et(s,r);else return this._note("fault",{what:"nothing to play"}),this._gone(n.index?"its pieces are of no use here, and there is no ordinary file beside them (plain)":"it has no src");this._aimAt(t,e),this._beating||(this._beating=setInterval(()=>this._beat(),100))}_enough(){let t=this._aim;return t&&t.stall||this._stood&&u()-this._stood.over<8e3?2:t&&t.ready?.6:1.2}_memory(t){let e=this._store;return!!e&&!!e.index&&!!e.here[e.piece(t)]}_aimAt(t,e=null){let s=c.video,n=this._feed.has(t,.1);this._aim={t,moment:e,since:u(),here:n,first:!s.readyState,ready:this._memory(t)},this._t=t,this._moved=u(),this._lastTime=-1,this._nudged=this._turns=0,!n&&!(this._aim.first&&t<.2)?this._still(t):n&&this._soften(this._aim),this._feed.want(t,!0),s.readyState?s.seeking||Math.abs(s.currentTime-t)>.004?s.currentTime=t:this._aim.sought=u():this._later_t=t,this._look(),this._place(),this._raf||this._tick()}_soften(t){setTimeout(()=>{this._aim===t&&!this._drag&&this._still(t.t)},45)}_run(){let t=c.video,e=t&&c.owner===this&&t.play();e&&e.catch(s=>{if(!(c.owner!==this||!this._wish||s.name!=="NotAllowedError")){if(!t.muted)return t.muted=!0,this._note("fault",{what:"no sound without a tap"}),this._run();this._wish=!1,this._loose=!0,this._paint()}})}_allowed(){let t=c.video;this._wish&&c.owner===this&&(t.paused||t.muted&&!this._mute)&&(t.muted=this._mute,this._run())}_look(){let t=c.video;!t.requestVideoFrameCallback||this._looking||(this._looking=!0,t.requestVideoFrameCallback((e,s)=>{this._looking=!1,c.owner===this&&(this._shown(s.mediaTime),(this._aim||this._drag)&&this._look())}))}_shown(t){let e=c.video,s=this._aim;if(this._drag)return this._chased(t);s&&!s.stall&&!e.seeking&&e.readyState>=2&&t>s.t-.12&&t<s.t+4&&this._landed()}_landed(){let t=this._aim,e=this._clock;!t.stall&&!this._rests()&&this._tell("seeked"),this._aim=null,this._still(null),this._moved=u(),this._turns=0,this._faults=Math.max(0,this._faults-1),e&&!t.stall&&(this._note(e.what==="start"?"began":"jumped",{took:Math.round(u()-e.since),to:+t.t.toFixed(2),here:t.here,kind:this._feed.kind,kbit:Math.round(g.rate*8)}),this._clock=null),t.stall&&(this._stood={since:t.since,over:u()}),t.stall&&this._note("went on",{after:Math.round(u()-t.since),at:+t.t.toFixed(2),kbit:Math.round(g.rate*8)}),this._paint(),this._raf||this._tick()}_tapPause(){this.pause(),this._pulse.innerHTML=C("pause"),this._pulse.classList.remove("on"),this._pulse.offsetWidth,this._pulse.classList.add("on")}_lose(){let t=c.video;t.readyState>=2&&!this._aim?(this._t=t.currentTime,this._snap(t)):this._t>.2&&this._still(this._t),this._feed&&this._feed.end(),g.front===this._store&&(g.front=null),clearInterval(this._beating),this._beating=0,cancelAnimationFrame(this._raf),this._raf=0,this._feed=null,this._aim=null,this._drag=null,this._wish=!1,this._looking=!1,this._loose=!0,this._place(),this._paint()}_heard(t){let e=c.video;if(t==="loadedmetadata"&&this._later_t!=null){let s=this._later_t;this._later_t=null,Math.abs(e.currentTime-s)>.01&&(e.currentTime=s)}t==="loadedmetadata"&&!this.seconds&&this._place(!0),t==="loadedmetadata"&&this._scout&&this._scout.meet(e),t==="playing"&&(this._loose=!1),t==="volumechange"&&this._tell("volumechange"),t==="seeked"&&this._drag&&(this._look(),e.seeking||this._chased(e.currentTime)),(t==="seeked"||t==="loadeddata")&&this._aim&&(this._aim.sought=u()),t==="pause"&&this._wish&&!this._drag&&!e.ended&&!this._aim&&e.readyState>2&&c.owner===this&&(this._wish=!1,this._loose=!0),t==="ended"&&!this._drag&&this._end(),t==="error"&&e.error&&this._feed&&!this._feed.dead&&this._trouble("failed",{why:`the video itself: ${e.error.code} ${e.error.message||""}`}),t==="progress"&&this._feed&&this._feed.kind==="plain"&&this._place(!0),this._paint()}_end(){if(this._t=this.seconds||c.video.currentTime,this._over=!0,this._wish=!1,this._aim=null,this._place(),this._paint(),this.hasAttribute("loop"))return this.play(0);this._say("flick-end",{})}_came(t,e,s){let n=c.owner===this&&this._feed;if(t==="missed"){this._note("fault",{what:e<0?"index":"piece "+e,...s});let a=s.status&&s.status<500&&s.status!==408&&s.status!==429;if(n&&(a&&s.tries>1||s.size&&s.tries>2))return this._trouble("failed",{why:`piece ${e} ${s.why}`,final:!0})}n&&this._feed.pump(),!(t==="part"&&u()-(this._heardPart||0)<90)&&(this._heardPart=u(),this._place(!0),t!=="part"&&this._store.index&&this._say("flick-here",{here:this._here(),bytes:this._store.bytes(),of:this._store.all}))}_trouble(t,{why:e,final:s}={}){this._note("fault",{what:t,why:e});let n=this._drag?this._drag.t:this._aim?this._aim.t:c.video.currentTime||this._t,a=this._store&&this._store.index,r=this._given.plain||a&&a.plain;if(this._feed.kind==="plain")return this._gone(e);if(s||++this._faults>2){if(!r)return this._gone(e);this._firstOnly=!0}let o=this._drag;this._begin(n,this._aim&&this._aim.moment),this._drag=o,this._wish&&!o&&this._run(),this._paint()}_gone(t){this._bad="gone",console.warn(`Flick can't play ${this._given.index||this._given.plain||"a <flick-video>"}: ${t}`),this._paint()}_retry(){this._firstOnly=!1,this._faults=0,this._bad=null,this._feed&&this._feed.end(),this._feed=null,this._store&&(this._store.tries=[],this._store.wake&&this._store.wake()),g.hurry(),this.play(this._t)}_beat(){let t=c.video,e=this._feed;if(c.owner!==this||!e)return;e.held&&e.pump();let s=t.currentTime;if(Math.abs(s-this._lastTime)>.001&&(this._lastTime=s,this._moved=u(),this._aim&&this._aim.stall&&!t.seeking&&t.readyState>2&&s>this._aim.t+.12&&this._landed()),this._aim&&!this._aim.stall&&!this._drag&&!t.seeking&&t.readyState>=2){let{t:r,sought:o}=this._aim;(!t.paused&&s>r+.05&&s<r+4||o&&u()-o>(t.paused?120:800))&&this._landed()}let n=u()-this._moved,a=this._aim;if(n<=900&&(this._nudged=0),!this._drag&&!a&&!this._over&&e.kind==="pieces"&&this._store.index&&this._store.focus!==this._store.piece(s)&&e.want(s),this._wish&&!this._drag&&!this._over&&!document.hidden){let r=this.seconds&&s>this.seconds-.25;if(!a&&n>260&&r)return this._end();let o=this._stood&&u()-this._stood.over<1e3;if(!a&&n>(o?120:t.readyState<3||!e.has(s,.35)?260:600))this._aim={t:s,since:o?this._stood.since:this._moved,stall:!0},e.want(s,!0),this._paint();else if(n>900&&e.has(a?a.t:s,.3)){let h=++this._nudged,f=this._turns;if(h===1)this._note("fault",{what:"stood still",at:+s.toFixed(2),ready:t.readyState,seeking:t.seeking,paused:t.paused}),this._run();else if(h===8<<f){if(f>1)return this._trouble("stood still for good",{why:`ready ${t.readyState}`});this._turns++,this._nudged=0,this._moved=u(),t.currentTime=(a?a.t:s)+.03,this._run()}}}(a||this._drag||this._bad)&&this._paint()}_x(t){let e=this._film.getBoundingClientRect();return{x:t.clientX-e.left,y:t.clientY<e.top?e.top-t.clientY:t.clientY>e.bottom?t.clientY-e.bottom:0,w:e.width||1}}_down(t){if(t.button||this._drag||!this.seconds&&!this._given.seconds&&!this._store)return;try{this._strip.setPointerCapture(t.pointerId)}catch{}let{x:e,w:s}=this._x(t),n=b(e/s,0,1)*this.seconds;this._over=!1,this._bad=null,this._byItself=!1,this._drag={id:t.pointerId,x:e,pos:b(e,0,s),t:n,since:u(),seeks:0,spent:0},c.owner!==this||!this._feed?this._begin(n):c.video.pause(),this._aim=null,this._strip.classList.add("dragging"),this._to(n)}_move(t){let e=this._drag;if(!e||t.pointerId!==e.id)return;let{x:s,y:n,w:a}=this._x(t),r=n>150?.2:n>80?.45:1;e.pos=r===1&&!e.fine?b(s,0,a):b(e.pos+(s-e.x)*r,0,a),e.fine=r<1||e.fine&&Math.abs(e.pos-s)>6,e.x=s,this._to(e.pos/a*this.seconds)}_up(t,e){let s=this._drag;if(!s||t&&t.pointerId!==s.id)return;if(this._strip.classList.remove("dragging"),this._drag=null,clearTimeout(this._rest),s.seeks&&this._note("dragged",{ms:Math.round(u()-s.since),pictures:s.seeks,each:Math.round(s.spent/s.seeks)}),this._clock={what:"jump",since:u()},this._wish=!0,this._over=!1,c.owner!==this||!this._feed)return this._play(s.t);let n=Math.min(s.t,this.seconds-.3),a=c.video;this._aimAt(Math.abs(a.currentTime-n)<.02&&!a.seeking?a.currentTime:Math.max(0,n)),this._run(),this._paint()}_to(t){let e=this._drag;e.t=this._t=b(t,0,Math.max(0,this.seconds-.03)),this._place(),this._chase(),this._paint(),clearTimeout(this._rest),this._rest=setTimeout(()=>{this._drag===e&&this._feed&&!this._feed.has(e.t)&&this._feed.want(e.t,!0)},130)}_chase(){let t=this._drag,e=c.video,s=this._feed;if(!t||!s||c.owner!==this)return;if(!e.readyState||!s.has(t.t)){this._still(t.t),s.want(t.t),t.busy=0;return}if(t.slow&&Math.abs(e.currentTime-t.t)>.05&&this._still(t.t),t.busy&&u()-t.busy<400)return;if(Math.abs(e.currentTime-t.t)<.008){e.seeking||this._still(null);return}let n=t.busy=u();t.asked=t.t,this._look(),e.currentTime=t.t,setTimeout(()=>{this._drag===t&&t.busy===n&&(t.slow=!0,this._still(t.t))},90)}_chased(t){let e=this._drag;if(!(e.busy&&(t<e.asked-.15||t>e.asked+.05))){if(e.busy){let s=u()-e.busy;e.seeks++,e.spent+=s,e.busy=0,s<45&&(e.slow=!1)}this._feed.has(e.t)&&(!e.slow||Math.abs(c.video.currentTime-e.t)<.05)&&this._still(null),this._chase()}}_key(t){let e={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1,PageUp:5,PageDown:-5}[t.key],s=this.seconds,n=null;if(e?n=this._t+e*(t.shiftKey?.1:1):t.key==="Home"?n=0:t.key==="End"&&(n=s-.5),n==null){(t.key===" "||t.key==="Enter")&&(t.preventDefault(),t.stopPropagation(),this.toggle());return}if(t.preventDefault(),t.stopPropagation(),c.owner!==this||!this._feed)return this._begin(b(n,0,s)),this._paint();this.jump(b(n,0,Math.max(0,s-.05)),{stay:!0})}_draw(){let t=this._stripIs,e=this._sheet,s=this._filmCanvas,n=this._w,a=this._h;if(!t||!e||!n||!a)return;let r=t.have&&t.have.filter(Boolean).length,o=[n,a,t.src,devicePixelRatio,r].join();if(this._drawn===o)return;this._drawn=o;let h=Math.min(3,devicePixelRatio||1),f=Math.min(t.w/t.h,.8),l=Math.max(1,Math.round(n/(a*f))),d=n/l,p=s.getContext("2d");s.width=Math.round(n*h),s.height=Math.round(a*h),p.imageSmoothingQuality="high";for(let w=0;w<l;w++){let k=b(Math.floor((w+.5)/l*t.n),0,t.n-1),E=k%t.across*t.w,q=Math.floor(k/t.across)*t.h,N=Math.min(t.w,t.h*d/a),ut=Math.min(t.h,t.w*a/d);t.have&&!t.have[k]||p.drawImage(e,E+(t.w-N)/2,q+(t.h-ut)/2,N,ut,Math.round(w*d*h),0,Math.ceil(d*h),s.height)}}_still(t){let e=this._stillEl,s=this._stripIs,n=this._sheet,a=e.getContext("2d");if(this._stillAt=t,t==null){let d=!this._given.first&&this._scout&&this._scout.first,p=!!d&&this._rests()&&this._t===this._scout.at;return p&&(e.width=d.width,e.height=d.height,a.drawImage(d,0,0)),e.classList.toggle("sharp",p),void e.classList.toggle("on",p)}if(!s||!n)return;let r=b(t/this.seconds*s.n-.5,0,s.n-1),o=d=>d<s.n&&(!s.have||s.have[d]),h=Math.floor(r),f=r-h;if((!o(h)||!o(h+1))&&(h=o(h)?h:h+1,f=0),!o(h))return void e.classList.remove("on");(e.width!==s.w||e.height!==s.h)&&(e.width=s.w,e.height=s.h);let l=(d,p)=>{a.globalAlpha=p,a.drawImage(n,d%s.across*s.w,Math.floor(d/s.across)*s.h,s.w,s.h,0,0,s.w,s.h)};l(h,1),f>.02&&l(h+1,f),e.classList.remove("sharp"),e.classList.add("on")}_snap(t){try{let e=this._stillEl,s=Math.min(1,720/t.videoWidth);e.width=t.videoWidth*s,e.height=t.videoHeight*s,e.getContext("2d").drawImage(t,0,0,e.width,e.height),e.classList.add("on","sharp"),this._stillAt=null}catch{}}_here(){let t=this._store;if(t&&t.index&&(!this._feed||this._feed.kind==="pieces"))return t.bytes()/t.all;if(c.owner!==this||!this.seconds)return 0;let e=0,s=c.video.buffered;for(let n=0;n<s.length;n++)e+=s.end(n)-s.start(n);return b(e/this.seconds,0,1)}_place(t){let e=this.seconds,s=this._w;if(!e||!s)return;let n=b(this._t/e,0,1)*s;if(this._head.style.transform=`translateX(${n.toFixed(2)}px)`,this._t!==this._timedAt&&u()-(this._timed||0)>240&&(this._timed=u(),this._timedAt=this._t,this._tell("timeupdate")),this._drag){let h=this._momentAt(this._t),f=O(this._t)+(h?` ${h.label}`:"");this._time.textContent!==f&&(this._time.textContent=f,this._timeW=this._time.offsetWidth),this._time.style.transform=`translateX(${b(n-this._timeW/2,-4,s-this._timeW+4).toFixed(1)}px)`}if(!t)return;this._dots.forEach((h,f)=>{h.style.left=`${(b(this._list[f].at/e,0,1)*100).toFixed(2)}%`});let a=this._veils||[],r=new Set,o=e/400;this._veils=this._missing(e).map(([h,f])=>{let l=a.find(d=>!r.has(d)&&(Math.abs(d.b-f)<o||Math.abs(d.a-h)<o));return l?r.add(l):(l={el:document.createElement("i")},l.el.className="veil",this._film.append(l.el)),(l.a!==h||l.b!==f)&&(l.a=h,l.b=f,l.el.style.left=`${(h/e*100).toFixed(2)}%`,l.el.style.width=`${((f-h)/e*100).toFixed(2)}%`),l.el.classList.toggle("calm",!this._feed||this._bad==="gone"),l}),a.forEach(h=>{r.has(h)||h.el.remove()})}_missing(t){let e=[],s=this._store,n=(a,r)=>{let o=e[e.length-1];o&&a-o[1]<t/200?o[1]=r:r-a>.02&&e.push([a,r])};if(!this._feed)return e;if(this._feed.kind==="pieces"){if(!s.index)return[[0,t]];let a=s.focus;for(;a<s.at.length&&s.here[a];)a++;s.at.forEach((r,o)=>{s.here[o]||n(o===a?r+s.had(o)*(s.ends(o)-r):r,s.ends(o))})}else{let a=c.video.buffered,r=0;for(let o=0;o<a.length;o++)n(r,a.start(o)),r=a.end(o);r<t-.15&&n(r,t)}return e.slice(0,12)}_momentAt(t){let e=null;for(let s of this._list)t>=s.at-.05&&t<s._to&&(e=s);return e}_tick(){cancelAnimationFrame(this._raf),this._raf=0,!(c.owner!==this||this._drag||!this._feed)&&(this._aim||(this._t=c.video.currentTime,this._place(),this._light(),this._scout&&this._scout.pass(c.video)),(this._wish||this._aim)&&(this._raf=requestAnimationFrame(()=>this._tick())))}_light(){let t=this._aim&&this._aim.moment,e=this._went,s=this._t;t?this._went=t:e&&(this._drag||s>=e.at||s<e.at-3)&&(this._went=null);let n=this._rests(),a=n?this._starts().moment:t||this._went||this._momentAt(s),r=!!t;if(!n&&a!==this._told&&(this._told=a,a&&this._say("flick-moment",{moment:{at:a.at,to:a.to,label:a.label}})),a===this._lit&&r===this._litBusy)return;let o=this._lit;this._lit=a,this._litBusy=r,this._chips.forEach((h,f)=>{let l=this._list[f]===a;h.classList.toggle("on",l),h.classList.toggle("busy",l&&r),l?h.setAttribute("aria-current","true"):h.removeAttribute("aria-current"),this._dots[f].classList.toggle("on",l)}),a&&a!==o&&this._bring(a,!!t,n)}_bring(t,e,s){let n=this._chips[this._list.indexOf(t)],a=this._moments,r=a.clientWidth;if(!n||a.scrollWidth<=r)return;let o=n.offsetLeft,h=o+n.offsetWidth,f=a.scrollLeft,l=e?o<f+12?o-40:h>f+r-12?h-r+40:null:o-(r-n.offsetWidth)/2;l!=null&&a.scrollTo({left:l,behavior:s||At()?"auto":"smooth"})}_toggleLook(){let t=this._wish&&!this._over?"pause":this._over?"again":"play";this._icon!==t&&(this._icon=t,this._toggle.innerHTML=C(t),this._toggle.setAttribute("aria-label",this._word(t)),this._big.innerHTML=C(this._over?"again":"play"),this._big.setAttribute("aria-label",this._word(this._over?"again":"play")))}_ears(){let t=c.video,e=this._store&&this._store.index,s=c.owner===this&&!!this._feed&&this._wish&&!this._drag&&t.muted,n=e?/mp4a|opus/i.test(e.type):t&&(t.audioTracks?t.audioTracks.length:t.webkitAudioDecodedByteCount)!==0;this._ear.hidden!==!(s&&n)&&(this._ear.hidden=!(s&&n),this._ear.lastElementChild.textContent=this._word("sound"))}_paint(){let t=this._aim,e=t?u()-t.since:0,s=this._bad?"trouble":this._drag?"drag":this._over?"end":this._rests()?"rest":t&&(!t.here||e>120)?"wait":this._wish?"play":"pause";this._toggleLook(),this._light(),this._ears(),this._big.classList.toggle("off",!(s==="rest"||s==="end"||this._loose&&!this._wish));let n=!!t&&e>90,a=this._frame;n!==a.hasAttribute("data-busy")&&a.toggleAttribute("data-busy",n);let r="",o=!1;if(this._bad==="gone")r=this._word("gone"),o=!0;else if(n&&e>Xt){let d=this._store,p=this._feed&&this._feed.kind==="pieces"&&d;this._feed.has(t.t,t.stall?.5:.1)||t.here?r=t.stall||t.t<.3?"":this._word("going",O(t.moment?Math.round(t.moment.at):t.t)):e>25e3&&(!p||d.quiet>3)?(r=this._word("gone"),o=!0):e>5e3&&(!p||d.quiet>0||!d.bytes())?r=this._word("weak"):r=this._word("getting",this._percent(t))}let h=this._says;r&&h.firstElementChild.textContent!==r&&(h.firstElementChild.textContent=r),h.classList.toggle("on",!!r),h.classList.toggle("can",o),h.lastElementChild.hidden===o&&(h.lastElementChild.hidden=!o,h.lastElementChild.textContent=this._word("retry"));let f=o?r:n&&e>1500?this._word("getting",null):"";this._sr.textContent!==f&&(this._sr.textContent=f);let l=Math.round(this._t);if(l!==this._saidAt||s!==this._state){this._saidAt=l;let d=this._momentAt(this._t);this._strip.setAttribute("aria-valuenow",l),this._strip.setAttribute("aria-valuetext",this._word("at",O(this._t),O(this.seconds),d&&d.label))}if(this._wish!==this._wished&&(this._wished=this._wish,this._tell(this._wish?"play":"pause")),s!==this._state){this._state=s,this.dataset.state=s,this._place(!0),this._say("flick-state",{state:s,at:this._t});let d={play:"playing",wait:"waiting",drag:"seeking",end:"ended",trouble:"error"}[s];d&&this._tell(d)}if(s!=="wait"&&this._until.length)for(let d of this._until.splice(0))d()}_percent(t){let e=this._store;if(!this._feed||this._feed.kind!=="pieces")return null;if(!e.index)return 0;let s=t.stall?Math.min(xt(c.video.buffered,t.t)+.07,e.index.seconds-.01):t.t,{lack:n,have:a}=e.lacks(s,this._wish?this._enough():0,this._wish?this._feed.least(s):0);return t.most=Math.max(t.most||0,Math.min(99,Math.round(100*a/(a+n))))}_tell(t){this.dispatchEvent(new Event(t))}_say(t,e){this.dispatchEvent(new CustomEvent(t,{detail:e,bubbles:!0,composed:!0}))}_note(t,e){this._say("flick-note",{what:t,...e})}};m(F,"observedAttributes","src plain poster first strip width height seconds moments start label muted".split(" ")),m(F,"words",W);var L=F;for(let i of["autoplay","loop","fill"])Object.defineProperty(L.prototype,i,{get(){return this.hasAttribute(i)},set(t){this.toggleAttribute(i,!!t)},configurable:!0,enumerable:!0});Object.assign(L,{line:g,Store:R});var Et=z&&customElements.get("flick-video")||L,ne=Et.words;z&&Et===L&&(customElements.define("flick-video",L),addEventListener("online",()=>g.hurry()),document.addEventListener("visibilitychange",()=>{let i=c.owner,t=c.video;if(i){if(document.hidden){i._wish&&(i._wish=!1,i._loose=!0,t.pause(),i._paint());return}g.hurry(),nt(),i._feed&&(i._feed.check(),t.error||i._feed.source&&i._feed.source.readyState==="closed"?i._trouble("came back to nothing",{}):t.paused&&!i._drag&&t.readyState&&(t.currentTime=t.currentTime+.001))}}));var _={seconds:22.375,to:12.9,line:"4000-250",engine:"webkit",last:4800,step:80,w:270,h:480,own:{ms:3647,first:2819,came:[[[306,.079],[378,.249]],[[312,7.106],[684,7.304],[1132,8.793],[1380,8.974],[1905,10.744],[2302,11.665],[2412,11.748],[3175,14.209],[4303,17.138],[4678,18.377],[4800,18.467]],[[634,11.633],[1597,11.736],[2284,12.071]]],stood:[[2819,12.875],[3647,12.917],[4780,14.042]],keys:[0,2.875,4.958,6.875,8.833,11.667,18.375],across:10,show:[0,1,1,1,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,3,3,3,3,3,3,3,3,3,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18]},flick:{ms:954,first:923,came:[[[273,12],[798,13]],[[726,13],[1302,14]],[[1220,14],[1828,15]],[[1734,15],[2393,16]],[[2288,16],[2962,17]],[[2851,17],[3508,18]],[[3415,18],[4052,19]],[[3942,19],[4525,20]],[[4419,20],[4794,20.706]]],stood:[[923,12.875],[4789,16.75]],keys:[0,.5,1,1.5,2,2.5,3,3.5,4,4.5,5,5.5,6,6.5,7,7.5,8,8.5,9,9.5,10,10.5,11,11.5,12,12.5,13,13.5,14,14.5,15,15.5,16,16.5,17,17.5,18,18.5,19,19.5,20,20.5,21,21.5,22],across:10,show:[0,0,1,1,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57]}};var v=(i,t=document)=>t.querySelector(i),It=(i,t=document)=>[...t.querySelectorAll(i)],jt=(i,t,e)=>Math.min(e,Math.max(t,i)),y=(i,t,e={},s={})=>{let n=i.appendChild(document.createElement(t));return Object.assign(n,e),Object.assign(n.style,s),n},$t=260,j=["own","flick"],$=i=>`${(i/_.seconds*100).toFixed(2)}%`,ot=i=>(i*$t/1e3).toFixed(1),D=Math.max(..._.own.keys.filter(i=>i<=_.to)),lt=v("#recorder"),Yt={own:[[0,"Black"],[_.own.first,"A picture that stands still"],[_.own.ms,`It moves, after ${(_.own.ms/1e3).toFixed(1)} s`]],flick:[[0,"A soft picture, while second 12 is on its way"],[_.flick.ms,`It moves, after ${(_.flick.ms/1e3).toFixed(2)} s`]]},ht=(i,t)=>{let e=i.findIndex(a=>a[0]>=t);if(e<0||!e&&i[0][0]>t)return null;let[s,n=s]=[i[e],i[e-1]];return n[1]+(s[1]-n[1])*(t-n[0])/(s[0]-n[0]||1)},Gt=(i,t)=>i.flatMap((e,s)=>{let n=i[s-1];return n&&n[1]<t&&e[1]>t?[[n[0]+(e[0]-n[0])*(t-n[1])/(e[1]-n[1]),t],e]:[e]});for(let i of j){let t=v(`.sheet.${i} svg`),e=(r,[o,h],[f,l])=>{let d=document.createElementNS("http://www.w3.org/2000/svg","line");for(let[p,w]of Object.entries({x1:$(h),y1:ot(o),x2:$(l),y2:ot(f),class:r}))d.setAttribute(p,w);t.append(d)},s=(r,o)=>r.forEach((h,f)=>f&&e(o(r[f-1],h),r[f-1],h)),n=_[i].came.map(r=>i==="own"?Gt(r,D):r),a=(r,o)=>i==="own"&&o[1]<=D+.01;e("to",[0,_.to],[_.last,_.to]),n.forEach(r=>{s(r,(o,h)=>a(o,h)?"waste":"came"),r.forEach((o,h)=>h&&a(r[h-1],o)&&e("waste r",r[h-1],o))}),s(_[i].stood,()=>"stood")}for(let i=500;i<_.last;i+=500)y(v(".sheet.own"),"span",{className:"time",textContent:`${i/1e3} s`},{top:`${ot(i)}px`});var M=Object.fromEntries(j.map(i=>{let t=v(`.machine.${i}`);return[i,{say:v(".state",t),screen:v(".screen",t),axis:v(".axis",t),sheet:new Image,shown:-1}]})),A=Object.assign(new Image,{n:22,w:102,h:180}),V=-1;function Kt(i,t){let{screen:e,sheet:s}=M[i],{show:n,across:a}=_[i],r=n[jt(Math.floor(t/_.step),0,n.length-1)];!s.naturalWidth||M[i].shown===r||(M[i].shown=r,e.getContext("2d").drawImage(s,r%a*_.w,Math.floor(r/a)*_.h,_.w,_.h,0,0,_.w,_.h))}function Qt(i,t){let e=M[i].axis,s=e.getContext("2d"),{width:n,height:a}=e;if(!A.naturalWidth||!n)return;let r=Math.max(4,Math.round(n/(a*.62))),o=n/r,h=Math.min(A.h,A.w*a/o),f=d=>d/_.seconds*n,l=()=>{for(let d=0;d<r;d++){let p=Math.floor((d+.5)/r*A.n)*A.w;s.drawImage(A,p,(A.h-h)*.62,A.w,h,d*o,0,o+.5,a)}};s.clearRect(0,0,n,a),s.globalAlpha=.28,l(),s.globalAlpha=1,s.save(),s.beginPath();for(let d of _[i].came){if(d[0][0]>t)continue;let p=ht(d,t)??d[d.length-1][1];s.rect(f(d[0][1]),0,f(p)-f(d[0][1]),a)}s.clip(),l(),s.restore(),s.fillStyle="#fff",s.fillRect(f(_.to)-a/40,0,a/20,a)}function Ot(i){if(i=jt(i,0,_.last),i!==V){V=i;for(let t of j){let{say:e}=M[t],[s,n]=Yt[t].filter(([a])=>a<=i).pop();e.textContent!==n&&(e.textContent=n,e.classList.toggle("on",s===_[t].ms)),Kt(t,i),Qt(t,i)}v("#clock").textContent=`${(i/1e3).toFixed(2)} s`;for(let t of j){let e=_[t].came.map(a=>[ht(a,i),!1]).filter(([a])=>a!==null),s=ht(_[t].stood,i),n=M[t].pens;s!==null&&e.push([s,!0]),n.forEach((a,r)=>{a.hidden=!e[r],e[r]&&([a.style.left,a.className]=[$(e[r][0]),e[r][1]?"ink":""])})}}}for(let i of j)M[i].pens=[0,1,2,3].map(()=>y(v(`.now .${i}`),"i",{hidden:!0}));var Ft=matchMedia("(prefers-reduced-motion: reduce)"),Lt=()=>!Ft.matches&&CSS.supports("overflow","clip"),Zt=v(".sheet.own"),te=v(".now"),Pt=()=>Ot((te.getBoundingClientRect().top-Zt.getBoundingClientRect().top)/$t*1e3),at=0,ee=()=>{!at&&lt.classList.contains("live")&&(at=requestAnimationFrame(()=>{at=0,Pt()}))},X=()=>{let i=Math.min(3,devicePixelRatio||1);for(let t of j){let{axis:e}=M[t],s=Math.round(e.clientWidth*i);e.width!==s&&([e.width,e.height]=[s,Math.round(e.clientHeight*i)])}lt.classList.toggle("live",Lt()),V=-1,Lt()?Pt():Ot(_.flick.ms+20)};new IntersectionObserver((i,t)=>{if(i.some(e=>e.isIntersecting)){t.disconnect();for(let[e,s]of[[A,"clips/sea/strip.jpg"],[M.own.sheet,"recording/own.jpg"],[M.flick.sheet,"recording/flick.jpg"]])e.onload=()=>{V=-1,X()},e.src=s}},{rootMargin:"1200px 0px"}).observe(lt);addEventListener("scroll",ee,{passive:!0});addEventListener("resize",X);Ft.addEventListener("change",X);X();var T=i=>({left:$(i)});{let i=v("#ordinary"),t=v("#pieces");y(i,"u",{},{...T(D),width:$(_.to-D)}),_.own.keys.forEach(s=>y(i,"i",{},T(s)));let e=Math.floor(_.to);y(t,"u",{},{...T(e),width:$(1)}),_.flick.keys.forEach(s=>y(t,"i",{},T(s)));for(let s=1;s<_.seconds;s++)y(t,"s",{},T(s));for(let s of[i,t])y(s,"em",{},T(_.to))}var Ct=v("#told"),St=i=>`${(i/1e3).toFixed(2)} s`,Tt="";v("#try").addEventListener("flick-note",({detail:i})=>{if(i.what!=="began"&&i.what!=="jumped")return;let t=(Ct.textContent="")||document.createElement("b");t.textContent=St(i.took),i.what==="began"&&(Tt=St(i.took)),Ct.append(i.what==="began"?"On your connection it took ":i.here?"That part was here already: ":"That part had to be fetched: ",t,i.what==="began"?" from the tap until it moved. Now try a button under the strip.":` from the tap until it moved. The start took ${Tt}.`)});var Rt={HTML:`<!-- in the page -->
<script type="module" src="https://cdn.jsdelivr.net/gh/pxlshpr/Flick@1/flick.min.js"><\/script>

<flick-video src="film/" moments="0:14 the candles | 0:21 a kiss"></flick-video>`,"React and Next.js":`// npm install github:pxlshpr/Flick
import { Flick } from 'flick-video/react';

<Flick src="/film/" moments={[{ at: 14, label: 'the candles' }]} onEnded={next} />`,Vue:`<!-- npm install github:pxlshpr/Flick
     vite.config.js: vue({ template: { compilerOptions: { isCustomElement: tag => tag === 'flick-video' } } }) -->
<script setup>
import 'flick-video';
<\/script>

<template>
  <flick-video src="/film/" moments="0:14 the candles | 0:21 a kiss" @ended="next" />
</template>`,Svelte:`<!-- npm install github:pxlshpr/Flick -->
<script>
  import 'flick-video';
<\/script>

<flick-video src="/film/" moments="0:14 the candles | 0:21 a kiss" onended={next}></flick-video>`,JavaScript:`import 'flick-video'; // npm install github:pxlshpr/Flick

const film = document.querySelector('flick-video');
film.play(14);              // from 0:14; call it inside a tap, and it has sound
film.pause();
film.addEventListener('ended', () => next.ahead());   // fetch the start of another one`},dt=v(".tabs"),rt=v("#panel"),ct=(i,t)=>{It("button",dt).forEach(e=>{let s=e.textContent===i;e.setAttribute("aria-selected",s),e.tabIndex=s?0:-1,s&&t&&e.focus()}),v("code",rt).textContent=Rt[i],v("pre",rt).scrollLeft=0,rt.setAttribute("aria-label",i)},I=Object.keys(Rt);for(let i of I){let t=y(dt,"button",{type:"button",textContent:i,onclick:()=>ct(i)});t.setAttribute("role","tab"),t.setAttribute("aria-controls","panel")}dt.addEventListener("keydown",i=>{let t={ArrowRight:1,ArrowLeft:-1}[i.key];if(!t)return;i.preventDefault();let e=I.indexOf(document.activeElement.textContent);ct(I[(e+t+I.length)%I.length],!0)});ct(I[0]);for(let i of It(".copy")){let t=i.textContent;i.addEventListener("click",async()=>{let e=(i.closest(".codebox")?v("code",i.closest(".codebox")):v("#prompt")).textContent,s=!0;try{await navigator.clipboard.writeText(e)}catch{let n=y(document.body,"textarea",{value:e},{position:"fixed",opacity:0,top:0});n.select(),s=document.execCommand("copy"),n.remove()}i.textContent=s?"Copied":"Select it and copy",setTimeout(()=>i.textContent=t,1800)})}var zt=matchMedia("(prefers-color-scheme: dark)"),se=y(document.body,"i",{className:"white"}),ft=()=>{let[i=255,t=255,e=255]=(getComputedStyle(se).backgroundColor.match(/[\d.]+/g)||[]).map(Number);document.documentElement.classList.toggle("dark",zt.matches||i+t+e<384)};ft();zt.addEventListener("change",ft);for(let i of[100,500,1500,4e3])setTimeout(ft,i);
