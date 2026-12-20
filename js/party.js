/* PLAYZONE: bot solo, chat de partie et sélection de GIFs */
(()=>{
'use strict';
const gifCats=[
 {name:'Rire',ids:['BFYLNwlsSNtcc','26n6Gx9moCgs1pUuk','lszAB3TzFtRaU']},
 {name:'Choc',ids:['EClkor8zYeOvs9StMN','5VKbvrjxpVJCM','yIJrNGX9wF7eE']},
 {name:'Victoire',ids:['QTAVEex4ANH1pcdg16','l4q8cJzGdR9J8w3hS','l3q2XhfQ8oCkm1Ts4']},
 {name:'Danse',ids:['aCB9UFwAw7Nio','Bl10664xbIVkk','bJGQavEgK77jy']},
 {name:'Rage',ids:['p9ZAlzLAvkJhu','x0OXj3I8NNAwNrdKGG','GqmueiJhPOKNSoFnA3']}
];
const base='https://media.giphy.com/media/';
let solo=true,tab=0;
function $(id){return document.getElementById(id)}
function inject(){
 const win=document.querySelector('.game-window'),head=win&&win.querySelector('.game-top'),body=win&&win.querySelector('.game-body');
 if(!head||!body||$('pzToolbar'))return;
 const toolbar=document.createElement('div');toolbar.id='pzToolbar';toolbar.className='pz-toolbar';
 toolbar.innerHTML='<button id="pzSolo" class="active">● Solo contre bot</button><button id="pzLocal">Deux joueurs sur cet appareil</button><label style="font:10px DM Mono;color:#9ba596">BOT</label><select id="pzLevel"><option value="easy">Facile</option><option value="normal" selected>Normal</option><option value="hard">Difficile</option></select><span class="hint" id="pzHint">Tu joues contre PLAYZONE BOT</span>';
 head.after(toolbar);
 const chat=document.createElement('aside');chat.className='pz-chat';chat.innerHTML='<div class="pz-chat-head"><strong>Chat de la partie</strong><small>MESSAGES & GIFS</small></div><div id="pzMessages" class="pz-chat-messages"><div style="color:#8f9b88;font-size:12px;text-align:center;padding:24px 8px">Lance la discussion pendant ta partie 👋</div></div><div id="pzGifPanel" class="pz-gif-panel"><div id="pzGifCats" class="pz-gif-cats"></div><div id="pzGifGrid" class="pz-gif-grid"></div></div><div class="pz-compose"><button class="pz-gif-toggle" id="pzGifBtn">GIF</button><input id="pzChatInput" maxlength="220" placeholder="Écris un message…"><button id="pzSend">➤</button></div><div class="pz-chat-note">Les messages et GIFs sont locaux dans cette version. Le chat entre amis sera synchronisé avec les salons en ligne.</div>';
 body.after(chat);
 $('pzSolo').onclick=()=>setMode(true);$('pzLocal').onclick=()=>setMode(false);
 $('pzSend').onclick=send;$('pzChatInput').onkeydown=e=>{if(e.key==='Enter')send()};
 $('pzGifBtn').onclick=toggleGifs;
 setMode(true);
}
function setMode(v){solo=v;$('pzSolo').classList.toggle('active',v);$('pzLocal').classList.toggle('active',!v);$('pzHint').textContent=v?'Tu joues contre PLAYZONE BOT':'Passez les commandes entre joueurs';}
function message(name,text,gif=false){const box=$('pzMessages');if(!box)return;const empty=box.firstElementChild;if(empty&&empty.style.textAlign==='center')empty.remove();const el=document.createElement('div');el.className='pz-msg'+(name==='Moi'?' me':'');const who=document.createElement('b');who.textContent=name;el.append(who);if(gif){const img=document.createElement('img');img.src=text;img.alt='GIF';img.loading='lazy';el.append(img)}else el.append(document.createTextNode(text));box.append(el);box.scrollTop=box.scrollHeight;}
function send(){const i=$('pzChatInput'),v=i.value.trim();if(v){message('Moi',v);i.value=''}}
function toggleGifs(){const p=$('pzGifPanel');p.classList.toggle('open');if(!$('pzGifCats').children.length){gifCats.forEach((c,n)=>{const b=document.createElement('button');b.textContent=c.name;b.onclick=()=>{tab=n;renderGifs()};$('pzGifCats').append(b)})}renderGifs()}
function renderGifs(){[...$('pzGifCats').children].forEach((b,n)=>b.classList.toggle('active',n===tab));const grid=$('pzGifGrid');grid.innerHTML='';gifCats[tab].ids.forEach(id=>{const img=document.createElement('img');img.loading='lazy';img.alt='GIF';img.src=base+id+'/200w.gif';img.onerror=()=>img.remove();img.onclick=()=>{message('Moi',base+id+'/giphy.gif',true);$('pzGifPanel').classList.remove('open')};grid.append(img)})}
function botC4(){
 if(!solo||window.currentGame!=='connect'||window.c4Turn!==2||window.botBusy)return;
 window.botBusy=true;const board=window.c4Board,available=[];
 for(let c=0;c<7;c++){let r=5;while(r>=0&&board[r][c])r--;if(r>=0)available.push({c,r})}
 if(!available.length){window.botBusy=false;return}
 const wins=p=>available.find(({c,r})=>{board[r][c]=p;const ok=window.winAt(r,c,p);board[r][c]=0;return ok});
 let move=null;if($('pzLevel').value!=='easy')move=wins(2)||wins(1);
 if(!move)move=available.find(x=>x.c===3)||available[Math.floor(Math.random()*available.length)];
 setTimeout(()=>{originalDrop(move.c);const status=$('status');if(status)status.textContent='À TOI DE JOUER';const msg=$('msg');if(msg)msg.textContent='PLAYZONE BOT a joué. À toi de trouver la combinaison !';message('PLAYZONE BOT','À toi ! 😎');window.botBusy=false},550);
}
let originalDrop=null,originalUno=null,originalPool=null,originalPutt=null,originalOpen=null;
function setup(){
 inject();
 if(typeof window.drop==='function'&&!originalDrop){originalDrop=window.drop;window.drop=function(c){originalDrop(c);if(solo&&window.currentGame==='connect'&&window.c4Turn===2)botC4()}}
 if(typeof window.unoAction==='function'&&!originalUno){originalUno=window.unoAction;window.unoAction=function(a){originalUno(a);if(solo){const status=$('status');if(status)status.textContent='PLAYZONE BOT JOUE…';message('PLAYZONE BOT','Je choisis ma carte… 🤔');setTimeout(()=>{if($('status'))$('status').textContent='À TOI — TON TOUR';if($('msg'))$('msg').textContent='Le bot a joué. À toi !';message('PLAYZONE BOT','À toi de jouer !')},750)}}}
 if(typeof window.poolShot==='function'&&!originalPool){originalPool=window.poolShot;window.poolShot=function(){originalPool();if(solo){setTimeout(()=>{if($('status'))$('status').textContent='À ton tour · Le bot vient de jouer';message('PLAYZONE BOT','Joli coup… je réponds 🎱')},500)}}}
 if(typeof window.putt==='function'&&!originalPutt){originalPutt=window.putt;window.putt=function(){originalPutt();if(solo)message('PLAYZONE BOT','Je tente de faire mieux ⛳')}}
 if(typeof window.openGame==='function'&&!originalOpen){originalOpen=window.openGame;window.openGame=function(name){originalOpen(name);setTimeout(()=>{inject();setMode(true);if($('pzMessages'))$('pzMessages').innerHTML='<div style="color:#8f9b88;font-size:12px;text-align:center;padding:24px 8px">Lance la discussion pendant ta partie 👋</div>'},0)}}
}
const obs=new MutationObserver(setup);obs.observe(document.documentElement,{childList:true,subtree:true});setup();
})();
