const M=typeof window<"u"&&typeof document<"u",c=()=>performance.now(),m=(n,t,e)=>Math.min(e,Math.max(t,n)),A=n=>`${Math.floor(Math.max(0,n)/60)}:${String(Math.floor(Math.max(0,n)%60)).padStart(2,"0")}`,z=n=>new Promise(t=>setTimeout(t,n)),O=M?self.ManagedMediaSource||self.MediaSource:null,E=n=>String(n).split(":").reduce((t,e)=>t*60+ +e,0),st=n=>{const t=new URL(n,document.baseURI);return t.pathname.endsWith("/")&&(t.pathname+="index.json"),t.pathname.endsWith(".json")?{index:t.href}:{plain:t.href}},F=n=>{if(typeof n!="string")return Array.isArray(n)?n:[];if(/^\s*\[/.test(n))try{return JSON.parse(n)}catch(t){return console.warn(`Flick: the moments can't be read. ${t.message}`),[]}return n.split(/[|\n]/).map(t=>/^\s*([\d:.]+)(?:\s*[-–]\s*([\d:.]+))?\s+(.+?)\s*$/.exec(t)).filter(Boolean).map(([,t,e,s])=>({at:E(t),...e&&{to:E(e)},label:s}))},H=({src:n,poster:t,moments:e,...s})=>{const i={...n&&st(n),...t&&{first:t},moments:F(e)};for(const a in s)s[a]!=null&&(i[a]=s[a]);return i},I={play:"Play",pause:"Pause",again:"Play again",place:"Place in the video",moments:"Moments in the video",video:"Video",getting:n=>n==null?"Getting the video":`Getting the video, ${n}%`,going:n=>`Going to ${n}`,weak:"Weak connection. Still trying.",gone:"The video isn't coming through.",retry:"Try again",sound:"Tap for sound",at:(n,t,e)=>`${n} of ${t}${e?`, ${e}`:""}`},D=4,R=2500,q=[5e3,7e3,1e4,15e3],S=[200,600,1300,2500],V=100,X=50,G=30,it=8,J=9e7,_={running:new Set,stores:new Map,front:null,ahead:[],timer:0,pulse:0,reply:250,rate:500,sure:!1,least:0,lately:[],last:-1e9,fetch:(n,t)=>fetch(n,t),*wanted(){const n=this.front,t=[];if(!(n&&!n.index)){if(n)for(const e of n.order())e>=n.focus&&n.at[e]<n.at[n.focus]+it?yield[n,e]:t.push([n,e]);for(const e of this.ahead)if(e!==n&&e.index)for(const s of e.first)e.here[s]||(yield[e,s]);yield*t}},soon(n,t,e){const s=n.piece(e);n.first=n.at.map((i,a)=>a).slice(s,s+t),this.ahead=[n,...this.ahead.filter(i=>i!==n)].slice(0,6),this.sync()},sync(n){if(n&&this.running.size){const i=[];for(const[a,h]of this.wanted())if(i.push(a.jobs.get(h)),i.length===2)break;for(const a of[...this.running])!i.includes(a)&&a.of-a.had>12e3&&this.drop(a)}clearTimeout(this.timer);const t=this.awaited(),e=c()-this.last>R;let s=1/0;for(const[i,a]of this.wanted()){if(i.jobs.has(a))continue;const h=(i.again[a]||0)-c(),r=this.until()-c()-this.reply*1.15;if(this.running.size>=(t?2:D)||t&&(e||!this.sure))break;if(this.running.size&&r>2){s=Math.min(s,r);break}if(h>0){s=Math.min(s,h);continue}this.get(i,a)}s<1/0&&(this.timer=setTimeout(()=>this.sync(),m(s,4,6e4))),this.running.size&&!this.pulse&&(this.pulse=setInterval(()=>this.look(),500))},awaited(){const n=this.front;if(!n||!n.index)return!1;let t=n.focus;for(;t<n.at.length&&n.here[t];)t++;return t<n.at.length&&n.at[t]<n.at[n.focus]+2&&n.jobs.has(t)},until(){const n=this.pace();let t=c();for(const e of this.running)t=Math.max(t,e.had?0:e.born+this.reply)+(e.of-e.had)/n;return t},midway(n){for(const t of this.running)if(t!==n&&t.had&&t.had<t.of)return!0;return!1},heard(n,t){const e=c(),s=e-this.last,i=t.had>n||this.midway(t),a=this.lately;if(this.last=e,s>(i?900:R)&&(a.length=0,this.sure=!1,this.least=0),this.least=Math.max(this.least,t.had/(e-t.born+1)),s>(i?900:120))return;a.push([s,n]);let h=0,r=0;for(const[o,f]of a)h+=o,r+=f;for(;a.length>1&&h-a[0][0]>500;){const[o,f]=a.shift();h-=o,r-=f}(h>60||r>6e4)&&(this.rate=m(r/Math.max(h,60),20,2e4),this.sure=!0)},silence(){let n=0;for(const[t]of this.lately)t>120&&(n=Math.max(n,t));return Math.min(n,500)},pace(){const n=c()-this.last;if(n<120||!this.midway())return this.rate;let t=n,e=0;for(const[s,i]of this.lately)t+=s,e+=i;return m(e/t,8,this.rate)},careful(){return .85*(c()-this.last>R?this.rate/2:this.sure?this.pace():this.least)},look(){if(!this.running.size){clearInterval(this.pulse),this.pulse=0;return}for(const n of[...this.running])c()-n.last>q[Math.min(q.length-1,n.store.tries[n.n]||0)]&&(n.quiet=!0,n.stop.abort())},drop(n){n.dropped=!0,n.store.jobs.delete(n.n),this.running.delete(n),n.stop.abort()},async get(n,t){const e={store:n,n:t,stop:new AbortController,parts:[],had:0,of:n.index.pieces.bytes[t],last:c(),born:c()};this.running.add(e),n.jobs.set(t,e);try{const s=await this.fetch(n.address(t),{signal:e.stop.signal,priority:this.running.size===1?"high":"auto",cache:n.tries[t]?"reload":"default",...n.how});if(!s.ok)throw Object.assign(new Error(`answered ${s.status}`),{status:s.status});if(e.last=c(),this.reply=m(Math.min(this.reply*.6+(e.last-e.born)*.4,this.reply*1.6),4,1500),s.body&&s.body.getReader)for(const i=s.body.getReader();;){const{done:a,value:h}=await i.read();if(a||e.dropped)break;e.parts.push(h),e.had+=h.length,e.last=c(),this.heard(h.length,e),n.tell("part",t),this.running.size<D&&this.sync()}else{const i=new Uint8Array(await s.arrayBuffer());e.parts.push(i),e.had=i.length}if(e.dropped)return;if(e.had!==e.of)throw Object.assign(new Error(`came with ${e.had} of ${e.of} bytes`),{size:!0});n.here[t]=Y(e.parts,e.had),n.tries[t]=0,n.quiet=0,n.took.push({bytes:e.had,ms:c()-e.born}),n.took.length>40&&n.took.shift()}catch(s){if(e.dropped)return;const i=n.tries[t]=(n.tries[t]||0)+1;n.quiet=(n.quiet||0)+1,n.again[t]=c()+S[Math.min(S.length,i)-1],n.tell("missed",t,{tries:i,status:s.status,size:s.size,why:e.quiet?"no answer":String(s.message||s)})}n.jobs.get(t)===e&&n.jobs.delete(t),this.running.delete(e),n.here[t]&&(n.tell("piece",t),this.tidy()),this.sync()},tidy(){let n=0;const t=s=>s.here.reduce((i,a)=>i+(a?a.length:0),0),e=[...this.stores.values()].filter(s=>s.index).sort((s,i)=>s.used-i.used);for(const s of e)n+=t(s);for(const s of e){if(n<=J)return;if(s!==this.front){n-=t(s),s.here=[],s.tell("gone");continue}for(const i of[...s.order(!0)].reverse()){if(n<=J)break;s.here[i]&&Math.abs(i-s.focus)>20&&(n-=s.here[i].length,s.here[i]=void 0)}}},hurry(){for(const n of this.stores.values())n.again=[],n.quiet=0;for(const n of[...this.running])c()-n.last>1200&&this.drop(n);this.sync()}},Y=(n,t)=>{if(n.length===1)return n[0];const e=new Uint8Array(t);let s=0;for(const i of n)e.set(i,s),s+=i.length;return e};class L{static of(t){const e=typeof t.index=="object",s=e?(t.base||"")+t.index.key:new URL(t.index,document.baseURI).href;let i=_.stores.get(s);return i||_.stores.set(s,i=new L(t,e?new URL(t.base||".",document.baseURI).href:s)),i.used=c(),i}constructor(t,e){Object.assign(this,{base:e,index:null,here:[],jobs:new Map,tries:[],again:[],first:[],focus:0,eyes:new Set,took:[],used:0,quiet:0,how:t.credentials?{credentials:t.credentials}:{}}),typeof t.index=="object"&&this.take(t.index)}take(t){if(t.flick!==1)throw new Error("made for another player");this.index=t,this.open=Uint8Array.from(atob(t.open),e=>e.charCodeAt(0)),this.at=t.pieces.at,this.all=t.pieces.bytes.reduce((e,s)=>e+s,0),this.long=t.seconds>V}ready(){return this.asked||=(async()=>{for(let t=0;!this.index;t++){const e=new AbortController,s=setTimeout(()=>e.abort(),q[Math.min(t,3)]);try{const i=await _.fetch(this.base,{signal:e.signal,...this.how});if(i.status===404||i.status===410||i.status===403)throw this.asked=null,Object.assign(new Error(`the index answered ${i.status}`),{final:!0});if(!i.ok)throw new Error(`the index answered ${i.status}`);this.take(await i.json()),this.quiet=0}catch(i){if(i.final)throw i;this.quiet++,this.tell("missed",-1,{tries:t+1,why:String(i.message||i)}),await Promise.race([z(S[Math.min(t,S.length-1)]),new Promise(a=>{this.wake=a})])}finally{clearTimeout(s)}}return this})()}beside(t){const e=new URL(t,this.base);return e.search||(e.search=new URL(this.base).search),e.href}address(t){return this.beside(this.index.pieces.name.replace("{n}",t))}tell(t,e,s){for(const i of[...this.eyes])i(t,e,s)}piece(t){let e=this.at.length-1;for(;e>0&&this.at[e]>t+5e-4;)e--;return e}ends(t){return t+1<this.at.length?this.at[t+1]:this.index.seconds}*order(t){const e=this.focus,s=this.at.length-1,i=a=>!this.long||t||this.at[a]<this.at[e]+X&&this.at[a]>this.at[e]-G;for(let a=e;a<=s&&i(a);a++)(t||!this.here[a])&&(yield a);for(let a=e-1;a>=0&&i(a);a--)(t||!this.here[a])&&(yield a)}since(t,e){if(this.here[t])return this.here[t].length>e?this.here[t].subarray(e):null;const s=this.jobs.get(t);if(!s||s.had<=e)return null;const i=[];let a=0,h=0;for(const r of s.parts){if(a+r.length>e){const o=r.subarray(Math.max(0,e-a));i.push(o),h+=o.length}a+=r.length}return Y(i,h)}lacks(t,e,s=0){const i=this.piece(t),a=_.careful(),h=a*_.silence();let r=0,o=0,f=0,l=0,u=!0,p=0;for(let g=i;g<this.at.length&&this.at[g]<t+4;g++){const w=this.index.pieces.bytes[g],b=this.had(g)*w,T=C=>w*m((C-this.at[g])/(this.ends(g)-this.at[g]),0,1);p+=Math.max(g===i&&!b?1:0,T(t+s)-b),r+=w-b,f+=Math.max(0,T(t+e)-b),r&&(o=Math.max(o,r+h-(this.ends(g)-t)*1e3*a)),u&&(l+=b),u&&=b===w}return{lack:Math.max(p,Math.min(o,f)),have:l}}had(t){return this.here[t]?1:this.jobs.has(t)?this.jobs.get(t).had/this.jobs.get(t).of:0}bytes(){let t=0;return this.at.forEach((e,s)=>{t+=this.here[s]?this.here[s].length:this.jobs.has(s)?this.jobs.get(s).had:0}),t}whole(){return this.at.every((t,e)=>this.here[e])}}const K=(n,t)=>{for(let e=0;e<n.length;e++)if(n.start(e)<=t+.06&&n.end(e)>=t)return n.end(e);return t},U=(n,t,e)=>{for(let s=0;s<n.length;s++)if(n.start(s)<=t+.06&&n.end(s)>=e-.06)return!0;return!1};class nt{kind="pieces";fed=new Set;half=null;t=0;dead=!1;buffer=null;begun=!1;held=!1;runs=()=>null;constructor(t,e,s){this.video=t,this.store=e,this.tell=s,this.source=new O,self.ManagedMediaSource&&(t.disableRemotePlayback=!0);const i=URL.createObjectURL(this.source),a=new Promise(h=>this.source.addEventListener("sourceopen",h,{once:!0}));t.src=i,Promise.all([a,e.ready()]).then(()=>{if(URL.revokeObjectURL(i),this.dead)return;const h=this.buffer=this.source.addSourceBuffer(e.index.type);h.addEventListener("updateend",()=>this.pump()),h.addEventListener("error",()=>this.fail("a piece was refused")),h.addEventListener("bufferedchange",r=>{r.removedRanges&&r.removedRanges.length&&this.check()}),this.pump()}).catch(h=>this.fail(String(h.message||h),h.final))}fail(t,e){this.dead||(this.dead=!0,this.tell("failed",{why:t,final:e}))}has(t,e=0){const s=this.video;return U(s.buffered,t,Math.min(t+e,(this.store.index?this.store.index.seconds:1/0)-.1))}want(t,e){this.t=t,this.store.index&&(this.store.focus=this.store.piece(t),_.sync(e),this.pump())}check(){if(!this.buffer||this.dead)return;const t=this.store,e=this.buffer.buffered;for(const s of[...this.fed])U(e,t.at[s]+.1,t.ends(s)-.15)||this.fed.delete(s);this.pump()}add(t){try{return this.buffer.appendBuffer(t),!0}catch(e){if(e.name!=="QuotaExceededError")return this.fail(`${e.name}: ${e.message}`),!1;const s=this.store,i=[...this.fed].filter(a=>s.at[a]<this.t-8||s.at[a]>this.t+25).sort((a,h)=>Math.abs(s.at[h]-this.t)-Math.abs(s.at[a]-this.t))[0];return i===void 0?this.full=c():(this.fed.delete(i),this.buffer.remove(s.at[i],s.ends(i))),!1}}holds(){const[t,e]=this.runs()||[],s=this.video,i=t==null?1:K(s.buffered,t)-t;return i>.15?!1:this.store.lacks(t,e,this.least(t,i)).lack>0}least(t,e=0){const s=this.video;return e<.03&&(t>.2||s.seeking||s.currentTime>.2)?.3:0}pump(){const{buffer:t,source:e,store:s}=this;if(this.dead||!t||t.updating)return;if(e.readyState==="closed")return this.fail("the phone closed it");if(!this.begun){this.begun=!0,this.add(s.open);return}if(this.full&&c()-this.full<1e3||(this.held=this.holds()))return;const i=s.piece(this.t),a=s.at.length-1,h=l=>!s.long||s.at[l]<this.t+X&&s.at[l]>this.t-G;let r=i;for(;r<=a&&this.fed.has(r);)r++;if(this.half){const l=this.half,u=s.since(l.n,l.at),p=r!==l.n&&r<=a&&(s.here[r]||s.had(r)>0),g=!u&&c()-l.last>700;if(p&&Math.abs(l.n-i)>1||g){try{t.abort()}catch{}this.half=null}else{if(!u)return;this.add(u)&&(l.at+=u.length,l.last=c(),l.at>=s.index.pieces.bytes[l.n]&&(this.fed.add(l.n),this.half=null));return}}if(r<=a&&h(r)){if(s.here[r]){this.add(s.here[r])&&this.fed.add(r);return}const l=s.since(r,0);if(l&&l.length>6e3&&s.at[r]-this.t<1.5){this.add(l)&&(l.length<s.index.pieces.bytes[r]?this.half={n:r,at:l.length,last:c()}:this.fed.add(r));return}}const o=e.readyState==="ended",f=s.at.map((l,u)=>u).filter(l=>s.here[l]&&!this.fed.has(l)&&h(l));if(f.length&&(!o||s.whole()||s.long)){const l=f.sort((u,p)=>Math.abs(u-i)-Math.abs(p-i))[0];this.add(s.here[l])&&this.fed.add(l);return}if(r>a&&!o)try{e.endOfStream()}catch{}}end(){if(this.dead==="over")return;this.dead="over";const t=this.video;t.removeAttribute("src");try{t.load()}catch{}}}class at{kind="plain";dead=!1;constructor(t,e){this.video=t,t.disableRemotePlayback=!1,t.src=e}has(t,e=0){return U(this.video.buffered,t,Math.min(t+e,(this.video.duration||1/0)-.1))}want(){}pump(){}check(){}end(){if(!this.dead){this.dead=!0,this.video.removeAttribute("src");try{this.video.load()}catch{}}}}const d={video:null,owner:null,take(n){if(!this.video){const t=this.video=document.createElement("video");t.playsInline=!0,t.setAttribute("playsinline",""),t.setAttribute("webkit-playsinline",""),t.preload="auto",t.controls=!1,t.tabIndex=-1,t.setAttribute("aria-hidden","true"),t.disablePictureInPicture=!0;for(const e of["play","playing","pause","ended","seeked","waiting","stalled","loadedmetadata","loadeddata","progress","error","volumechange","timeupdate"])t.addEventListener(e,()=>this.owner&&this.owner._heard(e))}if(this.owner!==n){const t=this.owner;this.owner=null,t&&t._lose(),this.owner=n,n._frame.insertBefore(this.video,n._stillEl)}return this.video}},rt=(n,t)=>{const e=document.createElement("canvas"),s=Math.min(1,t/n.videoWidth);return e.width=Math.round(n.videoWidth*s),e.height=Math.round(n.videoHeight*s),e.getContext("2d").drawImage(n,0,0,e.width,e.height),e};class v{static all=new Map;static queue=Promise.resolve();static of(t,e){return v.all.has(t)||v.all.set(t,new v(t,e)),v.all.get(t)}w=0;h=0;seconds=0;first=null;sheet=null;strip=null;eyes=new Set;asked=0;constructor(t,e){this.url=t,this.at=e}tell(){for(const t of[...this.eyes])t()}look(t){t<=this.asked||(this.asked=t,v.queue=v.queue.then(()=>this.go(t)).catch(()=>{}))}async go(t){if(!this.eyes.size)return void(this.asked=0);const e=document.createElement("video"),s=c()+4e4,i=(r,o)=>new Promise((f,l)=>{e.addEventListener(r,f,{once:!0}),e.addEventListener("error",l,{once:!0}),setTimeout(l,o)});let a=400;const h=async r=>{for(;document.hidden||d.owner&&d.owner._wish&&d.owner._here()<1;)await z(200);const o=i("seeked",8e3),f=new Promise(u=>{const p=(g,w)=>{a=2500,Math.abs(w.mediaTime-r)<.3?u():e.requestVideoFrameCallback(p)};e.requestVideoFrameCallback?e.requestVideoFrameCallback(p):u()});e.currentTime=r,await o;const l=c();for(;c()-l<a&&!await Promise.race([f.then(()=>!0),z(100)]););};e.muted=!0,e.playsInline=!0,e.preload="auto";try{const r=i("loadedmetadata",2e4);if(e.src=this.url,await r,this.meet(e),await h(Math.max(.001,Math.min(this.at,e.duration-.1))),this.first=rt(e,720),this.tell(),t<2||!this.strip||this.seconds>V||this.w*this.h>4e6)return;for(let o=0;o<this.strip.n&&c()<s;o++)this.strip.have[o]||(await h((o+.5)/this.strip.n*this.seconds),this.take(e,o))}finally{e.removeAttribute("src"),e.load()}}meet(t){if(this.strip||!t.videoWidth||!t.duration||!isFinite(t.duration))return;this.w=t.videoWidth,this.h=t.videoHeight,this.seconds=t.duration;const e=m(Math.round(this.seconds),10,16),s=Math.round(Math.min(180,this.h,Math.sqrt(26e3*this.h/this.w))),i=Math.max(2,Math.round(s*this.w/this.h));this.strip={src:this.url,n:e,across:e,w:i,h:s,have:[]},this.sheet=document.createElement("canvas"),this.sheet.width=e*i,this.sheet.height=s,this.tell()}take(t,e){const{w:s,h:i,have:a}=this.strip;this.sheet.getContext("2d").drawImage(t,e*s,0,s,i),a[e]=!0,this.tell()}pass(t){if(this.meet(t),!this.strip||t.seeking||t.readyState<2)return;const e=Math.min(this.strip.n-1,Math.floor(t.currentTime/this.seconds*this.strip.n));this.strip.have[e]||this.take(t,e)}}const ht={play:'<path d="M7.5 4.6v14.8c0 .9 1 1.5 1.8 1l11.6-7.4c.7-.5.7-1.5 0-2L9.3 3.6c-.8-.5-1.8.1-1.8 1z"/>',pause:'<path d="M7.9 4h1.7c.9 0 1.6.7 1.6 1.6v12.8c0 .9-.7 1.6-1.6 1.6H7.9c-.9 0-1.6-.7-1.6-1.6V5.6C6.3 4.7 7 4 7.9 4zm6.5 0h1.7c.9 0 1.6.7 1.6 1.6v12.8c0 .9-.7 1.6-1.6 1.6h-1.7c-.9 0-1.6-.7-1.6-1.6V5.6c0-.9.7-1.6 1.6-1.6z"/>',again:'<path d="M12 5.2V2.4c0-.6-.7-.9-1.1-.5L6.7 5.9c-.3.3-.3.7 0 1l4.2 4c.4.4 1.1.1 1.1-.5V7.5a5.7 5.7 0 1 1-5.6 6.7c-.1-.6-.6-1-1.2-1-.7 0-1.3.6-1.1 1.3A8 8 0 1 0 12 5.2z"/>',sound:'<path d="M11.3 4.7 7 8.3H4.2C3.5 8.3 3 8.8 3 9.5v5c0 .7.5 1.2 1.2 1.2H7l4.3 3.6c.7.5 1.7.1 1.7-.8v-13c0-.9-1-1.4-1.7-.8zM16 8.5a1 1 0 0 1 1.4 0 5 5 0 0 1 0 7 1 1 0 0 1-1.4-1.4 3 3 0 0 0 0-4.2 1 1 0 0 1 0-1.4zm2.7-2.7a1 1 0 0 1 1.4 0 8.8 8.8 0 0 1 0 12.4 1 1 0 0 1-1.4-1.4 6.8 6.8 0 0 0 0-9.6 1 1 0 0 1 0-1.4z"/>'},k=n=>`<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${ht[n]}</svg>`,Q=`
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
`;let j=null;const ot=n=>{try{j||(j=new CSSStyleSheet,j.replaceSync(Q)),n.adoptedStyleSheets=[j]}catch{const t=document.createElement("style");t.textContent=Q,n.append(t)}},lt=`
  <div class="stage" part="stage">
    <div class="frame" part="frame">
      <img alt="" part="first" draggable="false" hidden>
      <canvas></canvas>
      <div class="light"></div>
      <button class="big" part="big" type="button">${k("play")}</button>
      <div class="pulse"></div>
      <button class="ear" part="sound" type="button" hidden>${k("sound")}<span></span></button>
      <p class="says" part="says"><span></span><button type="button" hidden></button></p>
    </div>
  </div>
  <div class="bar" part="bar">
    <button class="toggle" part="toggle" type="button">${k("play")}</button>
    <div class="strip" part="strip" role="slider" tabindex="0" aria-valuemin="0">
      <div class="film" part="film"><canvas></canvas></div>
      <div class="marks"></div>
      <i class="head" part="head"></i>
      <span class="time" part="time" aria-hidden="true"></span>
    </div>
  </div>
  <div class="moments" part="moments" role="group" hidden></div>
  <p class="sr" role="status"></p>`.replace(/>\s+</g,"><"),Z=1,N=(n,t)=>n.includes(t)?t:n.find(e=>t&&typeof t=="object"?e.at===t.at&&e.label===t.label:e.label===t)||null,tt=({start:n},t,e=Z)=>{const s=typeof n=="string"&&/^[\d:.]+$/.test(n)?E(n):n,i=s==null||isFinite(s)?null:N(t,s);return{t:i?Math.max(0,i.at-e):Math.max(0,+s||0),moment:i}},dt=330,P=M&&"IntersectionObserver"in self?new IntersectionObserver(n=>{for(const t of n)t.target._seenBy(t.isIntersecting,t.intersectionRatio);W()},{rootMargin:"150px",threshold:[0,.5,.75,1]}):null,et=()=>matchMedia("(prefers-reduced-motion: reduce)").matches,x=new Map,W=()=>{const n=d.owner;if(!x.size||et()||n&&n._wish&&!n._byItself||n&&n._wish&&x.get(n)>=.5)return;n&&n._wish&&(n.pause(),n._byItself=!0);const[t,e]=[...x].reduce((s,i)=>i[1]>s[1]?i:s);e<.5||!(t._rests()||t._byItself)||(t._byItself=t._mute=!0,t._play())};class y extends(M?HTMLElement:class{}){static observedAttributes="src plain poster first strip width height seconds moments start label muted".split(" ");static words=I;constructor(){super();const t=this.attachShadow({mode:"open"});t.innerHTML=lt,ot(t);const e=i=>t.querySelector(i);Object.assign(this,{_frame:e(".frame"),_firstEl:e(".frame > img"),_stillEl:e(".frame > canvas"),_big:e(".big"),_pulse:e(".pulse"),_ear:e(".ear"),_says:e(".says"),_bar:e(".bar"),_toggle:e(".toggle"),_strip:e(".strip"),_film:e(".film"),_filmCanvas:e(".film canvas"),_marks:e(".marks"),_head:e(".head"),_time:e(".time"),_moments:e(".moments"),_sr:e(".sr")}),this._given={},this._list=[],this._chips=[],this._dots=[],this._lit=null,this._litBusy=!1,this._w=0,this._mute=!1,this._until=[],this._state="rest",this._reset(),this._frame.addEventListener("click",i=>{i.composedPath().some(a=>a===this._says||a===this._ear)||(this._wish&&!this._over?this._tapPause():this.play())}),this._ear.addEventListener("click",()=>{d.loud=!0,this.muted=!1,d.owner===this&&this._wish&&this._run()}),this._says.lastElementChild.addEventListener("click",()=>this._retry()),this._toggle.addEventListener("click",()=>this.toggle()),this._moments.addEventListener("click",i=>{const a=i.target.closest(".moment");a&&this.go(this._list[this._chips.indexOf(a)])});const s=this._strip;s.addEventListener("pointerdown",i=>this._down(i)),s.addEventListener("pointermove",i=>this._move(i)),s.addEventListener("pointerup",i=>this._up(i)),s.addEventListener("pointercancel",i=>this._up(i,!0)),s.addEventListener("lostpointercapture",i=>this._up(i,!0)),s.addEventListener("keydown",i=>this._key(i));for(const i of["pointerdown","pointermove","pointerup","touchstart","touchmove","touchend","touchcancel","mousedown","wheel"])s.addEventListener(i,a=>a.stopPropagation(),{passive:!0});for(const i of["touchend","click"])s.addEventListener(i,()=>this._allowed());s.addEventListener("contextmenu",i=>i.preventDefault()),this._eye=(i,a,h)=>this._came(i,a,h),this._look_again=()=>this._scouted()}_reset(){Object.assign(this,{_wish:!1,_over:!1,_t:this._starts().t,_aim:null,_drag:null,_feed:null,_bad:null,_loose:!1,_byItself:!1,_went:null,_told:null,_faults:0,_nudged:0,_turns:0})}_rests(){return!(this._feed||this._loose||this._over||this._bad||this._drag)}_starts(){const{t,moment:e}=tt(this._given,this._list,this._runUp());return{t:Math.min(t,Math.max(0,(this.seconds||1/0)-.3)),moment:e}}_runUp(){return this.hasAttribute("run-up")?+this.getAttribute("run-up"):Z}get video(){return this._video||{}}set video(t){t=t||{};const e=JSON.stringify(t);if(e!==this._same){if(this._same=e,this._video=t,(this._feed||this._wish)&&this.stop(),this._store&&this._store.eyes.delete(this._eye),this._scout&&this._scout.eyes.delete(this._look_again),this._given=t=H(t),this._store=this._scout=this._sheet=this._sheetAsked=null,this._drawn="",this._firstOnly=this._known=!1,this._list=[],this._reset(),this._still(null),t.index)try{this._store=L.of(t),this._store.eyes.add(this._eye)}catch(s){this._note("fault",{what:"index",why:String(s.message||s)}),this._store=null}else t.plain&&(this._scout=v.of(t.plain,this._starts().t),this._scout.eyes.add(this._look_again));this._setMoments(t.moments),this._know(),this._paint(),this._near&&this._ready()}}attributeChangedCallback(t){if(t==="muted")return void(this.muted=this.hasAttribute("muted"));this._later||=Promise.resolve().then(()=>{this._later=null;const e={};for(const s of y.observedAttributes)s!=="muted"&&this.hasAttribute(s)&&(e[s]=/^(width|height|seconds)$/.test(s)?+this.getAttribute(s):this.getAttribute(s));e.moments==null&&this._ownMoments&&(e.moments=this._ownMoments),this.video=e})}get moments(){return this._list}set moments(t){this._ownMoments=t,JSON.stringify(F(t))!==JSON.stringify(this._given.moments||[])&&(this._given={...this._given,moments:F(t)},this._setMoments(this._given.moments),this._paint())}get src(){return this.getAttribute("src")??""}set src(t){t==null?this.removeAttribute("src"):this.setAttribute("src",t)}get poster(){return this.getAttribute("poster")??""}set poster(t){t==null?this.removeAttribute("poster"):this.setAttribute("poster",t)}get currentTime(){return d.owner===this&&this._feed&&!this._aim&&!this._drag?d.video.currentTime:this._t}set currentTime(t){if(t=Math.max(0,+t||0),this._wish||d.owner===this&&this._feed)return void this.jump(t,{stay:!0});this._rests()&&(this._given={...this._given,start:t}),this._over=!1,this._t=Math.min(t,this.seconds||1/0),this._still(this._t>.2?this._t:null),this._place(),this._paint()}get duration(){return this.seconds||NaN}get paused(){return!this._wish}get ended(){return this._over}get muted(){return d.owner===this&&this._feed?d.video.muted:this._mute}set muted(t){this._mute=!!t,d.owner===this&&this._feed&&(d.video.muted=this._mute),this._paint()}get words(){return this._words||(this._words={...I})}set words(t){this._words={...I,...t},this._icon=this._saidAt=null,this._setMoments(this._given.moments),this._know(),this._paint()}_word(t,...e){const s=(this._words||I)[t];return typeof s=="function"?s(...e):s}get seconds(){const t=this._store&&this._store.index;return(t?t.seconds:this._given.seconds||this._scout&&this._scout.seconds)||(d.owner===this&&isFinite(d.video.duration)?d.video.duration:0)||0}get at(){return this._t}get state(){return this._state}_know(){const t=this._given,e=this._store&&this._store.index,s=this._scout||{},i=e?e.w:t.width||s.w,a=e?e.h:t.height||s.h;i&&a&&this._frame.style.setProperty("--_r",(i/a).toFixed(5));const h=t.first||e&&e.first&&this._store.beside(e.first),r=this._firstEl;h&&r.dataset.of!==h?(r.dataset.of=h,r.src=h,r.hidden=!1):h||(r.hidden=!0,r.removeAttribute("src"),delete r.dataset.of);const o=t.strip&&typeof t.strip=="object"?t.strip:e&&e.strip?{...e.strip,src:typeof t.strip=="string"?t.strip:this._store.beside(e.strip.src)}:s.strip;this._stripIs=o||null,this._strip.setAttribute("aria-label",this._word("place")),this._strip.setAttribute("aria-valuemax",Math.round(this.seconds)),this._moments.setAttribute("aria-label",this._word("moments")),t.label&&(this.setAttribute("role","group"),this.setAttribute("aria-label",t.label)),this._rests()&&(this._t=this._starts().t),this._place(!0),this.seconds&&!this._known&&(this._known=!0,this._tell("loadedmetadata"),this._tell("durationchange"))}_setMoments(t){this._list=t.map(e=>({...e,at:E(e&&e.at),...e&&e.to!=null&&{to:E(e.to)}})).filter(e=>isFinite(e.at)).sort((e,s)=>e.at-s.at),this._list.forEach((e,s)=>{const i=this._list[s+1];e._to=e.to||Math.min(i?Math.max(i.at,e.at+1):1/0,e.at+4)}),this._moments.hidden=!this._list.length,this._frame.style.setProperty("--_row",this._list.length?"56px":"0px"),this._lit=null,this._chips=this._list.map(e=>{const s=document.createElement("button"),i=document.createElement("b"),a=document.createElement("i");return s.className="moment",s.type="button",s.setAttribute("part","moment"),i.textContent=e.label,a.textContent=A(Math.round(e.at)),s.append(i,a),s}),this._moments.replaceChildren(...this._chips),this._rests()&&(this._t=this._starts().t),this._dots=this._list.map(()=>{const e=document.createElement("i");return e.className="mark",e.setAttribute("part","mark"),e}),this._marks.replaceChildren(...this._dots),this._place(!0)}connectedCallback(){for(const t of["moments","words","video","src","poster","muted","loop","autoplay","fill"])if(Object.prototype.hasOwnProperty.call(this,t)){const e=this[t];delete this[t],this[t]=e}this._size||=new ResizeObserver(()=>this._resized()),this._size.observe(this._film),P?P.observe(this):(this._seenBy(!0,1),W()),this._toggleLook(),this._paint()}disconnectedCallback(){queueMicrotask(()=>{this.isConnected||(P&&P.unobserve(this),x.delete(this),this._size.disconnect(),this._near=!1,d.owner===this&&this.stop())})}_resized(){this._w=this._film.clientWidth,this._h=this._film.clientHeight,this._film.style.setProperty("--_w",this._w+"px"),this._draw(),this._place(!0),this._rests()&&this._lit&&this._bring(this._lit,!1,!0)}_seenBy(t,e){this._near=t,this.autoplay?x.set(this,t?e:0):x.delete(this),t&&(this._ready(),e>=.5&&this._eager()>1&&this._store&&this._store.ready().then(()=>{this._near&&!this._feed&&this.ahead(1)},()=>{}))}_eager(){const t=this.getAttribute("preload");return t==="none"||navigator.connection&&navigator.connection.saveData?0:t==="metadata"?1:2}_ready(){this._store&&!this._store.index&&this._store.ready().then(t=>{t===this._store&&(this._know(),this._strips(),this._paint())},t=>{this._firstOnly=!0,this._note("fault",{what:"index",why:t.message}),console.warn(`Flick: ${this._given.index} can't be read (${t.message}).`)}),this._scout&&this._scout.look(this._eager()),this._strips()}_strips(){const t=this._stripIs;if(this._scout&&t===this._scout.strip&&(this._sheet=this._scout.sheet),!t||this._sheet||this._sheetAsked===t.src)return this._draw();this._sheetAsked=t.src;const e=new Image;e.decoding="async",e.onload=()=>{this._sheetAsked===t.src&&(this._sheet=e,this._draw(),this._stillAt!=null&&this._still(this._stillAt))},e.onerror=()=>{this._sheetAsked===t.src&&(this._sheetAsked=null,setTimeout(()=>this._near&&this._strips(),4e3))},e.src=t.src}_scouted(){this._know(),this._strips(),this._still(this._stillAt??null),this._paint()}ahead(t=2,e){this._store&&(this._strips(),this._store.ready().then(s=>{s===this._store&&_.soon(s,t,e??this._t)},()=>{}))}static ahead(t,e=2,s){const i=H(t);if(!i.index)return;const a=L.of(i);a.ready().then(()=>{_.soon(a,e,s??tt(i,i.moments).t),a.index.strip&&(new Image().src=a.beside(a.index.strip.src))},()=>{})}play(t){return this._play(t),new Promise(e=>{this._until.push(e),this._paint()})}_play(t,e=null){const s=this._over,i=m(t??(s?0:this._t),0,Math.max(0,(this.seconds||1/0)-.3));t==null&&this._rests()&&(e=this._starts().moment),this._wish=!0,this._over=!1,this._bad=null,this._clock={what:this._feed?"jump":"start",since:c()},d.owner!==this||!this._feed?this._begin(i,e):(t!=null||s)&&this._aimAt(i,e),this._run(),this._paint()}pause(){this._wish=this._byItself=!1,d.owner===this&&d.video.pause(),this._paint()}toggle(){this._wish&&!this._over?this._tapPause():this.play()}jump(t,{stay:e=!1,moment:s=null}={}){if(s=N(this._list,s),e&&!this._wish&&d.owner===this&&this._feed)return this._over=!1,this._clock={what:"jump",since:c()},this._aimAt(m(t,0,this.seconds-.05),s),this._paint();this._play(t,s)}go(t){const e=N(this._list,t)||t;e&&isFinite(e.at)&&this.jump(Math.max(0,e.at-this._runUp()),{moment:e})}stop(){const t=this._feed;d.owner===this&&(d.owner=null,d.video.pause()),t&&t.end(),_.front===this._store&&(_.front=null,_.sync(!0)),clearInterval(this._beating),this._beating=0,cancelAnimationFrame(this._raf),this._raf=0,this._reset(),this._still(null),this._place(),this._paint()}facts(){const t=this._store,e=d.owner===this?d.video:null;return{state:this._state,at:e&&!this._aim&&!this._drag?e.currentTime:this._t,seconds:this.seconds,kind:this._feed?this._feed.kind:null,here:this._here(),wish:this._wish,aim:this._aim&&{...this._aim,moment:this._aim.moment&&this._aim.moment.label},pieces:t&&t.index?t.at.map((s,i)=>+t.had(i).toFixed(2)):null,fed:this._feed&&this._feed.fed?[...this._feed.fed].sort((s,i)=>s-i):null,says:this._says.classList.contains("on")?this._says.firstElementChild.textContent:"",moment:this._lit&&this._lit.label,paused:e&&e.paused,ready:e&&e.readyState,seeking:e&&e.seeking,muted:e&&e.muted}}_begin(t,e){const s=d.take(this),i=this._given,a=this._store&&this._store.index;this._loose=!1,this._t=t,this._feed&&this._feed.end();const h=i.plain||a&&a.plain&&this._store.beside(a.plain),r=O&&this._store&&!this._firstOnly&&(!a||O.isTypeSupported(a.type));if(s.muted=this._mute=this._mute&&!(this._byItself&&d.loud),s.defaultMuted=!1,s.playbackRate=1,r){_.front=this._store,this._store.used=c();const o=this._feed=new nt(s,this._store,(f,l)=>{this._feed===o&&this._trouble(f,l)});o.runs=()=>this._wish&&!this._drag&&!this._over?[this._aim?this._aim.t:s.currentTime,this._enough()]:null,this._store.ready().then(f=>{this._feed===o&&(this._know(),this._strips(),o.want(this._drag?this._drag.t:this._aim?this._aim.t:this._t,!0))},()=>{})}else if(h)_.front&&(_.front=null),this._feed=new at(s,h);else return this._note("fault",{what:"nothing to play"}),this._gone(i.index?"its pieces are of no use here, and there is no ordinary file beside them (plain)":"it has no src");this._aimAt(t,e),this._beating||(this._beating=setInterval(()=>this._beat(),100))}_enough(){const t=this._aim;return t&&t.stall||this._stood&&c()-this._stood.over<8e3?2:t&&t.ready?.6:1.2}_memory(t){const e=this._store;return!!e&&!!e.index&&!!e.here[e.piece(t)]}_aimAt(t,e=null){const s=d.video,i=this._feed.has(t,.1);this._aim={t,moment:e,since:c(),here:i,first:!s.readyState,ready:this._memory(t)},this._t=t,this._moved=c(),this._lastTime=-1,this._nudged=this._turns=0,!i&&!(this._aim.first&&t<.2)?this._still(t):i&&this._soften(this._aim),this._feed.want(t,!0),s.readyState?s.seeking||Math.abs(s.currentTime-t)>.004?s.currentTime=t:this._aim.sought=c():this._later_t=t,this._look(),this._place(),this._raf||this._tick()}_soften(t){setTimeout(()=>{this._aim===t&&!this._drag&&this._still(t.t)},45)}_run(){const t=d.video,e=t&&d.owner===this&&t.play();e&&e.catch(s=>{if(!(d.owner!==this||!this._wish||s.name!=="NotAllowedError")){if(!t.muted)return t.muted=!0,this._note("fault",{what:"no sound without a tap"}),this._run();this._wish=!1,this._loose=!0,this._paint()}})}_allowed(){const t=d.video;this._wish&&d.owner===this&&(t.paused||t.muted&&!this._mute)&&(t.muted=this._mute,this._run())}_look(){const t=d.video;!t.requestVideoFrameCallback||this._looking||(this._looking=!0,t.requestVideoFrameCallback((e,s)=>{this._looking=!1,d.owner===this&&(this._shown(s.mediaTime),(this._aim||this._drag)&&this._look())}))}_shown(t){const e=d.video,s=this._aim;if(this._drag)return this._chased(t);s&&!s.stall&&!e.seeking&&e.readyState>=2&&t>s.t-.12&&t<s.t+4&&this._landed()}_landed(){const t=this._aim,e=this._clock;!t.stall&&!this._rests()&&this._tell("seeked"),this._aim=null,this._still(null),this._moved=c(),this._turns=0,this._faults=Math.max(0,this._faults-1),e&&!t.stall&&(this._note(e.what==="start"?"began":"jumped",{took:Math.round(c()-e.since),to:+t.t.toFixed(2),here:t.here,kind:this._feed.kind,kbit:Math.round(_.rate*8)}),this._clock=null),t.stall&&(this._stood={since:t.since,over:c()}),t.stall&&this._note("went on",{after:Math.round(c()-t.since),at:+t.t.toFixed(2),kbit:Math.round(_.rate*8)}),this._paint(),this._raf||this._tick()}_tapPause(){this.pause(),this._pulse.innerHTML=k("pause"),this._pulse.classList.remove("on"),this._pulse.offsetWidth,this._pulse.classList.add("on")}_lose(){const t=d.video;t.readyState>=2&&!this._aim?(this._t=t.currentTime,this._snap(t)):this._t>.2&&this._still(this._t),this._feed&&this._feed.end(),_.front===this._store&&(_.front=null),clearInterval(this._beating),this._beating=0,cancelAnimationFrame(this._raf),this._raf=0,this._feed=null,this._aim=null,this._drag=null,this._wish=!1,this._looking=!1,this._loose=!0,this._place(),this._paint()}_heard(t){const e=d.video;if(t==="loadedmetadata"&&this._later_t!=null){const s=this._later_t;this._later_t=null,Math.abs(e.currentTime-s)>.01&&(e.currentTime=s)}t==="loadedmetadata"&&!this.seconds&&this._place(!0),t==="loadedmetadata"&&this._scout&&this._scout.meet(e),t==="playing"&&(this._loose=!1),t==="volumechange"&&this._tell("volumechange"),t==="seeked"&&this._drag&&(this._look(),e.seeking||this._chased(e.currentTime)),(t==="seeked"||t==="loadeddata")&&this._aim&&(this._aim.sought=c()),t==="pause"&&this._wish&&!this._drag&&!e.ended&&!this._aim&&e.readyState>2&&d.owner===this&&(this._wish=!1,this._loose=!0),t==="ended"&&!this._drag&&this._end(),t==="error"&&e.error&&this._feed&&!this._feed.dead&&this._trouble("failed",{why:`the video itself: ${e.error.code} ${e.error.message||""}`}),t==="progress"&&this._feed&&this._feed.kind==="plain"&&this._place(!0),this._paint()}_end(){if(this._t=this.seconds||d.video.currentTime,this._over=!0,this._wish=!1,this._aim=null,this._place(),this._paint(),this.hasAttribute("loop"))return this.play(0);this._say("flick-end",{})}_came(t,e,s){const i=d.owner===this&&this._feed;if(t==="missed"){this._note("fault",{what:e<0?"index":"piece "+e,...s});const a=s.status&&s.status<500&&s.status!==408&&s.status!==429;if(i&&(a&&s.tries>1||s.size&&s.tries>2))return this._trouble("failed",{why:`piece ${e} ${s.why}`,final:!0})}i&&this._feed.pump(),!(t==="part"&&c()-(this._heardPart||0)<90)&&(this._heardPart=c(),this._place(!0),t!=="part"&&this._store.index&&this._say("flick-here",{here:this._here(),bytes:this._store.bytes(),of:this._store.all}))}_trouble(t,{why:e,final:s}={}){this._note("fault",{what:t,why:e});const i=this._drag?this._drag.t:this._aim?this._aim.t:d.video.currentTime||this._t,a=this._store&&this._store.index,h=this._given.plain||a&&a.plain;if(this._feed.kind==="plain")return this._gone(e);if(s||++this._faults>2){if(!h)return this._gone(e);this._firstOnly=!0}const r=this._drag;this._begin(i,this._aim&&this._aim.moment),this._drag=r,this._wish&&!r&&this._run(),this._paint()}_gone(t){this._bad="gone",console.warn(`Flick can't play ${this._given.index||this._given.plain||"a <flick-video>"}: ${t}`),this._paint()}_retry(){this._firstOnly=!1,this._faults=0,this._bad=null,this._feed&&this._feed.end(),this._feed=null,this._store&&(this._store.tries=[],this._store.wake&&this._store.wake()),_.hurry(),this.play(this._t)}_beat(){const t=d.video,e=this._feed;if(d.owner!==this||!e)return;e.held&&e.pump();const s=t.currentTime;if(Math.abs(s-this._lastTime)>.001&&(this._lastTime=s,this._moved=c(),this._aim&&this._aim.stall&&!t.seeking&&t.readyState>2&&s>this._aim.t+.12&&this._landed()),this._aim&&!this._aim.stall&&!this._drag&&!t.seeking&&t.readyState>=2){const{t:h,sought:r}=this._aim;(!t.paused&&s>h+.05&&s<h+4||r&&c()-r>(t.paused?120:800))&&this._landed()}const i=c()-this._moved,a=this._aim;if(i<=900&&(this._nudged=0),!this._drag&&!a&&!this._over&&e.kind==="pieces"&&this._store.index&&this._store.focus!==this._store.piece(s)&&e.want(s),this._wish&&!this._drag&&!this._over&&!document.hidden){const h=this.seconds&&s>this.seconds-.25;if(!a&&i>260&&h)return this._end();const r=this._stood&&c()-this._stood.over<1e3;if(!a&&i>(r?120:t.readyState<3||!e.has(s,.35)?260:600))this._aim={t:s,since:r?this._stood.since:this._moved,stall:!0},e.want(s,!0),this._paint();else if(i>900&&e.has(a?a.t:s,.3)){const o=++this._nudged,f=this._turns;if(o===1)this._note("fault",{what:"stood still",at:+s.toFixed(2),ready:t.readyState,seeking:t.seeking,paused:t.paused}),this._run();else if(o===8<<f){if(f>1)return this._trouble("stood still for good",{why:`ready ${t.readyState}`});this._turns++,this._nudged=0,this._moved=c(),t.currentTime=(a?a.t:s)+.03,this._run()}}}(a||this._drag||this._bad)&&this._paint()}_x(t){const e=this._film.getBoundingClientRect();return{x:t.clientX-e.left,y:t.clientY<e.top?e.top-t.clientY:t.clientY>e.bottom?t.clientY-e.bottom:0,w:e.width||1}}_down(t){if(t.button||this._drag||!this.seconds&&!this._given.seconds&&!this._store)return;try{this._strip.setPointerCapture(t.pointerId)}catch{}const{x:e,w:s}=this._x(t),i=m(e/s,0,1)*this.seconds;this._over=!1,this._bad=null,this._byItself=!1,this._drag={id:t.pointerId,x:e,pos:m(e,0,s),t:i,since:c(),seeks:0,spent:0},d.owner!==this||!this._feed?this._begin(i):d.video.pause(),this._aim=null,this._strip.classList.add("dragging"),this._to(i)}_move(t){const e=this._drag;if(!e||t.pointerId!==e.id)return;const{x:s,y:i,w:a}=this._x(t),h=i>150?.2:i>80?.45:1;e.pos=h===1&&!e.fine?m(s,0,a):m(e.pos+(s-e.x)*h,0,a),e.fine=h<1||e.fine&&Math.abs(e.pos-s)>6,e.x=s,this._to(e.pos/a*this.seconds)}_up(t,e){const s=this._drag;if(!s||t&&t.pointerId!==s.id)return;if(this._strip.classList.remove("dragging"),this._drag=null,clearTimeout(this._rest),s.seeks&&this._note("dragged",{ms:Math.round(c()-s.since),pictures:s.seeks,each:Math.round(s.spent/s.seeks)}),this._clock={what:"jump",since:c()},this._wish=!0,this._over=!1,d.owner!==this||!this._feed)return this._play(s.t);const i=Math.min(s.t,this.seconds-.3),a=d.video;this._aimAt(Math.abs(a.currentTime-i)<.02&&!a.seeking?a.currentTime:Math.max(0,i)),this._run(),this._paint()}_to(t){const e=this._drag;e.t=this._t=m(t,0,Math.max(0,this.seconds-.03)),this._place(),this._chase(),this._paint(),clearTimeout(this._rest),this._rest=setTimeout(()=>{this._drag===e&&this._feed&&!this._feed.has(e.t)&&this._feed.want(e.t,!0)},130)}_chase(){const t=this._drag,e=d.video,s=this._feed;if(!t||!s||d.owner!==this)return;if(!e.readyState||!s.has(t.t)){this._still(t.t),s.want(t.t),t.busy=0;return}if(t.slow&&Math.abs(e.currentTime-t.t)>.05&&this._still(t.t),t.busy&&c()-t.busy<400)return;if(Math.abs(e.currentTime-t.t)<.008){e.seeking||this._still(null);return}const i=t.busy=c();t.asked=t.t,this._look(),e.currentTime=t.t,setTimeout(()=>{this._drag===t&&t.busy===i&&(t.slow=!0,this._still(t.t))},90)}_chased(t){const e=this._drag;if(!(e.busy&&(t<e.asked-.15||t>e.asked+.05))){if(e.busy){const s=c()-e.busy;e.seeks++,e.spent+=s,e.busy=0,s<45&&(e.slow=!1)}this._feed.has(e.t)&&(!e.slow||Math.abs(d.video.currentTime-e.t)<.05)&&this._still(null),this._chase()}}_key(t){const e={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1,PageUp:5,PageDown:-5}[t.key],s=this.seconds;let i=null;if(e?i=this._t+e*(t.shiftKey?.1:1):t.key==="Home"?i=0:t.key==="End"&&(i=s-.5),i==null){(t.key===" "||t.key==="Enter")&&(t.preventDefault(),t.stopPropagation(),this.toggle());return}if(t.preventDefault(),t.stopPropagation(),d.owner!==this||!this._feed)return this._begin(m(i,0,s)),this._paint();this.jump(m(i,0,Math.max(0,s-.05)),{stay:!0})}_draw(){const t=this._stripIs,e=this._sheet,s=this._filmCanvas,i=this._w,a=this._h;if(!t||!e||!i||!a)return;const h=t.have&&t.have.filter(Boolean).length,r=[i,a,t.src,devicePixelRatio,h].join();if(this._drawn===r)return;this._drawn=r;const o=Math.min(3,devicePixelRatio||1),f=Math.min(t.w/t.h,.8),l=Math.max(1,Math.round(i/(a*f))),u=i/l,p=s.getContext("2d");s.width=Math.round(i*o),s.height=Math.round(a*o),p.imageSmoothingQuality="high";for(let g=0;g<l;g++){const w=m(Math.floor((g+.5)/l*t.n),0,t.n-1),b=w%t.across*t.w,T=Math.floor(w/t.across)*t.h,C=Math.min(t.w,t.h*u/a),B=Math.min(t.h,t.w*a/u);t.have&&!t.have[w]||p.drawImage(e,b+(t.w-C)/2,T+(t.h-B)/2,C,B,Math.round(g*u*o),0,Math.ceil(u*o),s.height)}}_still(t){const e=this._stillEl,s=this._stripIs,i=this._sheet,a=e.getContext("2d");if(this._stillAt=t,t==null){const u=!this._given.first&&this._scout&&this._scout.first,p=!!u&&this._rests()&&this._t===this._scout.at;return p&&(e.width=u.width,e.height=u.height,a.drawImage(u,0,0)),e.classList.toggle("sharp",p),void e.classList.toggle("on",p)}if(!s||!i)return;const h=m(t/this.seconds*s.n-.5,0,s.n-1),r=u=>u<s.n&&(!s.have||s.have[u]);let o=Math.floor(h),f=h-o;if((!r(o)||!r(o+1))&&(o=r(o)?o:o+1,f=0),!r(o))return void e.classList.remove("on");(e.width!==s.w||e.height!==s.h)&&(e.width=s.w,e.height=s.h);const l=(u,p)=>{a.globalAlpha=p,a.drawImage(i,u%s.across*s.w,Math.floor(u/s.across)*s.h,s.w,s.h,0,0,s.w,s.h)};l(o,1),f>.02&&l(o+1,f),e.classList.remove("sharp"),e.classList.add("on")}_snap(t){try{const e=this._stillEl,s=Math.min(1,720/t.videoWidth);e.width=t.videoWidth*s,e.height=t.videoHeight*s,e.getContext("2d").drawImage(t,0,0,e.width,e.height),e.classList.add("on","sharp"),this._stillAt=null}catch{}}_here(){const t=this._store;if(t&&t.index&&(!this._feed||this._feed.kind==="pieces"))return t.bytes()/t.all;if(d.owner!==this||!this.seconds)return 0;let e=0;const s=d.video.buffered;for(let i=0;i<s.length;i++)e+=s.end(i)-s.start(i);return m(e/this.seconds,0,1)}_place(t){const e=this.seconds,s=this._w;if(!e||!s)return;const i=m(this._t/e,0,1)*s;if(this._head.style.transform=`translateX(${i.toFixed(2)}px)`,this._t!==this._timedAt&&c()-(this._timed||0)>240&&(this._timed=c(),this._timedAt=this._t,this._tell("timeupdate")),this._drag){const o=this._momentAt(this._t),f=A(this._t)+(o?` ${o.label}`:"");this._time.textContent!==f&&(this._time.textContent=f,this._timeW=this._time.offsetWidth),this._time.style.transform=`translateX(${m(i-this._timeW/2,-4,s-this._timeW+4).toFixed(1)}px)`}if(!t)return;this._dots.forEach((o,f)=>{o.style.left=`${(m(this._list[f].at/e,0,1)*100).toFixed(2)}%`});const a=this._veils||[],h=new Set,r=e/400;this._veils=this._missing(e).map(([o,f])=>{let l=a.find(u=>!h.has(u)&&(Math.abs(u.b-f)<r||Math.abs(u.a-o)<r));return l?h.add(l):(l={el:document.createElement("i")},l.el.className="veil",this._film.append(l.el)),(l.a!==o||l.b!==f)&&(l.a=o,l.b=f,l.el.style.left=`${(o/e*100).toFixed(2)}%`,l.el.style.width=`${((f-o)/e*100).toFixed(2)}%`),l.el.classList.toggle("calm",!this._feed||this._bad==="gone"),l}),a.forEach(o=>{h.has(o)||o.el.remove()})}_missing(t){const e=[],s=this._store,i=(a,h)=>{const r=e[e.length-1];r&&a-r[1]<t/200?r[1]=h:h-a>.02&&e.push([a,h])};if(!this._feed)return e;if(this._feed.kind==="pieces"){if(!s.index)return[[0,t]];let a=s.focus;for(;a<s.at.length&&s.here[a];)a++;s.at.forEach((h,r)=>{s.here[r]||i(r===a?h+s.had(r)*(s.ends(r)-h):h,s.ends(r))})}else{const a=d.video.buffered;let h=0;for(let r=0;r<a.length;r++)i(h,a.start(r)),h=a.end(r);h<t-.15&&i(h,t)}return e.slice(0,12)}_momentAt(t){let e=null;for(const s of this._list)t>=s.at-.05&&t<s._to&&(e=s);return e}_tick(){cancelAnimationFrame(this._raf),this._raf=0,!(d.owner!==this||this._drag||!this._feed)&&(this._aim||(this._t=d.video.currentTime,this._place(),this._light(),this._scout&&this._scout.pass(d.video)),(this._wish||this._aim)&&(this._raf=requestAnimationFrame(()=>this._tick())))}_light(){const t=this._aim&&this._aim.moment,e=this._went,s=this._t;t?this._went=t:e&&(this._drag||s>=e.at||s<e.at-3)&&(this._went=null);const i=this._rests(),a=i?this._starts().moment:t||this._went||this._momentAt(s),h=!!t;if(!i&&a!==this._told&&(this._told=a,a&&this._say("flick-moment",{moment:{at:a.at,to:a.to,label:a.label}})),a===this._lit&&h===this._litBusy)return;const r=this._lit;this._lit=a,this._litBusy=h,this._chips.forEach((o,f)=>{const l=this._list[f]===a;o.classList.toggle("on",l),o.classList.toggle("busy",l&&h),l?o.setAttribute("aria-current","true"):o.removeAttribute("aria-current"),this._dots[f].classList.toggle("on",l)}),a&&a!==r&&this._bring(a,!!t,i)}_bring(t,e,s){const i=this._chips[this._list.indexOf(t)],a=this._moments,h=a.clientWidth;if(!i||a.scrollWidth<=h)return;const r=i.offsetLeft,o=r+i.offsetWidth,f=a.scrollLeft,l=e?r<f+12?r-40:o>f+h-12?o-h+40:null:r-(h-i.offsetWidth)/2;l!=null&&a.scrollTo({left:l,behavior:s||et()?"auto":"smooth"})}_toggleLook(){const t=this._wish&&!this._over?"pause":this._over?"again":"play";this._icon!==t&&(this._icon=t,this._toggle.innerHTML=k(t),this._toggle.setAttribute("aria-label",this._word(t)),this._big.innerHTML=k(this._over?"again":"play"),this._big.setAttribute("aria-label",this._word(this._over?"again":"play")))}_ears(){const t=d.video,e=this._store&&this._store.index,s=d.owner===this&&!!this._feed&&this._wish&&!this._drag&&t.muted,i=e?/mp4a|opus/i.test(e.type):t&&(t.audioTracks?t.audioTracks.length:t.webkitAudioDecodedByteCount)!==0;this._ear.hidden!==!(s&&i)&&(this._ear.hidden=!(s&&i),this._ear.lastElementChild.textContent=this._word("sound"))}_paint(){const t=this._aim,e=t?c()-t.since:0,s=this._bad?"trouble":this._drag?"drag":this._over?"end":this._rests()?"rest":t&&(!t.here||e>120)?"wait":this._wish?"play":"pause";this._toggleLook(),this._light(),this._ears(),this._big.classList.toggle("off",!(s==="rest"||s==="end"||this._loose&&!this._wish));const i=!!t&&e>90,a=this._frame;i!==a.hasAttribute("data-busy")&&a.toggleAttribute("data-busy",i);let h="",r=!1;if(this._bad==="gone")h=this._word("gone"),r=!0;else if(i&&e>dt){const u=this._store,p=this._feed&&this._feed.kind==="pieces"&&u;this._feed.has(t.t,t.stall?.5:.1)||t.here?h=t.stall||t.t<.3?"":this._word("going",A(t.moment?Math.round(t.moment.at):t.t)):e>25e3&&(!p||u.quiet>3)?(h=this._word("gone"),r=!0):e>5e3&&(!p||u.quiet>0||!u.bytes())?h=this._word("weak"):h=this._word("getting",this._percent(t))}const o=this._says;h&&o.firstElementChild.textContent!==h&&(o.firstElementChild.textContent=h),o.classList.toggle("on",!!h),o.classList.toggle("can",r),o.lastElementChild.hidden===r&&(o.lastElementChild.hidden=!r,o.lastElementChild.textContent=this._word("retry"));const f=r?h:i&&e>1500?this._word("getting",null):"";this._sr.textContent!==f&&(this._sr.textContent=f);const l=Math.round(this._t);if(l!==this._saidAt||s!==this._state){this._saidAt=l;const u=this._momentAt(this._t);this._strip.setAttribute("aria-valuenow",l),this._strip.setAttribute("aria-valuetext",this._word("at",A(this._t),A(this.seconds),u&&u.label))}if(this._wish!==this._wished&&(this._wished=this._wish,this._tell(this._wish?"play":"pause")),s!==this._state){this._state=s,this.dataset.state=s,this._place(!0),this._say("flick-state",{state:s,at:this._t});const u={play:"playing",wait:"waiting",drag:"seeking",end:"ended",trouble:"error"}[s];u&&this._tell(u)}if(s!=="wait"&&this._until.length)for(const u of this._until.splice(0))u()}_percent(t){const e=this._store;if(!this._feed||this._feed.kind!=="pieces")return null;if(!e.index)return 0;const s=t.stall?Math.min(K(d.video.buffered,t.t)+.07,e.index.seconds-.01):t.t,{lack:i,have:a}=e.lacks(s,this._wish?this._enough():0,this._wish?this._feed.least(s):0);return t.most=Math.max(t.most||0,Math.min(99,Math.round(100*a/(a+i))))}_tell(t){this.dispatchEvent(new Event(t))}_say(t,e){this.dispatchEvent(new CustomEvent(t,{detail:e,bubbles:!0,composed:!0}))}_note(t,e){this._say("flick-note",{what:t,...e})}}for(const n of["autoplay","loop","fill"])Object.defineProperty(y.prototype,n,{get(){return this.hasAttribute(n)},set(t){this.toggleAttribute(n,!!t)},configurable:!0,enumerable:!0});Object.assign(y,{line:_,Store:L});const $=M&&customElements.get("flick-video")||y,ct=$.words;M&&$===y&&(customElements.define("flick-video",y),addEventListener("online",()=>_.hurry()),document.addEventListener("visibilitychange",()=>{const n=d.owner,t=d.video;if(n){if(document.hidden){n._wish&&(n._wish=!1,n._loose=!0,t.pause(),n._paint());return}_.hurry(),W(),n._feed&&(n._feed.check(),t.error||n._feed.source&&n._feed.source.readyState==="closed"?n._trouble("came back to nothing",{}):t.paused&&!n._drag&&t.readyState&&(t.currentTime=t.currentTime+.001))}}));var ut=$;export{$ as FlickVideo,ut as default,ct as words};
