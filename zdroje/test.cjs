const fs = require('fs'),
  path = require('path');
let src = ['world', 'render', 'fx', 'play']
  .map((f) => fs.readFileSync(path.join(__dirname, f + '.js'), 'utf8'))
  .join('\n');
let setup = `
let settings={quality:'lite',motion:false},hints=[],finished=null,document={getElementById:()=>({getContext:()=>({})})},touchMove={x:0,y:0},audio={play(){}};function hint(m){hints.push(m)};function finish(won){finished=won};`;
let script = `
background=()=>{};updateMap=()=>{};
let traceIt=()=>{syncCam(0);camera();let d=aim();return d.toFixed(2)+' : '+(hitTarget?hitTarget.big?'gold':'red':'--')};
let log=console.log;
function run(t,hz=120){for(let i=0;i<Math.round(t*hz);i++)step(1/hz)}
function reset(n=0,b=false){keys={};hints=[];finished=null;resetGame(n,b)}
let pstr=()=>[player.x,player.y,player.z,player.vx,player.vy,player.vz].map(x=>x.toFixed(2)).join(',')+' '+(player.on?'on':'off');
function look(x,z,y=39){let p=player;p.yaw=Math.atan2(x-p.x,p.z-z);p.pitch=Math.atan2(y-(p.y+3.03),Math.hypot(x-p.x,p.z-z))}
`;
new Function(
  setup +
    src +
    script +
    `

// Logické testy běží bez grafického ovladače. Výkon měří samostatně prohlížeč.
function verify(value,description){if(!value)throw Error(description)}
reset(0);run(.1);
let copy=V.slice();
shoot();run(.8);
verify(progress===1&&bestCombo===4&&score===1400,'Řetěz po prvním pulsu');
let before=score;
echo();verify(!Buffer.compare(copy,V)&&score===before,'Návrat terénu se zachováním bodů');
// Po dlouhém letu je první uložené místo na zemi mladší než kráter.
reset(0,true);fly=true;run(5);
look(cores[0].x,cores[0].z);const airborne=V.slice();
shoot();run(.8);fly=false;run(.2);
verify(player.on && Buffer.compare(airborne,V)!==0,'Přistání po zásahu za letu');
echo();verify(Buffer.compare(airborne,V)===0,'Obnova zásahu za letu po přistání');
reset(0,true);run(.4);player.pitch=-.81;const built=V.slice();place();run(.25);
verify(Buffer.compare(built,V)!==0,'Stavba');echo();verify(Buffer.compare(built,V)===0,'Vrácení stavby');
reset(0);run(.5);player.y=-1;run(.025);
verify(player.y>=28&&rewindAt>sim,'Automatická záchrana');
for(let id=0;id<3;id++){reset(id);run(.1);timeLeft=.02;run(.08);verify(finished===false,'Časový limit')}
log('OK · První řetěz, návrat, stavba, pád a časové limity');


{
let assert=(b,m)=>{if(!b)throw Error(m)};
let rayMisses=0,raysCompared=0,collides=0,collideMisses=0;
for(let n=0;n<3;n++){
 reset(n,true);
 for(let i=0;i<20000;i++){
 let x=rand()*160,y=rand()*70,z=rand()*160,brute=false;
 for(let a=floor(x-.55);a<=floor(x+.55);a++)for(let b=floor(z-.55);b<=floor(z+.55);b++)for(let c=floor(y+.0001);c<=floor(y+3.44);c++){if(get(a,c,b))brute=true}
 collides++;
 if(collide(x,y,z)!==brute)collideMisses++;
 }
 for(let i=0;i<1000;i++){
 Object.assign(cam,{x:rand()*160,y:rand()*40+20,z:rand()*160,yaw:rand()*6.282,pitch:rand()*3-1.5});
 camera();let d=trace(36),goal=36;
 for(let j=0;j<=36;j+=.007){if(get(floor(cam.x+cam.fx*j),floor(cam.y+cam.fy*j),floor(cam.z+cam.fz*j))){goal=j;break}}
 raysCompared++;
 if(d>goal+.00001||d<goal-.0071&&!get(floor(cam.x+cam.fx*(d+.0001)),floor(cam.y+cam.fy*(d+.0001)),floor(cam.z+cam.fz*(d+.0001))))rayMisses++;
 }
 for(let pass=0;pass<5;pass++){
 run(.1);let copy=V.slice(),copyL=low.slice(),copyH=high.slice(),copyY=topY.slice();
 for(let i=0;i<25;i++){
 blast(floor(rand()*159)+.5,rand()*35+10,rand()*159,rand()*10+4,0);
 }
 echo();
 assert(Buffer.compare(copy,V)===0,'V');
 assert(Buffer.compare(new Uint8Array(copyL.buffer),new Uint8Array(low.buffer))===0,'low');
 assert(Buffer.compare(new Uint8Array(copyH.buffer),new Uint8Array(high.buffer))===0,'high');
 assert(Buffer.compare(copyY,topY)===0,'top');
 run(4.5);
 }
 log('level',n,'checks',collideMisses,collides,rayMisses,raysCompared);
}

verify(!rayMisses && !collideMisses,"Neshoda s referenční metodou");
}
for(let n=0;n<3;n++){
 reset(n);run(.1);
 const goal=levels[n].centers.length;
 let target=cores.filter(c=>c.big);
 let order=n===0?[0,1,2]:n===1?[0,3,2,1]:[0,1,2,3,4];
 const goals=target.map(q=>[q.x,q.z])
 let last=0,id=0,stuck=0
 for(let i=0;i<200&&!finished;i++){
 let q=target[order.find(i=>target[i].active)];
 if(!q||winAt){keys={};run(.2);continue}
 let d=Math.hypot(q.x-player.x,q.z-player.z);
 look(q.x,q.z);traceIt()
 let got=hitTarget;
 if(got){shoot();keys={}}
 else{keys={KeyW:true,ShiftLeft:true};if((!(i%3)&&d>23)||player.on&&d>8&&Math.hypot(player.vx,player.vz)<2)dash();if((d<24||traceIt().slice(0,5)<4.0))shoot()}
 run(.2);
 if(last!==progress){log('gained',progress,'at',sim.toFixed(2),pstr(),'distance',d.toFixed(2));last=progress}
 }
 verify(finished===true,'Nedokončený ostrov '+(n+1));log('level',n+1,'won',finished,'progress',progress,goal,'shots',shots,'score',score,'sim',sim.toFixed(1),timeLeft.toFixed(1),'saves',hints.length);
}

for(const k of ['bindBuffer','bindVertexArray','bufferData','bufferSubData','enableVertexAttribArray','vertexAttribPointer','vertexAttribDivisor'])gl[k]=()=>{};
gl.createVertexArray=gl.createBuffer=()=>({});
function mesh(k){remesh(k);return scratch.slice(0,chunks[k].count*8/6)}
for(let n=0;n<3;n++){
 reset(n,true);
 let meshes=chunks.map((_,k)=>mesh(k));log('max',Math.max(...meshes.map(arr=>arr.length/8)));
 for(let pass=0;pass<levels[n].centers.length;pass++){
 dirty.clear();
 ignite(cores.filter(c=>c.big)[pass]);run(.8);
 lightMap();
 for(let k of dirty)meshes[k]=mesh(k);
 let problems=0,stale=0;
 for(let k=0;k<100;k++){
 let prev=meshes[k],cur=mesh(k);
 if(prev.length!==cur.length)log('different lengths!',k,prev.length,cur.length);
 for(let j=0;j<prev.length;j++)if(prev[j]!==cur[j]){problems++;if(j%2===0)stale++}
 meshes[k]=cur;
 }
 verify(problems===0,"Zastaralá síť");if(problems)log('map',n,'pass',pass,'stale words',problems,'positions',stale);
 }
}

log("OK · Všechny testy prošly.");`,
)();
