import {newProject,esc,pitchSvg,presets,clamp} from "./core.mjs";
import {translate} from "./i18n.mjs";
// Original illustrative practice diagrams. x = longitudinal, y = lateral, 0..1.
const d=(name,goal,points,kind="pass")=>({name,goal,points,kind});
const drills=[
 ["Corners",[
 d("Near-post run","Time a near-post run after the taker starts.",[[.06,.03],[.17,.39],[.07,.44]]),
 d("Far-post delivery","Send the runner toward the far post; keep a covering player back.",[[.06,.03],[.19,.76],[.07,.62]]),
 d("Short corner","Use two short passes before moving the ball into the area.",[[.06,.03],[.20,.10],[.28,.27]]),
 d("Back-post arrival","Start the runner outside the box before arriving at the back post.",[[.32,.80],[.16,.68],[.08,.60]],"run"),
 d("Corner defence","Place defenders near the goal and assign a clearance outlet.",[[.12,.30],[.12,.70],[.34,.50]],"run"),
 d("Second ball","Position a receiver at the edge of the area for the second ball.",[[.10,.42],[.27,.51],[.36,.63]])]],
 ["Free kicks",[
 d("Direct attempt","Mark a shooting path from the restart position.",[[.30,.50],[.04,.50]],"run"),
 d("Indirect restart","Play a short touch before the second player moves forward.",[[.29,.45],[.25,.58],[.12,.48]]),
 d("Wide free kick","Deliver from the flank toward two different target areas.",[[.31,.10],[.10,.37],[.08,.69]]),
 d("Short free kick","Create a safe supporting angle with a short pass.",[[.42,.57],[.35,.35],[.23,.42]]),
 d("Wall positioning","Place markers to show a proposed defensive wall and cover.",[[.22,.40],[.22,.60]],"zone"),
 d("Defending the restart","Use a recovery route and identify a clearance outlet.",[[.36,.74],[.23,.58],[.45,.20]],"run")]],
 ["Passing",[
 d("Triangle passing","Create three passing angles and rotate the receiving role.",[[.62,.25],[.42,.50],[.63,.75],[.62,.25]]),
 d("Diamond passing","Play around a diamond while supporting the central player.",[[.76,.50],[.52,.22],[.28,.50],[.52,.78],[.76,.50]]),
 d("Support angle","Move into a visible supporting position after the ball travels.",[[.66,.30],[.53,.47],[.40,.32]]),
 d("Third-player run","Combine a bounce pass with a third player moving beyond.",[[.73,.25],[.50,.47],[.29,.70]]),
 d("Pass and move","Move into a new lane after releasing the ball.",[[.65,.58],[.42,.58],[.24,.35]]),
 d("Switch play","Move the ball across the pitch through a central outlet.",[[.52,.10],[.61,.50],[.39,.90]])]],
 ["Wide attacks",[
 d("Overlap","Run around the outside of a wide ball carrier.",[[.70,.14],[.45,.09],[.20,.12]],"run"),
 d("Inside run","Move from a wide starting position into the inside channel.",[[.63,.87],[.40,.68],[.18,.59]],"run"),
 d("Byline cutback","Use the byline to create a backward passing angle.",[[.12,.05],[.07,.15],[.24,.49]]),
 d("Half-space combination","Combine passes between the wide player and central support.",[[.60,.26],[.40,.35],[.20,.30]]),
 d("Weak-side run","Keep a far-side runner wide before entering the scoring area.",[[.58,.91],[.34,.80],[.14,.67]],"run"),
 d("Layoff and cross","Use a backward support pass to create a new crossing angle.",[[.24,.12],[.43,.23],[.12,.55]])]],
 ["Pressing",[
 d("Pressing trigger","Agree on a bad touch as the cue to close the ball.",[[.34,.50],[.20,.50],[.12,.60]],"run"),
 d("Touchline trap","Guide the ball toward the touchline; close the return pass.",[[.48,.24],[.35,.11],[.24,.05]],"run"),
 d("Screen passing lane","Mark the central passing lane to protect.",[[.35,.37],[.63,.63]],"zone"),
 d("Goal-kick press","Coordinate two forward runs while retaining midfield cover.",[[.37,.32],[.18,.24],[.09,.40]],"run"),
 d("Two-player press","Close from two angles without both players chasing the ball.",[[.48,.35],[.31,.50],[.48,.65]],"run"),
 d("Recover after press","Retreat to a compact supporting shape if the press is beaten.",[[.20,.50],[.44,.50],[.65,.50]],"run")]],
 ["Transitions",[
 d("Win and counter","Find a first forward pass after a recovery.",[[.73,.45],[.47,.32],[.21,.54]]),
 d("Quick outlet","Move the ball out of pressure into a supporting channel.",[[.78,.50],[.60,.16],[.33,.21]]),
 d("Recovery run","Return behind the ball toward a defensive reference point.",[[.25,.70],[.51,.60],[.79,.65]],"run"),
 d("Low block","Mark the central area that the team wants to protect.",[[.65,.25],[.89,.75]],"zone"),
 d("Mid block","Mark a compact central band and keep spacing between lines.",[[.46,.18],[.70,.82]],"zone"),
 d("Protect the box","Track a runner toward the box while retaining goal-side cover.",[[.48,.75],[.67,.65],[.83,.60]],"run")]]
];
export const trainingTemplates=drills.flatMap(([category,items],i)=>items.map((t,j)=>({...t,category,id:"drill-"+i+"-"+j})));
export function applyDrill(project,template){
 const p=structuredClone(project);p.title=template.name;
 const points=template.points,make=(type,pts,label="")=>({id:crypto.randomUUID(),type,points:pts.map(([x,y])=>({x,y})),color:"#ffd365",label});
 p.marks=template.kind==="zone"?[make("zone",points.slice(0,2))]:points.slice(1).map((b,i)=>make(template.kind,[points[i],b]));
 p.marks.push(make("ball",[points[0]]),make("text",[[.04,.08]],template.name));const distinct=[...new Map(points.map(v=>[v.join(","),v])).values()];for(const v of distinct)p.marks.push(make("cone",[[clamp(v[0]+.025),clamp(v[1]+.035)]]));p.frames=[];p.frameSeconds=[];p.frameScenes=undefined;p.layerOrder=undefined;return p;
}
// A separate coaching diagram uses only the suggested minimum participants.
export function drillBoard(template,n,locale="en"){
 if(!Number.isInteger(n)||n<2||n>11)throw Error("Invalid drill participants");const p=newProject(n,presets[n][0]),unique=[...new Map(template.points.map(v=>[v.join(","),v])).values()],center=unique.reduce((a,v)=>[a[0]+v[0]/unique.length,a[1]+v[1]/unique.length],[0,0]);
 const anchors=[...unique];for(let i=0;anchors.length<n;i++){const angle=(i+.5)*Math.PI*2/n,xy=[clamp(center[0]+Math.cos(angle)*.15,.07,.93),clamp(center[1]+Math.sin(angle)*.20,.07,.93)];if(!anchors.some(v=>Math.hypot(v[0]-xy[0],v[1]-xy[1])<.06))anchors.push(xy);else if(i>24)anchors.push(xy);}
 p.players.forEach((x,i)=>Object.assign(x,{name:"P"+(i+1),role:"P"+(i+1),x:clamp(anchors[i][0],.04,.96),y:clamp(anchors[i][1],.04,.96)}));p.title=translate(template.name,locale);
 const q=applyDrill(p,template);q.title=translate(template.name,locale);q.marks.find(m=>m.type==="text").label=q.title;return q;
}
const categories=[
 ["Starting XI",["Formation poster","Starting list","Kit feature","Compact media","Youth team"],["pitch","list","kit","media","youth"]],
 ["Substitutes",["Bench list","Starters and bench","Rotation roster","Position depth","Squad announcement"],["bench","combined","rotation","depth","announcement"]],
 ["Pre-match",["Head to head","Kick-off time","Venue card","Pre-match shape","Coach notes"],["versus","time","venue","preview","notes"]],
 ["Half-time",["Half-time score","Event summary","Substitution plan","Shape adjustment","Coach review"],["score","events","changes","shape","review"]],
 ["Full-time",["Final score","Event timeline","Formation recap","Playing time","Report summary"],["final","timeline","recap","minutes","report"]],
 ["Player feature",["Player of the match","Rating","Key event","Captain","Thank you"],["mvp","rating","key","captain","thanks"]]
];
export const graphicTemplates=categories.flatMap(([category,names,kinds],i)=>names.map((name,j)=>({category,name,kind:kinds[j],id:"graphic-"+i+"-"+j})));
export function graphicSvg(p,t,{ratio="1:1",opponent="",score="",subtitle="",detail="",playerId="",locale="en",themeMode="original",bg1="#0b231e",bg2="#195b44",customAccent="#c7f477",layout={},layers={}}={}){
 const L=s=>translate(s,locale);const [w,h]=ratio==="16:9"?[1920,1080]:ratio==="4:5"?[1080,1350]:ratio==="9:16"?[1080,1920]:[1080,1080],margin=64,available=w-margin*2,fit=esc;
 const players=p.players.filter(x=>x.side==="home"),starters=players.filter(x=>!x.bench),bench=players.filter(x=>x.bench),selected=players.find(x=>x.id===playerId)||starters[0];
 const themes=[["#0b231e","#195b44","#c7f477"],["#111d31","#244f85","#8bd5ff"],["#2c1a12","#85432b","#ffc46b"],["#251b33","#623d86","#d4b4ff"],["#142626","#2d6765","#9af4e5"],["#26251b","#74682c","#f7e180"]],original=themes[Math.max(0,categories.findIndex(c=>c[0]===t.category))],color=v=>/^#[0-9a-f]{6}$/i.test(v),theme=themeMode==="team"?["#10251e",p.home,p.gk]:themeMode==="custom"&&[bg1,bg2,customAccent].every(color)?[bg1,bg2,customAccent]:original,accent=theme[2];
 const text=(x,y,v,size=36,color="#edf8f2",weight=500,maxWidth=w-x-margin)=>{const original=String(v),chars=Array.from(original),limit=Math.max(1,Math.min(maxWidth,w-x-12)),units=c=>/\s/u.test(c)?.35:/[ilI1.,:!|]/u.test(c)?.42:/[MW@#%&]/u.test(c)?1.12:c.codePointAt(0)>255?1.15:.84;let value=chars.slice(0,120),measure=()=>value.reduce((a,c)=>a+units(c),0),fontSize=Math.max(12,Math.min(size,limit/Math.max(1,measure())));if(measure()*fontSize>limit||value.length<chars.length){while(value.length&&((measure()+1.15)*fontSize>limit||value.length>=120))value.pop();value.push("…");}const expected=measure()*fontSize;return '<text x="'+x+'" y="'+y+'" font-family="system-ui,sans-serif" font-size="'+fontSize+'" font-weight="'+weight+'" fill="'+color+'"'+(expected>limit*.90?' textLength="'+Math.max(1,Math.min(limit,expected)).toFixed(2)+'" lengthAdjust="spacingAndGlyphs"':'')+'><title>'+fit(original)+'</title>'+fit(value.join(""))+'</text>';};
 let s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'"><defs><linearGradient id="poster-gradient" x1="0" y1="0" x2="1" y2="1"><stop stop-color="'+theme[0]+'"/><stop offset="1" stop-color="'+theme[1]+'"/></linearGradient><pattern id="poster-grid" width="64" height="64" patternUnits="userSpaceOnUse"><path d="M0 64V0H64" fill="none" stroke="#fff" stroke-opacity=".035"/></pattern></defs><rect width="100%" height="100%" fill="url(#poster-gradient)"/><rect width="100%" height="100%" fill="url(#poster-grid)"/><path d="M'+(w*.64)+' 0H'+w+'V'+h+'H'+(w*.24)+'Z" fill="'+theme[1]+'" opacity=".28"/><rect x="0" y="0" width="100%" height="12" fill="'+accent+'"/><rect x="'+margin+'" y="'+(h-93)+'" width="'+available+'" height="1" fill="#fff" opacity=".2"/>';
 const header=layout.header||"left",offset=Math.max(-20,Math.min(35,Number(layout.headerY)||0)),footer=Math.max(-35,Math.min(20,Number(layout.footerY)||0)),headerText=(y,value,size,color,weight)=>{const raw=text(margin,y+offset,value,size,color,weight);if(header==="left")return raw;return raw.replace('x="'+margin+'"','x="'+(header==="center"?w/2:w-margin)+'" text-anchor="'+(header==="center"?"middle":"end")+'"');};const layer=(key,content)=>{const v=layers[key];if(v?.hidden)return "";if(!v)return content;const x=Math.max(-20,Math.min(20,Number(v.x)||0))*w/100,y=Math.max(-20,Math.min(20,Number(v.y)||0))*h/100,scale=Math.max(.5,Math.min(1.25,Number(v.scale)||1));return '<g data-poster-layer="'+key+'" transform="translate('+x+' '+y+') translate('+w/2+' '+h/2+') scale('+scale+') translate('+(-w/2)+' '+(-h/2)+')">'+content+'</g>';};s+=layer("header",headerText(88,L(t.category).toUpperCase(),25,accent,800)+headerText(150,L(t.name),54,"#fff",800)+headerText(202,p.title,34,"#edf8f2",500))+layer("footer",text(margin,h-42+footer,subtitle,25,"#c5dbd0"));
 const panel=(x,y,ww,hh,opacity=.09)=>'<rect x="'+x+'" y="'+y+'" width="'+ww+'" height="'+hh+'" rx="18" fill="#fff" fill-opacity="'+opacity+'" stroke="#fff" stroke-opacity=".12"/>';
 const label=(x,y,v,max=available)=>text(x,y,L(v),24,accent,750,max);
 const empty=(message,x=margin,y=285,ww=available)=>{s+=panel(x,y,ww,190,.06)+text(x+22,y+82,L(message),38,"#fff",750,ww-44);};
 const list=(arr,x,y,ww=available,cols=1)=>{if(!arr.length){empty("No substitutes added",x,y,ww);return;}const cw=ww/cols,max=Math.min(arr.length,cols*Math.floor((h-y-140)/46)),rows=Math.ceil(max/cols);for(let i=0;i<max;i++){const pl=arr[i],col=Math.floor(i/rows),row=i%rows,xx=x+col*cw,yy=y+row*46;s+=panel(xx,yy,cw-12,40,row%2?.045:.09)+text(xx+10,yy+28,pl.number,23,accent,800,44)+text(xx+63,yy+28,pl.name+" · "+pl.role,25,"#edf8f2",600,cw-76);}if(max<arr.length)s+=text(x,h-110,"+"+(arr.length-max),20,accent,700);};
 const field=(x,y,ww,hh)=>{const q={...p,orientation:"vertical"},inner=pitchSvg(q).replace(/^<svg[^>]*>/,"").replace(/<\/svg>$/,"");s+='<svg x="'+x+'" y="'+y+'" width="'+ww+'" height="'+hh+'" viewBox="0 0 560 800">'+inner+'</svg>';};
 const stat=(x,y,ww,value,title)=>{s+=panel(x,y,ww,120)+label(x+18,y+32,title,ww-36)+text(x+18,y+90,value,52,"#fff",800,ww-36);};
 const half=available/2-12;
 const side=(title)=>{const fw=Math.min(available*.55,(h-340)*.7),fh=fw/.7,xx=margin+fw+26,ww=available-fw-26;field(margin,255,fw,fh);s+=label(xx,285,title,ww)+text(xx,345,p.preset,52,"#fff",850,ww);list(starters,xx,375,ww);};
 const portrait=(kind)=>{const k=["kit","mvp","rating","key","captain","thanks"].indexOf(kind),cx=k===2||k===5?w*.7:w*.28,cy=k===0?410:475,xx=cx>w/2?margin:w*.51,ww=w*.42,shirt="M-55 -90 -115 -55 -86 5 -60 -9 -60 92 60 92 60 -9 86 5 115 -55 55 -90 30 -73Q0 -47 -30 -73Z",color=selected?.role==="GK"?p.gk:p.home,rgb=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4),ink=.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]>.179?"#11231b":"#fff";s+='<g transform="translate('+cx+' '+cy+')">'+(k!==0&&selected?.photo?'<image href="'+esc(selected.photo)+'" x="-150" y="-150" width="300" height="300" preserveAspectRatio="xMidYMid slice"/>':(k===2?'<rect x="-165" y="-165" width="330" height="330" rx="40" fill="#000" opacity=".22"/>':'<circle r="160" fill="#000" opacity=".22" stroke="'+accent+'" stroke-width="2"/>')+'<path d="'+shirt+'" fill="'+color+'" stroke="#111" stroke-width="3"/><text y="28" text-anchor="middle" font-family="system-ui" font-weight="850" font-size="'+Math.min(65,110/Math.max(1,Array.from(selected?.number||"—").length*.8))+'" fill="'+ink+'">'+esc(selected?.number||"—")+'</text>')+'</g>'+label(xx,350,t.name,ww)+text(xx,435,selected?.name||L("Select player"),65,"#fff",800,ww)+text(xx,510,kind==="kit"?L(p.kit==="stripe"?"Stripes":p.kit==="split"?"Split":"Solid"):kind==="rating"?(p.report?.rating?.[selected?.id]!==undefined?String(p.report.rating[selected.id]):detail||"—"):detail||selected?.role||"—",40,accent,700,ww);if(k===4&&selected?.captain)s+=text(xx,585,"C",70,accent,850,ww);};
 const events=p.events.filter(e=>players.some(x=>x.id===e.player));
 const eventRows=(arr,vertical=false)=>{if(!arr.length){empty("No events recorded");return;}const sorted=arr.slice().sort((a,b)=>parseFloat(a.minute)-parseFloat(b.minute)),max=Math.min(sorted.length,Math.floor((h-370)/56));if(vertical)s+='<path d="M'+(margin+22)+' 288V'+(288+max*56)+'" stroke="'+accent+'" stroke-width="3"/>';sorted.slice(0,max).forEach((ev,i)=>{const y=275+i*56;s+=panel(margin+(vertical?42:0),y,available-(vertical?42:0),48)+text(margin+(vertical?55:14),y+33,ev.minute+"'",26,accent,800,65)+text(margin+(vertical?140:100),y+33,(players.find(x=>x.id===ev.player)?.name||"")+" · "+L(ev.type),30,"#fff",650,available-150);if(vertical)s+='<circle cx="'+(margin+22)+'" cy="'+(y+24)+'" r="6" fill="'+accent+'"/>';});};
 const big=(title,value)=>{s+=panel(margin,280,available,340)+label(margin+30,338,title)+text(margin+30,478,value||"—",124,"#fff",850,available-60)+text(margin+30,570,detail,35,accent,650,available-60);};
 const bodyStart=s.length;
 switch(t.kind){
 case "pitch":side("Starting XI");break;
 case "list":stat(margin,265,half,String(starters.length),"Starters");stat(margin+half+24,265,half,p.preset,"Formation");list(starters,margin,416,available,2);break;
 case "kit":case "mvp":case "rating":case "key":case "captain":case "thanks":portrait(t.kind);break;
 case "media":field(margin+available*.18,248,available*.64,h-375);s+=label(margin,h-120,p.count+"v"+p.count+" · "+p.preset);break;
 case "youth":stat(margin,250,half,p.count+"v"+p.count,"Format");stat(margin+half+24,250,half,String(bench.length),"Substitutes");field(margin,392,available,h-515);break;
 case "bench":s+=label(margin,265,"Substitutes");list(bench,margin,290,available,2);break;
 case "combined":s+=label(margin,265,"Starters",half)+label(margin+half+24,265,"Substitutes",half);list(starters,margin,290,half);list(bench,margin+half+24,290,half);break;
 case "rotation":stat(margin,260,half,String(starters.length),"Starters");stat(margin+half+24,260,half,String(bench.length),"Substitutes");list([...starters,...bench],margin,408,available,2);break;
 case "depth":{const roles=[...new Set(players.map(x=>x.role))];roles.slice(0,8).forEach((role,i)=>{const y=264+i*75,active=starters.filter(x=>x.role===role),reserve=bench.filter(x=>x.role===role);s+=panel(margin,y,available,64)+label(margin+14,y+38,role,110)+text(margin+140,y+38,active.map(x=>x.name).join(", ")||"—",28,"#fff",650,available*.47)+text(margin+available*.67,y+38,reserve.map(x=>x.name).join(", ")||"—",24,accent,600,available*.30);});break;}
 case "announcement":list(players,margin,300,available,3);break;
 case "versus":s+=panel(margin,280,half,300)+panel(margin+half+24,280,half,300)+text(margin+22,405,p.title,64,"#fff",850,half-44)+text(margin+half+46,405,opponent||"—",64,"#fff",850,half-44)+text(w/2-30,543,"VS",50,accent,850,80)+text(margin,680,detail,32);break;
 case "time":big("Kick-off time",detail);s+=text(margin,685,opponent,45);break;
 case "venue":s+=panel(margin,270,available,350)+'<path d="M'+(margin+95)+' 338c-50 0-67 60-25 105l25 30 25-30c42-45 25-105-25-105Z" fill="'+accent+'"/>'+text(margin+180,410,detail||"—",66,"#fff",850,available-210)+text(margin+180,480,opponent,32);break;
 case "preview":side(opponent||"Pre-match shape");break;
 case "notes":case "review":s+=panel(margin,270,available,h-400,.06)+label(margin+30,320,t.name)+text(margin+30,405,detail||L("Add your own notes"),42,"#fff",650,available-60);break;
 case "score":big("Half-time score",score);s+=text(margin,685,opponent,40);break;
 case "events":eventRows(events);break;
 case "changes":s+=label(margin,260,"Substitution plan");list(bench,margin,295,available,2);break;
 case "shape":field(margin+available*.18,246,available*.64,h-375);s+=label(margin,h-120,p.preset);break;
 case "final":big("Final score",score);s+=text(margin,690,p.title+" / "+opponent,40);break;
 case "timeline":eventRows(events,true);break;
 case "recap":side("Formation recap");break;
 case "minutes":s+=label(margin,270,"Playing time")+text(margin,315,detail||L("Add your own notes"),34);list(players,margin,360,available,2);break;
 case "report":stat(margin,258,half,String(events.length),"Match events");stat(margin+half+24,258,half,p.preset,"Formation");s+=panel(margin,410,available,270)+text(margin+24,495,detail||L("Add your own notes"),38,"#fff",650,available-48);break;
 default:empty("Add your own notes");
 }
 return s.slice(0,bodyStart)+layer("body",s.slice(bodyStart))+"</svg>";
}
