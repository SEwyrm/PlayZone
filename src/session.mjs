import {GAMES,createGame,act,botAction} from './engine.mjs';
import {reactions} from './gifs.mjs';
const validGif=id=>reactions.some(x=>x[1]===id);
let peerLoad;
function loadPeer(){
 if(window.Peer)return Promise.resolve(window.Peer);
 if(!peerLoad)peerLoad=new Promise((resolve,reject)=>{
  let script=document.createElement('script');
  script.src='https://unpkg.com/peerjs@1.5.5/dist/peerjs.min.js';
  script.onload=()=>window.Peer?resolve(window.Peer):reject(Error('PeerJS indisponible.'));
  script.onerror=()=>{peerLoad=null;reject(Error('Connexion au service de salons impossible.'))};
  document.head.append(script);
 });
 return peerLoad;
}
const cleanName=s=>String(s||'Joueur').trim().slice(0,20)||'Joueur';
export class Session{
 constructor(update,notice){this.update=update;this.notice=notice;this.reset()}
 reset(){
  this.peer=null;this.links=[];this.up=null;this.mode='home';this.code='';this.me=0;
  this.players=[];this.game=null;this.selected='connect';this.chat=[];this.timer=null;
 }
 emit(){this.update(this)}
 leave(){
  clearTimeout(this.timer);
  let p=this.peer;this.peer=null;this.mode='closing';
  for(let l of this.links)l.close();
  if(this.up)this.up.close();
  if(p)p.destroy();
  this.reset();this.emit();
 }
 solo(id,name){
  this.leave();this.mode='solo';this.players=[{name:cleanName(name),bot:false},{name:'Bot',bot:true}];
  this.selected=id;this.start();
 }
 async host(name){
  this.leave();this.mode='connecting';this.emit();
  try{
   const Peer=await loadPeer();
   if(this.mode!=='connecting')return;
   this.code=Array.from({length:6},()=> 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random()*32)]).join('');
   const p=this.peer=new Peer('playzone-v1-'+this.code,{secure:true});
   p.on('open',()=>{if(this.peer!==p)return;this.mode='host';this.players=[{name:cleanName(name),bot:false}];this.emit()});
   p.on('connection',c=>this.accept(c));
   p.on('error',e=>this.failure(p,e));
   p.on('disconnected',()=>{if(this.peer===p&&!p.destroyed){this.notice('Service de mise en relation interrompu.');try{p.reconnect()}catch{}}});
  }catch(e){this.leave();this.notice(e.message)}
 }
 async join(code,name){
  code=code.trim().toUpperCase();
  if(!/^[A-Z2-9]{6}$/.test(code)){this.notice('Entre un code de 6 caractères.');return}
  this.leave();this.mode='connecting';this.emit();
  try{
   const Peer=await loadPeer();if(this.mode!=='connecting')return;
   const p=this.peer=new Peer({secure:true});
   p.on('open',()=>{
    if(this.peer!==p)return;
    let c=this.up=p.connect('playzone-v1-'+code,{reliable:true});
    c.on('open',()=>c.send({type:'hello',name:cleanName(name)}));
    c.on('data',d=>this.receive(d));
    c.on('close',()=>{if(this.peer===p){this.leave();this.notice('Salon fermé ou connexion interrompue.')}});
    c.on('error',()=>this.failure(p,Error('Connexion au salon impossible.')));
   });
   p.on('error',e=>this.failure(p,e));
   setTimeout(()=>{if(this.peer===p&&this.mode==='connecting'){this.leave();this.notice('Le salon ne répond pas. Vérifie le code.')}},20000);
  }catch(e){this.leave();this.notice(e.message)}
 }
 failure(p,e){
  if(this.peer!==p)return;
  if(this.mode==='host'&&this.links.length){this.notice('Connexion au service de salons interrompue.');return}
  this.leave();this.notice(e.type==='unavailable-id'?'Code déjà utilisé. Crée un nouveau salon.':'Connexion impossible. Vérifie Internet et réessaie.');
 }
 accept(c){
  if(this.mode!=='host'||this.game||this.links.length>=3){c.on('open',()=>c.close());return}
  c.on('data',d=>{
   if(!d||typeof d!=='object')return;
   let index=this.links.indexOf(c)+1;
   if(d.type==='hello'&&index===0){
    if(this.game||this.links.length>=3){c.close();return}
    this.links.push(c);this.players.push({name:cleanName(d.name),bot:false});this.broadcast();return;
   }
   if(index===0)return;
   if(d.type==='action')this.apply(index,d.action);
   if(d.type==='chat')this.message(index,d);
  });
  c.on('close',()=>{
   let i=this.links.indexOf(c);if(i<0||this.mode!=='host')return;
   this.links.splice(i,1);this.players.splice(i+1,1);
   if(this.game){this.game=null;clearTimeout(this.timer);this.notice('Un joueur a quitté. Retour au salon.')}
   this.broadcast();
  });
 }
 receive(d){
  if(!d||typeof d!=='object')return;
  if(d.type==='snapshot'){
   this.mode='guest';this.code=d.code;this.me=d.me;this.players=d.players;
   this.selected=d.selected;this.game=d.game;this.chat=d.chat;this.emit();
  }else if(d.type==='notice')this.notice(String(d.text));
 }
 snapshot(me){
  let game=this.game?structuredClone(this.game):null;
  if(game?.id==='uno'){
   delete game.deck;
   game.discard=game.discard.slice(-1);
   game.hands=game.hands.map((h,i)=>i===me?h:h.map(()=>null));
  }
  if(game?.id==='football')game.shot=null;
  return {type:'snapshot',code:this.code,me,players:this.players,selected:this.selected,game,chat:this.chat};
 }
 broadcast(){
  if(this.mode==='host')this.links.forEach((c,i)=>{if(c.open)c.send(this.snapshot(i+1))});
  this.emit();
 }
 choose(id){
  if(this.mode!=='host'||this.game||!GAMES[id])return;
  this.selected=id;this.broadcast();
 }
 start(){
  if(!['host','solo'].includes(this.mode))return;
  let g=GAMES[this.selected];
  if(this.players.length<g.min||this.players.length>g.max){this.notice('Nombre de joueurs incompatible avec ce jeu.');return}
  this.game=createGame(this.selected,this.players.length);this.broadcast();this.schedule();
 }
 lobby(){
  if(this.mode!=='host'&&this.mode!=='solo')return;
  if(this.mode==='solo'){this.leave();return}
  this.game=null;clearTimeout(this.timer);this.broadcast();
 }
 submit(action){
  if(this.mode==='guest'){if(this.up?.open)this.up.send({type:'action',action});return}
  this.apply(0,action);
 }
 apply(index,action){
  if(!this.game)return;
  try{this.game=act(this.game,index,action);this.broadcast();this.schedule()}
  catch(e){if(index===0)this.notice(e.message)}
 }
 schedule(){
  clearTimeout(this.timer);
  if(!this.game||this.game.done||!this.players[this.game.turn]?.bot)return;
  this.timer=setTimeout(()=>{
   if(!this.game||this.game.done||!this.players[this.game.turn]?.bot)return;
   try{this.game=act(this.game,this.game.turn,botAction(this.game));this.broadcast();this.schedule()}
   catch(e){this.notice(e.message)}
  },420);
 }
 message(index,d){
  let text=typeof d.text==='string'?d.text.trim().slice(0,300):'';
  let image=validGif(d.gif)?d.gif:null;
  if(!text&&!image)return;
  this.chat.push({name:this.players[index]?.name||'Joueur',text,gif:image});
  this.chat=this.chat.slice(-60);this.broadcast();
 }
 sendChat(d){
  if(this.mode==='guest'){if(this.up?.open)this.up.send({type:'chat',...d})}
  else if(this.mode==='host'||this.mode==='solo')this.message(0,d);
 }
}
