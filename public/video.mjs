// Dependency-free bounded animation encoders. GIF uses an RGB332 global palette.
export function createGifEncoder(width,height,delay=17){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>640||height>640||!Number.isInteger(delay)||delay<1||delay>65535)throw Error("GIF limits exceeded");
 let count=0,finished=false;
 const chunks=[],bytes=(...v)=>chunks.push(Uint8Array.from(v)),word=n=>[n&255,n>>8&255],ascii=s=>bytes(...Array.from(s,c=>c.charCodeAt(0)));
 ascii("GIF89a");bytes(...word(width),...word(height),0xf7,0,0);const palette=new Uint8Array(768);for(let i=0;i<256;i++){palette[3*i]=Math.round((i>>5)*255/7);palette[3*i+1]=Math.round(((i>>2)&7)*255/7);palette[3*i+2]=(i&3)*85;}chunks.push(palette);
 bytes(0x21,0xff,11);ascii("NETSCAPE2.0");bytes(3,1,0,0,0);
 function addFrame(rgba){if(finished||count>=121)throw Error("GIF limits exceeded");if(rgba.length!==width*height*4)throw Error("Invalid frame");count++;bytes(0x21,0xf9,4,4,...word(delay),0,0);bytes(0x2c,0,0,0,0,...word(width),...word(height),0,8);
 // Reset every 200 literals: dictionary never crosses the 9-bit boundary.
 const n=width*height,out=new Uint8Array(Math.ceil((n+Math.ceil(n/200)+2)*9/8));let acc=0,bits=0,k=0;const write=c=>{acc|=c<<bits;bits+=9;while(bits>=8){out[k++]=acc&255;acc>>>=8;bits-=8;}};
 for(let i=0;i<n;i++){if(i%200===0)write(256);const p=i*4;write((rgba[p]&224)|((rgba[p+1]&224)>>3)|(rgba[p+2]>>6));}write(257);if(bits)out[k++]=acc&255;
 for(let i=0;i<k;i+=255){const chunk=out.subarray(i,Math.min(i+255,k));bytes(chunk.length);chunks.push(chunk);}bytes(0);
 }
 function finish(){if(finished||!count)throw Error("GIF has no frames or is already finished");finished=true;bytes(0x3b);return new Blob(chunks,{type:"image/gif"});}
 return {addFrame,finish};
}
export function gifEncode(width,height,frames,delay=17){const encoder=createGifEncoder(width,height,delay);for(const frame of frames)encoder.addFrame(frame);return encoder.finish();}
// The same static module doubles as a worker, so the existing offline cache includes it.
if(typeof WorkerGlobalScope!=="undefined"&&globalThis instanceof WorkerGlobalScope){
 let encoder;
 globalThis.onmessage=({data:m})=>{try{if(m.type==="init")encoder=createGifEncoder(m.width,m.height,m.delay);else if(m.type==="frame")encoder.addFrame(new Uint8ClampedArray(m.buffer));else if(m.type==="finish"){globalThis.postMessage({ok:true,blob:encoder.finish()});return;}else throw Error("Unknown GIF worker message");globalThis.postMessage({ok:true});}catch(e){globalThis.postMessage({ok:false,error:String(e.message||e)});}};
}
export async function encodeGifFrames(width,height,count,delay,render,signal,progress=()=>{}){
 if(!Number.isInteger(count)||count<1||count>121)throw Error("GIF limits exceeded");
 if(signal.aborted)throw Error("Export cancelled");
 let worker=null;
 const send=(message,transfer=[])=>new Promise((resolve,reject)=>{const clean=()=>{clearTimeout(timer);signal.removeEventListener("abort",abort);worker.onmessage=null;worker.onerror=null;};const fail=e=>{clean();reject(e);};const abort=()=>fail(Error("Export cancelled"));const timer=setTimeout(()=>fail(Error("GIF worker timed out")),15000);signal.addEventListener("abort",abort,{once:true});worker.onmessage=({data})=>{clean();data.ok?resolve(data):reject(Error(data.error||"GIF worker failed"));};worker.onerror=()=>fail(Error("GIF worker failed"));try{worker.postMessage(message,transfer);}catch(e){fail(e);}});
 try{if(typeof Worker!=="undefined"){try{worker=new Worker(new URL(import.meta.url),{type:"module"});await send({type:"init",width,height,delay});}catch(e){worker?.terminate();worker=null;if(signal.aborted)throw e;}}
 const encoder=worker?null:createGifEncoder(width,height,delay);
 for(let i=0;i<count;i++){if(signal.aborted)throw Error("Export cancelled");const rgba=await render(i);if(signal.aborted)throw Error("Export cancelled");if(worker){const buffer=rgba.byteOffset===0&&rgba.byteLength===rgba.buffer.byteLength?rgba.buffer:rgba.slice().buffer;await send({type:"frame",buffer},[buffer]);}else {encoder.addFrame(rgba);await new Promise(r=>setTimeout(r,0));}progress(i+1,count);}
 if(signal.aborted)throw Error("Export cancelled");return worker?(await send({type:"finish"})).blob:encoder.finish();
 }finally{worker?.terminate();}
}
export async function drawSvg(canvas,svg){const url=URL.createObjectURL(new Blob([svg],{type:"image/svg+xml"}));try{const im=new Image();im.src=url;await im.decode();const ctx=canvas.getContext("2d");ctx.fillStyle="#124e36";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(im,0,0,canvas.width,canvas.height);return ctx;}finally{URL.revokeObjectURL(url);}}
export function webmType(){if(typeof MediaRecorder==="undefined"||typeof HTMLCanvasElement==="undefined"||!HTMLCanvasElement.prototype.captureStream)return "";return ["video/webm;codecs=vp8","video/webm;codecs=vp9","video/webm"].find(x=>MediaRecorder.isTypeSupported(x))||"";}
function bounded(work,ms,signal,label){return new Promise((resolve,reject)=>{let timer;const finish=(fn,v)=>{clearTimeout(timer);signal?.removeEventListener("abort",abort);fn(v);};const abort=()=>finish(reject,Error("Export cancelled"));if(signal?.aborted){abort();return;}signal?.addEventListener("abort",abort,{once:true});timer=setTimeout(()=>finish(reject,Error(label)),ms);Promise.resolve(work).then(v=>finish(resolve,v),e=>finish(reject,e));});}
async function recordWebm(canvas,render,count,fps,signal,progress,{manual=false,type=webmType()}={}){
 if(!type)throw Error("WebM not supported in this browser");
 if(!Number.isInteger(count)||count<2||count>241||!Number.isFinite(fps)||fps<1||fps>30)throw Error("Invalid video frame limits");
 if(signal.aborted)throw Error("Export cancelled");
 await bounded(Promise.resolve().then(()=>render(0)),3000,signal,"Video frame decode timed out");
 const stream=canvas.captureStream(manual?0:fps);let rec;const chunks=[];
 try{
  rec=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:Math.max(1800000,Math.min(6000000,canvas.width*canvas.height*6))});
  let stopped=false,recordError=null,settle,started;const ready=new Promise(resolve=>{started=resolve;});
  const done=new Promise(resolve=>{settle=resolve;});
  rec.onstart=()=>started();rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
  rec.onerror=e=>{recordError=e.error||Error("Recorder failed");started();settle();};
  rec.onstop=()=>{stopped=true;settle();};
  rec.start();await bounded(ready,4000,signal,"Video recorder start timed out");if(recordError)throw recordError;
  const track=stream.getVideoTracks()[0];if(!track)throw Error("No video capture track");
  for(let i=0;i<count;i++){
   if(signal.aborted)throw Error("Export cancelled");if(recordError)throw recordError;if(rec.state!=="recording")throw Error("Recorder stopped unexpectedly");
   await bounded(Promise.resolve().then(()=>render(i)),3000,signal,"Video frame decode timed out");
   if(manual&&!track.requestFrame)throw Error("Manual capture unsupported");track.requestFrame?.();progress(i+1,count);
   await bounded(new Promise(r=>setTimeout(r,1000/fps)),2000,signal,"Video frame timer timed out");
  }
  // Let the compositor/encoder consume the final canvas update before stop.
  await bounded(new Promise(r=>setTimeout(r,Math.max(250,2000/fps))),2000,signal,"Video final frame timed out");
  if(rec.state==="recording")rec.stop();
  await bounded(done,5000,signal,"Video recorder stop timed out");
  if(recordError)throw recordError;if(!stopped)throw Error("Video recording did not finish");
  const blob=new Blob(chunks,{type:"video/webm"});if(blob.size<4)throw Error("Empty video");
  const magic=new Uint8Array(await blob.slice(0,4).arrayBuffer());if(magic.join(",")!=="26,69,223,163")throw Error("Invalid WebM output");
  return blob;
 }finally{if(rec&&rec.state!=="inactive"){try{rec.stop();}catch{}}stream.getTracks().forEach(t=>t.stop());}
}

