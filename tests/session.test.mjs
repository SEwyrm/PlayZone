import assert from 'node:assert/strict';
import {Session} from '../src/session.mjs';

class Events{
 constructor(){this.handlers={}}
 on(k,f){(this.handlers[k]??=[]).push(f);return this}
 emit(k,...args){for(let f of this.handlers[k]||[])f(...args)}
}
let peers=new Map(),seq=0;
class Link extends Events{
 constructor(){super();this.open=false;this.closed=false}
 send(d){if(this.open)queueMicrotask(()=>this.other.emit('data',structuredClone(d)))}
 close(){if(this.closed)return;this.closed=true;this.open=false;this.emit('close');if(this.other)this.other.close()}
}
class Peer extends Events{
 constructor(id){super();this.id=typeof id==='string'?id:'guest-'+(++seq);peers.set(this.id,this);queueMicrotask(()=>this.emit('open',this.id))}
 connect(id){
  let a=new Link(),b=new Link();a.other=b;b.other=a;
  queueMicrotask(()=>{peers.get(id).emit('connection',b);a.open=b.open=true;a.emit('open');b.emit('open')});
  return a;
 }
 destroy(){peers.delete(this.id);this.destroyed=true}
}
globalThis.window={Peer};
let errors=[],host=new Session(()=>{},e=>errors.push(e)),guest=new Session(()=>{},e=>errors.push(e));
let tick=()=>new Promise(resolve=>setTimeout(resolve,0));
await host.host('Hôte');await tick();
assert.equal(host.mode,'host');
await guest.join(host.code,'Invité');await tick();
assert.equal(guest.mode,'guest');assert.equal(host.players.length,2);
host.choose('connect');host.start();await tick();
host.submit({type:'drop',col:3});await tick();
assert.equal(guest.game.turn,1);
guest.submit({type:'drop',col:4});await tick();
assert.equal(host.game.board[5][4],2);
guest.sendChat({text:'Salut'});guest.sendChat({gif:'laugh'});await tick();
assert.equal(host.chat.length,2);assert.equal(guest.chat.length,2);
guest.leave();await tick();
assert.equal(host.game,null);assert.equal(host.players.length,1);
host.leave();
console.log('Tests de salon simulé réussis.');
