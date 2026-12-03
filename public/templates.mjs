import {newProject,esc,pitchSvg} from "./core.mjs";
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
 p.marks.push(make("ball",[points[0]]),make("text",[[.04,.08]],template.name));return p;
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
export function graphicSvg(p,t,{ratio="1:1",opponent="",score="",subtitle="",detail="",playerId=""}={}){
 const [w,h]=ratio==="16:9"?[1920,1080]:ratio==="4:5"?[1080,1350]:[1080,1080],margin=64,available=w-margin*2,fit=esc;
 const players=p.players.filter(x=>x.side==="home"),starters=players.filter(x=>!x.bench),bench=players.filter(x=>x.bench),selected=players.find(x=>x.id===playerId)||starters[0];
 const themes=[["#0b231e","#195b44","#c7f477"],["#111d31","#244f85","#8bd5ff"],["#2c1a12","#85432b","#ffc46b"],["#251b33","#623d86","#d4b4ff"],["#142626","#2d6765","#9af4e5"],["#26251b","#74682c","#f7e180"]],theme=themes[Math.max(0,categories.findIndex(c=>c[0]===t.category))],accent=theme[2];
 const text=(x,y,v,size=36,color="#edf8f2",weight=500,maxWidth=w-x-margin)=>{const value=String(v).slice(0,64),fontSize=Math.max(12,Math.min(size,maxWidth/(Math.max(1,value.length)*.64)));return '<text x="'+x+'" y="'+y+'" font-family="system-ui,sans-serif" font-size="'+fontSize+'" font-weight="'+weight+'" fill="'+color+'">'+fit(value)+'</text>';};
 let s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'"><defs><linearGradient id="poster-gradient" x1="0" y1="0" x2="1" y2="1"><stop stop-color="'+theme[0]+'"/><stop offset="1" stop-color="'+theme[1]+'"/></linearGradient><pattern id="poster-grid" width="64" height="64" patternUnits="userSpaceOnUse"><path d="M0 64V0H64" fill="none" stroke="#fff" stroke-opacity=".035"/></pattern></defs><rect width="100%" height="100%" fill="url(#poster-gradient)"/><rect width="100%" height="100%" fill="url(#poster-grid)"/><path d="M'+(w*.64)+' 0H'+w+'V'+h+'H'+(w*.24)+'Z" fill="'+theme[1]+'" opacity=".28"/><rect x="0" y="0" width="100%" height="12" fill="'+accent+'"/><rect x="'+margin+'" y="'+(h-93)+'" width="'+available+'" height="1" fill="#fff" opacity=".2"/>';
 s+=text(margin,88,t.category.toUpperCase(),25,accent,800)+text(margin,150,t.name,54,"#fff",800)+text(margin,202,p.title,34)+text(margin,h-42,subtitle,25,"#c5dbd0");
 const list=(arr,x,y,cols=1)=>{const cw=(available/cols),max=Math.min(arr.length,cols*Math.floor((h-y-90)/42));for(let i=0;i<max;i++){const pl=arr[i],c=Math.floor(i/Math.max(1,Math.ceil(max/cols))),row=i%Math.max(1,Math.ceil(max/cols));const xx=x+c*cw,yy=y+row*42;s+='<rect x="'+xx+'" y="'+(yy-28)+'" width="'+(cw-12)+'" height="38" rx="6" fill="#ffffff" opacity="'+(row%2?".045":".085")+'"/>'+text(xx+12,yy,pl.number,23,accent,800,46)+text(xx+67,yy,pl.name+" · "+pl.role,25,"#edf8f2",600,cw-85);}};
 const pitch=()=>{const ph=Math.min(h-300,720),pw=ph*560/800;const q={...p,orientation:"vertical"},inner=pitchSvg(q).replace(/^<svg[^>]*>/,"").replace(/<\/svg>$/,"");s+='<svg x="'+(w-pw)/2+'" y="235" width="'+pw+'" height="'+ph+'" viewBox="0 0 560 800">'+inner+'</svg>';};
 if(["pitch","preview","shape","recap","youth","media"].includes(t.kind)){pitch();s+=text(margin,h-112,p.count+"v"+p.count+" · "+p.preset,26,accent,750);if(t.kind==="preview"||t.kind==="recap")s+=text(margin,230,opponent,22,accent,650);}
 else if(t.kind==="list"||t.kind==="announcement")list(starters,margin,285,2);
 else if(t.kind==="bench")list(bench,margin,285,2);
 else if(t.kind==="combined"||t.kind==="depth"||t.kind==="rotation"){list(players.map(x=>({...x,role:x.bench?"SUB":x.role})),margin,285,2);}
 else if(["versus","time","venue","score","final"].includes(t.kind)){const cardY=280,cardW=(available-36)/2;s+='<rect x="'+margin+'" y="'+cardY+'" width="'+available+'" height="370" rx="22" fill="#000" opacity=".22"/><path d="M'+w/2+' 300V625" stroke="#fff" opacity=".2"/>'+text(margin+25,370,p.title,44,"#fff",800,cardW-42)+text(w/2+25,370,opponent||"—",44,"#fff",800,cardW-42);if(["score","final"].includes(t.kind)){s+=text(margin+25,535,score||"—",116,accent,850,available-50)+text(margin+25,610,detail,30);}else{s+=text(margin+25,505,t.kind==="versus"?"VS":detail||"—",78,accent,800,available-50)+text(margin+25,610,t.kind==="versus"?detail:score,28);}}
 else if(["mvp","rating","key","captain","thanks","kit"].includes(t.kind)){const shirt="M-55 -90 -115 -55 -86 5 -60 -9 -60 92 60 92 60 -9 86 5 115 -55 55 -90 30 -73Q0 -47 -30 -73Z";s+='<g transform="translate('+w/2+' 455)"><circle r="160" fill="#000" opacity=".22" stroke="'+accent+'" stroke-width="2"/><path d="'+shirt+'" fill="'+p.home+'" stroke="#111" stroke-width="3"/><text y="28" text-anchor="middle" font-family="system-ui" font-weight="850" font-size="65" fill="#10221f">'+esc(selected?.number||"—")+'</text></g>'+text(margin,690,selected?.name||"Select player",64,"#fff",800)+text(margin,750,detail||selected?.role||"",38,accent,700);}
 else if(["events","timeline","report","minutes","changes"].includes(t.kind)){const ev=p.events.slice(0,12);ev.forEach((e,i)=>{if(285+i*43<h-90)s+=text(margin,285+i*43,e.minute+"'  "+(players.find(x=>x.id===e.player)?.name||"")+" · "+e.type,30);});if(!ev.length)s+=text(margin,300,detail||"No events recorded",38);}
 else s+=text(margin,350,detail||"Add your own notes",42);
 return s+"</svg>";
}
