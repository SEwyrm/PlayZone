import assert from 'node:assert/strict';
import {GAMES,createGame,act,botAction,simulateGolf} from '../src/engine.mjs';
import {reactions,gif} from '../src/gifs.mjs';

let c=createGame('connect',2);
for(let col of [0,1,0,1,0,1,0])c=act(c,c.turn,{type:'drop',col});
assert.equal(c.done,true);
assert.equal(c.winner,0);
assert.throws(()=>act(c,0,{type:'drop',col:2}));
assert.throws(()=>act(createGame('connect',2),1,{type:'drop',col:0}));
assert.throws(()=>act(createGame('connect',2),0,{type:'drop',col:7}));

let u=createGame('uno',2);
u.hands=[[{c:'rouge',v:'+2'},{c:'bleu',v:'3'}],[{c:'vert',v:'2'}]];
u.discard=[{c:'rouge',v:'4'}];u.color='rouge';
let before=u.deck.length;
u=act(u,0,{type:'card',index:0});
assert.equal(u.turn,0);assert.equal(u.hands[1].length,3);assert.equal(u.deck.length,before-2);
assert.throws(()=>act(u,0,{type:'card',index:0,color:'bleu'}));
u=act(u,0,{type:'draw'});
assert.equal(u.drew,true);
u=act(u,0,{type:'pass'});
assert.equal(u.turn,1);

let f=createGame('football',2);
f=act(f,0,{type:'shoot',x:1,y:1,power:8});
assert.equal(f.turn,1);
f=act(f,1,{type:'save',x:-1,y:-1});
assert.equal(f.scores.join(','),'1,0');
assert.equal(f.attempts.join(','),'1,0');
assert.equal(f.turn,1);
assert.equal(simulateGolf({x:735,y:200},0,1).holed,true);
assert.equal(reactions.length,12);
assert.ok(gif('laugh').startsWith('data:image/gif;base64,R0lGODlh'));

for(let id of Object.keys(GAMES)){
 for(let run=0;run<4;run++){
  let s=createGame(id,2);
  for(let i=0;i<500&&!s.done;i++)s=act(s,s.turn,botAction(s));
  assert.equal(s.done,true,id+' doit se terminer');
 }
}
console.log('Tests PlayZone réussis.');
