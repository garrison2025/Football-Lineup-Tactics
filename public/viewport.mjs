// View-only crop/zoom; normalized object geometry is never mutated.
export function viewBoxFor(orientation,mode="full",zoom=1,px=.5,py=.5){const horizontal=orientation==="horizontal",w=horizontal?800:560,h=horizontal?560:800;if(!["full","first","second"].includes(mode)||!Number.isFinite(zoom))throw Error("Invalid view");let x=0,y=0,bw=w,bh=h;if(mode!=="full"){if(horizontal){bw=440;x=mode==="second"?360:0;}else{bh=440;y=mode==="second"?360:0;}}zoom=Math.max(1,Math.min(3,zoom));const vw=bw/zoom,vh=bh/zoom;return [x+(bw-vw)*Math.max(0,Math.min(1,px)),y+(bh-vh)*Math.max(0,Math.min(1,py)),vw,vh];}

/** Crop the exported document, not the saved normalized project coordinates. */
export function cropPitchSvg(svg,orientation,mode="full"){
 if(mode==="full")return svg;
 const [x,y,w,h]=viewBoxFor(orientation,mode);
 if(!/^<svg\b/.test(svg)||!/<\/svg>$/.test(svg))throw Error("Invalid pitch SVG");
 const nested=svg.replace(/^<svg[^>]*>/,'<svg x="0" y="0" width="'+w+'" height="'+h+'" viewBox="'+[x,y,w,h].join(" ")+'" overflow="hidden">');
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'" role="img">'+nested+'</svg>';
}
export function croppedExportSize(orientation,mode,longEdge){const [,,w,h]=viewBoxFor(orientation,mode);return [Math.round(w/Math.max(w,h)*longEdge),Math.round(h/Math.max(w,h)*longEdge)];}
