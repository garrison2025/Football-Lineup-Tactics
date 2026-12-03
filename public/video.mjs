// Dependency-free bounded animation encoders. GIF uses an RGB332 global palette.
export function gifEncode(width,height,frames,delay=17){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>640||height>640||frames.length<1||frames.length>121||!Number.isInteger(delay)||delay<1||delay>65535)throw Error("GIF limits exceeded");
 const chunks=[],bytes=(...v)=>chunks.push(Uint8Array.from(v)),word=n=>[n&255,n>>8&255],ascii=s=>bytes(...Array.from(s,c=>c.charCodeAt(0)));
 ascii("GIF89a");bytes(...word(width),...word(height),0xf7,0,0);const palette=new Uint8Array(768);for(let i=0;i<256;i++){palette[3*i]=Math.round((i>>5)*255/7);palette[3*i+1]=Math.round(((i>>2)&7)*255/7);palette[3*i+2]=(i&3)*85;}chunks.push(palette);
 bytes(0x21,0xff,11);ascii("NETSCAPE2.0");bytes(3,1,0,0,0);
 for(const rgba of frames){if(rgba.length!==width*height*4)throw Error("Invalid frame");bytes(0x21,0xf9,4,4,...word(delay),0,0);bytes(0x2c,0,0,0,0,...word(width),...word(height),0,8);
 // Reset every 200 literals: dictionary never crosses the 9-bit boundary.
 const n=width*height,out=new Uint8Array(Math.ceil((n+Math.ceil(n/200)+2)*9/8));let acc=0,bits=0,k=0;const write=c=>{acc|=c<<bits;bits+=9;while(bits>=8){out[k++]=acc&255;acc>>>=8;bits-=8;}};
 for(let i=0;i<n;i++){if(i%200===0)write(256);const p=i*4;write((rgba[p]&224)|((rgba[p+1]&224)>>3)|(rgba[p+2]>>6));}write(257);if(bits)out[k++]=acc&255;
 for(let i=0;i<k;i+=255){const chunk=out.subarray(i,Math.min(i+255,k));bytes(chunk.length);chunks.push(chunk);}bytes(0);
 }bytes(0x3b);return new Blob(chunks,{type:"image/gif"});
}
export async function drawSvg(canvas,svg){const url=URL.createObjectURL(new Blob([svg],{type:"image/svg+xml"}));try{const im=new Image();im.src=url;await im.decode();const ctx=canvas.getContext("2d",{willReadFrequently:true});ctx.fillStyle="#124e36";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(im,0,0,canvas.width,canvas.height);return ctx;}finally{URL.revokeObjectURL(url);}}
export function webmType(){if(typeof MediaRecorder==="undefined"||typeof HTMLCanvasElement==="undefined"||!HTMLCanvasElement.prototype.captureStream)return "";return ["video/webm;codecs=vp9","video/webm;codecs=vp8","video/webm"].find(x=>MediaRecorder.isTypeSupported(x))||"";}
export async function encodeWebm(canvas,render,count,fps,signal,progress){const type=webmType();if(!type)throw Error("WebM not supported in this browser");await render(0);const stream=canvas.captureStream(fps),rec=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:1800000}),chunks=[];let error;const done=new Promise(resolve=>{rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};rec.onerror=e=>{error=e.error||Error("Recorder failed");};rec.onstop=resolve;});try{rec.start(250);for(let i=0;i<count;i++){if(signal.aborted)throw Error("Export cancelled");await render(i);progress(i+1,count);await new Promise(r=>setTimeout(r,1000/fps));}rec.stop();await done;if(error)throw error;const blob=new Blob(chunks,{type:"video/webm"});if(!blob.size)throw Error("Empty video");return blob;}finally{if(rec.state!=="inactive"){rec.stop();await done;}stream.getTracks().forEach(t=>t.stop());}}
