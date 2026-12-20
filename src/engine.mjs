export const GAMES = {
  uno: {name:'UNO', min:2, max:4, icon:'🃏'},
  pool: {name:'Billard', min:1, max:2, icon:'🎱'},
  football: {name:'Football', min:2, max:2, icon:'⚽'},
  golf: {name:'Mini-golf', min:1, max:4, icon:'⛳'},
  connect: {name:'Puissance 4', min:2, max:2, icon:'🔴'}
};
const colors=['rouge','jaune','vert','bleu'];
const pick=a=>a[Math.floor(Math.random()*a.length)];
const shuffle=a=>{for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function deck(){
 let d=[];
 for(const c of colors){
  d.push({c,v:'0'});
  for(let n=1;n<=9;n++)for(let k=0;k<2;k++)d.push({c,v:String(n)});
  for(const v of ['+2','skip','reverse'])for(let k=0;k<2;k++)d.push({c,v});
 }
 for(const v of ['wild','+4'])for(let k=0;k<4;k++)d.push({c:'noir',v});
 return shuffle(d);
}
export function createGame(id,n){
 if(!GAMES[id]||n<GAMES[id].min||n>GAMES[id].max)throw Error('Nombre de joueurs incorrect.');
 let s={id,n,turn:0,done:false,winner:null,message:'À vous de jouer.'};
 if(id==='connect')s.board=Array.from({length:6},()=>Array(7).fill(0));
 if(id==='uno'){
  s.deck=deck();s.hands=Array.from({length:n},()=>s.deck.splice(0,7));
  let i=s.deck.findIndex(c=>/^\d$/.test(c.v));s.discard=[s.deck.splice(i,1)[0]];
  s.color=s.discard[0].c;s.direction=1;s.drew=false;
 }
 if(id==='pool'){
  s.balls=[{id:0,x:190,y:200}];let idn=1;
  for(let row=0;row<5;row++)for(let j=0;j<=row;j++)
   s.balls.push({id:idn++,x:540+row*23,y:200+(j-row/2)*26});
  // La boule noire est au centre du triangle.
  [s.balls[5].id,s.balls[8].id]=[s.balls[8].id,s.balls[5].id];
  s.groups=Array(n).fill(null);
 }
 if(id==='golf')s.golf=Array.from({length:n},()=>({x:90,y:200,shots:0,finished:false}));
 if(id==='football'){s.scores=[0,0];s.attempts=[0,0];s.phase='shoot';s.shot=null}
 return s;
}
function finish(s,w,msg){s.done=true;s.winner=w;s.message=msg}
// Les tours UNO utilisent une direction ; les autres avancent toujours.
function next(s,k=1){s.turn=((s.turn+k*(s.direction||1))%s.n+s.n)%s.n}
function legalUno(s,c){
 let top=s.discard.at(-1), hand=s.hands[s.turn];
 if(c.v==='+4')return !hand.some(x=>x.c===s.color);
 return c.c==='noir'||c.c===s.color||c.v===top.v;
}
function take(s,p,n){
 for(let i=0;i<n;i++){
  if(!s.deck.length&&s.discard.length>1){let top=s.discard.pop();s.deck=shuffle(s.discard);s.discard=[top]}
  if(s.deck.length)s.hands[p].push(s.deck.pop());
 }
}
function connectWin(b,r,c,p){
 return [[0,1],[1,0],[1,1],[1,-1]].some(([dy,dx])=>{
  let count=1;
  for(let sign of [-1,1]){let y=r+dy*sign,x=c+dx*sign;
   while(y>=0&&y<6&&x>=0&&x<7&&b[y][x]===p){count++;y+=dy*sign;x+=dx*sign}}
  return count>=4;
 });
}
export const pockets=[[12,12],[400,8],[788,12],[12,388],[400,392],[788,388]];
export const golfWalls=[{x:290,y:0,w:22,h:145},{x:475,y:250,w:22,h:150},{x:610,y:0,w:18,h:115}];
function clamp(x,a,b){return Math.max(a,Math.min(b,x))}
function simulatePool(balls,angle,power){
 let b=balls.map(x=>({...x,vx:0,vy:0})), cue=b.find(x=>x.id===0), sunk=[];
 cue.vx=Math.cos(angle)*power*1.4;cue.vy=Math.sin(angle)*power*1.4;
 let first=null;
 for(let t=0;t<2200;t++){
  let moving=false;
  for(let ball of b){
   ball.x+=ball.vx;ball.y+=ball.vy;
   ball.vx*=.985;ball.vy*=.985;
   if(pockets.some(([x,y])=>Math.hypot(ball.x-x,ball.y-y)<21)){
    sunk.push(ball.id);ball.gone=true;continue;
   }
   if(ball.x<10||ball.x>790){ball.x=clamp(ball.x,10,790);ball.vx*=-.88}
   if(ball.y<10||ball.y>390){ball.y=clamp(ball.y,10,390);ball.vy*=-.88}
  }
  b=b.filter(x=>!x.gone);
  for(let i=0;i<b.length;i++)for(let j=i+1;j<b.length;j++){
   let a=b[i],c=b[j],dx=c.x-a.x,dy=c.y-a.y,d=Math.hypot(dx,dy);
   if(d>=20)continue;
   if(d<.001){dx=1;dy=0;d=1}
   let nx=dx/d,ny=dy/d,over=(20-d)/2;
   a.x-=nx*over;a.y-=ny*over;c.x+=nx*over;c.y+=ny*over;
   let v=(a.vx-c.vx)*nx+(a.vy-c.vy)*ny;
   if(v>0){if(first===null&&(a.id===0||c.id===0))first=a.id===0?c.id:a.id;
    a.vx-=v*nx;a.vy-=v*ny;c.vx+=v*nx;c.vy+=v*ny}
  }
  for(let a of b){if(Math.hypot(a.vx,a.vy)<.09){a.vx=0;a.vy=0}else moving=true}
  if(!moving)break;
 }
 return {balls:b.map(({id,x,y})=>({id,x,y})),sunk,first};
}
export function simulateGolf(p,angle,power){
 let x=p.x,y=p.y,vx=Math.cos(angle)*power*2.2,vy=Math.sin(angle)*power*2.2,holed=false;
 for(let t=0;t<1600;t++){
  let ox=x,oy=y;x+=vx;y+=vy;
  if(x<8||x>792){x=clamp(x,8,792);vx*=-.75}
  if(y<8||y>392){y=clamp(y,8,392);vy*=-.75}
  for(let w of golfWalls){
   if(x>w.x-8&&x<w.x+w.w+8&&y>w.y-8&&y<w.y+w.h+8){
    if(ox<=w.x-8||ox>=w.x+w.w+8){x=ox;vx*=-.75}
    else {y=oy;vy*=-.75}
   }
  }
  vx*=.985;vy*=.985;
  if(Math.hypot(x-735,y-200)<17&&Math.hypot(vx,vy)<4){x=735;y=200;holed=true;break}
  if(Math.hypot(vx,vy)<.08)break;
 }
 return {...p,x,y,holed};
}
const group=id=>id>=1&&id<=7?'pleines':id>=9?'rayées':null;
const angleOK=a=>Number.isFinite(a.angle)&&Math.abs(a.angle)<=Math.PI*2;
const powerOK=a=>Number.isFinite(a.power)&&a.power>=1&&a.power<=10;
export function act(state,player,a){
 if(!a||state.done||player!==state.turn)throw Error('Ce n’est pas ton tour.');
 let s=structuredClone(state);
 if(s.id==='connect'){
  if(a.type!=='drop'||!Number.isInteger(a.col)||a.col<0||a.col>6)throw Error('Colonne invalide.');
  let r=5;while(r>=0&&s.board[r][a.col])r--;
  if(r<0)throw Error('Colonne pleine.');
  s.board[r][a.col]=player+1;
  if(connectWin(s.board,r,a.col,player+1))finish(s,player,'Quatre jetons alignés !');
  else if(s.board.every(row=>row.every(Boolean)))finish(s,null,'Match nul.');
  else next(s);
 }
 if(s.id==='uno'){
  if(a.type==='draw'&&!s.drew){
   take(s,player,1);s.drew=true;s.drawIndex=s.hands[player].length-1;
   s.message='Carte piochée. Joue-la si elle convient ou passe.';
  }else if(a.type==='pass'&&s.drew){s.drew=false;next(s)}
  else if(a.type==='card'){
   let hand=s.hands[player],c=hand[a.index];
   if(!Number.isInteger(a.index)||!c||!legalUno(s,c)||(s.drew&&a.index!==s.drawIndex))throw Error('Carte impossible à jouer.');
   if(c.c==='noir'&&!colors.includes(a.color))throw Error('Choisis une couleur.');
   hand.splice(a.index,1);s.discard.push(c);s.color=c.c==='noir'?a.color:c.c;s.drew=false;
   if(!hand.length){finish(s,player,'Dernière carte posée !');return s}
   if(c.v==='reverse'){s.direction*=-1;next(s,s.n===2?2:1)}
   else if(c.v==='skip')next(s,2);
   else if(c.v==='+2'||c.v==='+4'){
    next(s);take(s,s.turn,c.v==='+2'?2:4);next(s);
   }else next(s);
   s.message=hand.length===1?'UNO !':'Carte posée.';
  }else throw Error('Action impossible.');
 }
 if(s.id==='pool'){
  if(a.type!=='shot'||!angleOK(a)||!powerOK(a))throw Error('Coup invalide.');
  let result=simulatePool(s.balls,a.angle,a.power);
  let sunk=result.sunk, remaining=result.balls;
  let foul=sunk.includes(0)||result.first===null;
  let own=s.groups[player];
  if(own&&!foul){
   let has=s.balls.some(b=>group(b.id)===own);
   if(has?group(result.first)!==own:result.first!==8)foul=true;
  }else if(result.first===8&&!own)foul=true;
  if(sunk.includes(8)){
   let cleared=own&&!s.balls.some(b=>group(b.id)===own&&!sunk.includes(b.id));
   finish(s,!foul&&cleared?player:(s.n===2?1-player:null),!foul&&cleared?'Boule noire empochée !':'Faute sur la boule noire.');
  }
  if(!own&&!foul){
   let firstGroup=sunk.map(group).find(Boolean);
   if(firstGroup){s.groups[player]=firstGroup;if(s.n===2)s.groups[1-player]=firstGroup==='pleines'?'rayées':'pleines';own=firstGroup}
  }
  if(!remaining.some(b=>b.id===0)){
   let spots=[{x:190,y:200},{x:140,y:150},{x:140,y:250}];
   let spot=spots.find(p=>remaining.every(b=>Math.hypot(b.x-p.x,b.y-p.y)>21))||{x:70,y:200};
   remaining.push({id:0,...spot});
  }
  s.balls=remaining;
  if(!s.done&&s.n>1&&(foul||!sunk.some(id=>id!==0&&id!==8&&(!own||group(id)===own))))next(s);
  if(!s.done)s.message=foul?'Faute : bille blanche replacée.':sunk.length?'Bille empochée.':'Coup terminé.';
 }
 if(s.id==='golf'){
  if(a.type!=='shot'||!angleOK(a)||!powerOK(a))throw Error('Coup invalide.');
  let p=s.golf[player];p.shots++;
  let q=simulateGolf(p,a.angle,a.power);
  p.x=q.x;p.y=q.y;p.finished=q.holed||p.shots>=12;
  if(s.golf.every(g=>g.finished)){
   let score=g=>g.shots+(Math.hypot(g.x-735,g.y-200)>1?12:0);
   let best=Math.min(...s.golf.map(score)), winners=s.golf.map((g,i)=>score(g)===best?i:-1).filter(i=>i>=0);
   finish(s,winners.length===1?winners[0]:null,'Trou terminé.');
  }else{do{next(s)}while(s.golf[s.turn].finished)}
  s.message=q.holed?'Balle dans le trou !':'Coup terminé.';
 }
 if(s.id==='football'){
  if(s.phase==='shoot'&&a.type==='shoot'&&Number.isFinite(a.x)&&Number.isFinite(a.y)&&Math.abs(a.x)<=1&&Math.abs(a.y)<=1&&powerOK(a)){
   s.shot={x:a.x,y:a.y,power:a.power};s.shooter=player;s.phase='save';next(s);
   s.message='Le gardien choisit sa position.';
  }else if(s.phase==='save'&&a.type==='save'&&Number.isFinite(a.x)&&Number.isFinite(a.y)&&Math.abs(a.x)<=1&&Math.abs(a.y)<=1){
   let shot=s.shot, goal=Math.hypot(shot.x-a.x,shot.y-a.y)>(.85-shot.power*.035);
   let p=s.shooter;s.attempts[p]++;if(goal)s.scores[p]++;
   s.message=goal?'But !':'Arrêt du gardien !';
   if(s.attempts[0]===s.attempts[1]&&s.attempts[0]>=5&&s.scores[0]!==s.scores[1])
    finish(s,s.scores[0]>s.scores[1]?0:1,s.message+' Fin du match.');
   else{s.phase='shoot';s.shot=null;s.turn=1-p}
  }else throw Error('Action impossible.');
 }
 return s;
}
function connectChoice(s,depth){
 let best=-Infinity, choices=[];
 for(let c=0;c<7;c++){
  if(s.board[0][c])continue;
  let t=act(s,s.turn,{type:'drop',col:c});
  let value=t.done?(t.winner===null?0:100+depth):depth>0?-connectChoice(t,depth-1).value:0;
  value+=.02*(3-Math.abs(3-c));
  if(value>best+.001){best=value;choices=[c]}else if(Math.abs(value-best)<.001)choices.push(c);
 }
 return {value:best,col:pick(choices)};
}
export function botAction(s){
 if(s.id==='connect')return {type:'drop',col:connectChoice(s,3).col};
 if(s.id==='uno'){
  let hand=s.hands[s.turn], options=hand.map((c,i)=>({c,i})).filter(({c,i})=>legalUno(s,c)&&(!s.drew||i===s.drawIndex));
  if(options.length){
   options.sort((a,b)=>(a.c.c==='noir')-(b.c.c==='noir'));
   let chosen=options[0], counts=colors.map(c=>[c,hand.filter(x=>x.c===c).length]).sort((a,b)=>b[1]-a[1]);
   return {type:'card',index:chosen.i,color:counts[0][0]};
  }
  return {type:s.drew?'pass':'draw'};
 }
 if(s.id==='football'){
  if(s.phase==='save')return {type:'save',x:pick([-.75,0,.75]),y:pick([-.5,.2,.7])};
  return {type:'shoot',x:pick([-.85,-.55,.55,.85]),y:Math.random()*1.5-.75,power:8};
 }
 if(s.id==='pool'){
  let cue=s.balls.find(b=>b.id===0), own=s.groups[s.turn];
  let targets=s.balls.filter(b=>b.id!==0&&b.id!==8&&(!own||group(b.id)===own));
  let target=targets.sort((a,b)=>Math.hypot(a.x-cue.x,a.y-cue.y)-Math.hypot(b.x-cue.x,b.y-cue.y))[0]||s.balls.find(b=>b.id===8);
  if(!target)return {type:'shot',angle:0,power:4};
  let pocket=[...pockets].sort((a,b)=>Math.hypot(a[0]-target.x,a[1]-target.y)-Math.hypot(b[0]-target.x,b[1]-target.y))[0];
  let d=Math.hypot(pocket[0]-target.x,pocket[1]-target.y)||1;
  let x=target.x-(pocket[0]-target.x)/d*20,y=target.y-(pocket[1]-target.y)/d*20;
  return {type:'shot',angle:Math.atan2(y-cue.y,x-cue.x)+(Math.random()-.5)*.05,power:8};
 }
 if(s.id==='golf'){
  let p=s.golf[s.turn], best=null, dist=Infinity;
  let direct=Math.atan2(200-p.y,735-p.x);
  for(let i=0;i<60;i++){
   let angle=i<20?direct+(i-10)*.055:Math.random()*Math.PI*2-Math.PI;
   let power=i<20?1+9*(i%5)/4:2+Math.random()*8;
   let q=simulateGolf(p,angle,power),d=q.holed?-1:Math.hypot(q.x-735,q.y-200);
   if(d<dist){dist=d;best={type:'shot',angle,power}}
  }
  return best;
 }
}