export async function encodeWebm(canvas,render,count,fps,signal,progress=()=>{}){
 const type=webmType();if(!type)throw Error("WebM not supported in this browser");
 // An attached canvas avoids capture starvation in some compositors. It is visually offscreen, not display:none.
 const wasConnected=canvas.isConnected,oldStyle=canvas.getAttribute("style"),oldAria=canvas.getAttribute("aria-hidden");
 if(!wasConnected){canvas.setAttribute("aria-hidden","true");Object.assign(canvas.style,{position:"fixed",left:"-10000px",top:"0",width:"1px",height:"1px",pointerEvents:"none"});document.body.append(canvas);}
 try{try{return await recordWebm(canvas,render,count,fps,signal,progress,{manual:true,type});}catch(e){if(signal.aborted)throw e;progress(0,count);const alternate=["video/webm;codecs=vp9","video/webm;codecs=vp8","video/webm"].find(x=>x!==type&&MediaRecorder.isTypeSupported(x))||type;return await recordWebm(canvas,render,count,fps,signal,progress,{manual:false,type:alternate});}}finally{if(!wasConnected){canvas.remove();if(oldStyle===null)canvas.removeAttribute("style");else canvas.setAttribute("style",oldStyle);if(oldAria===null)canvas.removeAttribute("aria-hidden");else canvas.setAttribute("aria-hidden",oldAria);}}
}
