import {GAMES,pockets,golfWalls} from './engine.mjs';
import {Session} from './session.mjs';
import {reactions,gif} from './gifs.mjs';
const $=id=>document.getElementById(id);
const el=(tag,cls,txt)=>{let e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e};
const btn=(label,fn,cls='')=>{let b=el('button',cls,label);b.type='button';b.onclick=fn;return b};
const show=(id,on)=>$(id).hidden=!on;
let view='home',lastGame='',lastChat='',lastLobby='',noticeTimer;
function notice(msg){$('notice').textContent=msg;show('notice',true);clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>show('notice',false),5000)}
const session=new Session(render,notice);
function navigate(v){view=v;render(session)}
const descriptions={uno:'Pose tes cartes et garde un œil sur les couleurs.',pool:'Vise les billes et empoche ton groupe.',football:'Tire au but et défends les tirs adverses.',golf:'Trouve le bon angle pour atteindre le trou.',connect:'Aligne quatre jetons pour gagner.'};
function cards(parent,fn,selected){
 parent.replaceChildren();
 for(let [id,g] of Object.entries(GAMES)){
  let b=btn('',()=>fn(id),'gameCard '+id+(selected===id?' chosen':''));
  b.append(el('span','icon',g.icon),el('strong','',g.name),el('small','',descriptions[id]));
  parent.append(b);
 }
}
const name=()=>$('name').value||'Joueur';
$('soloChoice').onclick=()=>navigate('select');
$('roomChoice').onclick=()=>navigate('room');
$('backSelect').onclick=$('backRoom').onclick=()=>navigate('home');
$('host').onclick=()=>session.host(name());
$('join').onclick=()=>session.join($('code').value,name());
$('code').oninput=e=>e.target.value=e.target.value.toUpperCase().replace(/[^A-Z2-9]/g,'');
$('leave').onclick=$('cancel').onclick=()=>{session.leave();navigate('home')};
$('start').onclick=()=>session.start();
$('chatForm').onsubmit=e=>{e.preventDefault();let t=$('chatText').value.trim();if(t){session.sendChat({text:t});$('chatText').value=''}};
$('gifToggle').onclick=()=>show('gifPicker',$('gifPicker').hidden);
for(let [label,id] of reactions){
 let b=btn('',()=>{session.sendChat({gif:id});show('gifPicker',false)});
 let im=el('img');im.src=gif(id);im.alt=label;b.append(im,el('small','',label));$('gifPicker').append(b);
}
function render(s){
 let active=['host','guest','solo'].includes(s.mode);
 for(let v of ['home','select','room'])show(v,!active&&s.mode!=='connecting'&&view===v);
 show('connecting',s.mode==='connecting');show('session',active);
 if(!active){lastGame=lastChat=lastLobby='';return}
 $('sessionLabel').textContent=s.mode==='solo'?'MODE SOLO':'SALON PRIVÉ';
 $('sessionTitle').textContent=s.mode==='solo'?'Partie solo':'Code : '+s.code;
 show('lobby',!s.game);show('game',!!s.game);show('chat',true);
 $('players').textContent='Joueurs : '+s.players.map(p=>p.name).join(' · ');
 if(!s.game){
  let key=JSON.stringify([s.mode,s.selected,s.players]);
  if(key!==lastLobby){
   cards($('lobbyGames'),id=>{if(s.mode==='host')s.choose(id)},s.selected);
   if(s.mode==='guest')for(let b of $('lobbyGames').children)b.disabled=true;
   lastLobby=key;
  }
  show('start',s.mode==='host');
  $('start').disabled=s.players.length<GAMES[s.selected].min||s.players.length>GAMES[s.selected].max;
  $('lobbyHint').textContent=s.mode==='guest'?'En attente du créateur.':'Choisis un jeu. Partage le code pour inviter jusqu’à 3 amis.';
  lastGame='';
 }else{
  let key=JSON.stringify([s.game,s.me,s.players]);
  if(key!==lastGame){drawGame(s);lastGame=key}
 }
 let ck=JSON.stringify(s.chat);
 if(ck!==lastChat){
  let m=$('messages');m.replaceChildren();
  for(let item of s.chat){
   let row=el('div','message');row.append(el('b','',item.name));
   if(item.text)row.append(el('p','',item.text));
   if(item.gif){let im=el('img','reaction');im.src=gif(item.gif);im.alt='Réaction';row.append(im)}
   m.append(row);
  }
  m.scrollTop=m.scrollHeight;lastChat=ck;
 }
}
function drawGame(s){
 const g=s.game,root=$('game');root.replaceChildren();
 root.append(el('h2','',GAMES[g.id].name));
 let mine=g.turn===s.me&&!g.done;
 root.append(el('p','turn',g.done?'Partie terminée':mine?'À toi de jouer':'Tour de '+s.players[g.turn].name));
 if(g.id==='connect'){
  let board=el('div','connectBoard');
  for(let r=0;r<6;r++)for(let c=0;c<7;c++){
   let v=g.board[r][c],b=btn('',()=>session.submit({type:'drop',col:c}),'cell p'+v);
   b.setAttribute('aria-label','Colonne '+(c+1));b.disabled=!mine||!!g.board[0][c];board.append(b);
  }
  root.append(board);
 }
 if(g.id==='uno'){
  let top=g.discard.at(-1),area=el('div','unoArea');
  area.append(el('span','', 'Carte posée'),el('div','card '+g.color,cardText(top)),el('span','', 'Couleur : '+g.color));
  root.append(area,el('p','',g.hands.map((h,i)=>s.players[i].name+' : '+h.length+' cartes').join(' · ')));
  let hand=el('div','hand'),color=el('select');
  for(let c of ['rouge','jaune','vert','bleu']){let o=el('option','',c);o.value=c;color.append(o)}
  root.append(el('label','','Couleur pour une carte noire'),color);
  g.hands[s.me].forEach((c,i)=>{
   let b=btn(cardText(c),()=>session.submit({type:'card',index:i,color:color.value}),'card '+c.c);b.disabled=!mine;hand.append(b);
  });
  root.append(hand);
  let draw=btn(g.drew?'Passer':'Piocher',()=>session.submit({type:g.drew?'pass':'draw'}));
  draw.disabled=!mine;root.append(draw);
 }
 if(['pool','golf','football'].includes(g.id))sport(root,s,mine);
 root.append(el('p','gameMessage',g.message));
 if(g.done){
  root.append(el('h3','result',g.winner===null?'Égalité':s.players[g.winner].name+' gagne !'));
  if(s.mode!=='guest')root.append(btn(s.mode==='solo'?'Retour à l’accueil':'Retour au salon',()=>{session.lobby();if(s.mode==='solo')navigate('home')},'primary'));
 }
}
function cardText(c){return ({skip:'⊘',reverse:'↺',wild:'★','+4':'+4'})[c.v]||c.v}
function sport(root,s,mine){
 let g=s.game,canvas=el('canvas','field');canvas.width=800;canvas.height=400;
 canvas.setAttribute('aria-label','Terrain de jeu');root.append(canvas);
 let ctx=canvas.getContext('2d'),target=null,power=el('input');power.type='range';power.min=1;power.max=10;power.value=6;
 let draw=()=>{
  const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
  const circ=(x,y,r,c)=>{ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=c;ctx.fill()};
  const line=(x,y,X,Y,c)=>{ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.strokeStyle=c;ctx.lineWidth=2;ctx.stroke()};
  if(g.id==='pool'){
   rect(0,0,800,400,'#167354');
   for(let [x,y] of pockets)circ(x,y,20,'#14231e');
   for(let b of g.balls){
    let c=b.id===0?'#fff':b.id===8?'#171a18':['#e6bb35','#376bc5','#c9443d','#8858a9','#db7732','#28815c','#a33545'][(b.id-1)%8];
    circ(b.x+2,b.y+3,10,'#0005');circ(b.x,b.y,10,c);
    if(b.id>=9){rect(b.x-8,b.y-3,16,6,'#eee8')}
    if(b.id){circ(b.x,b.y,5,'#fff');ctx.fillStyle='#18221d';ctx.font='bold 8px sans-serif';ctx.textAlign='center';ctx.fillText(b.id,b.x,b.y+3)}
   }
  }else if(g.id==='golf'){
   rect(0,0,800,400,'#397e45');for(let x=0;x<800;x+=80)rect(x,0,40,400,'#ffffff0c');
   for(let w of golfWalls)rect(w.x,w.y,w.w,w.h,'#906442');
   circ(735,200,12,'#17261d');line(735,200,735,157,'white');rect(735,157,24,14,'#e76548');
   g.golf.forEach((p,i)=>{if(!p.finished||Math.hypot(p.x-735,p.y-200)<1)circ(p.x,p.y,8,['#fff','#ffcc44','#6dd5ef','#f085d2'][i])});
  }else{
   rect(0,0,800,400,'#347846');rect(130,55,540,290,'#c7e4c522');
   for(let x=130;x<=670;x+=30)line(x,55,x,345,'#ffffff55');
   for(let y=55;y<=345;y+=29)line(130,y,670,y,'#ffffff55');
   line(130,345,130,55,'white');line(130,55,670,55,'white');line(670,55,670,345,'white');
   circ(400,370,12,'white');
  }
  if(target){
   let p=g.id==='pool'?g.balls.find(b=>b.id===0):g.id==='golf'?g.golf[s.me]:null;
   if(p)line(p.x,p.y,target.x,target.y,'#fff');
   circ(target.x,target.y,6,'#c9ef63');
  }
 };
 draw();
 canvas.onpointermove=e=>{if(!mine)return;let r=canvas.getBoundingClientRect();target={x:(e.clientX-r.left)*800/r.width,y:(e.clientY-r.top)*400/r.height};draw()};
 canvas.onpointerdown=e=>{if(!mine)return;let r=canvas.getBoundingClientRect();target={x:(e.clientX-r.left)*800/r.width,y:(e.clientY-r.top)*400/r.height};draw()};
 let hint=g.id==='football'?(g.phase==='shoot'?'Choisis un point dans le but.':'Choisis où placer le gardien.'):'Clique sur le terrain pour viser, puis règle la puissance.';
 root.append(el('p','',hint));
 if(g.id!=='football'){let l=el('label','power','Puissance');l.append(power);root.append(l)}
 let fire=btn(g.id==='football'?(g.phase==='shoot'?'Tirer':'Plonger'):'Frapper',()=>{
  if(!target){notice('Clique d’abord sur le terrain.');return}
  if(g.id==='football'){
   let x=Math.max(-1,Math.min(1,(target.x-400)/270)),y=Math.max(-1,Math.min(1,(target.y-200)/145));
   session.submit({type:g.phase==='shoot'?'shoot':'save',x,y,power:7});
  }else{
   let p=g.id==='pool'?g.balls.find(b=>b.id===0):g.golf[s.me];
   session.submit({type:'shot',angle:Math.atan2(target.y-p.y,target.x-p.x),power:Number(power.value)});
  }
 },'primary');
 fire.disabled=!mine;root.append(fire);
 if(g.id==='football')root.append(el('p','',g.scores.map((n,i)=>s.players[i].name+' '+n+' ('+g.attempts[i]+' tirs)').join(' · ')));
 if(g.id==='golf')root.append(el('p','',g.golf.map((p,i)=>s.players[i].name+' : '+p.shots+' coups').join(' · ')));
}
cards($('gameCards'),id=>session.solo(id,name()));
render(session);
