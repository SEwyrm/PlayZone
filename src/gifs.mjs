// Petites réactions animées au format GIF, dessinées pour PlayZone.
export const reactions=[
 ['Rire','laugh'],['Sourire','smile'],['Surprise','shock'],
 ['Victoire','win'],['Danse','dance'],['Colère','angry'],
 ['Bravo','clap'],['Cœur','heart'],['Dodo','sleep'],
 ['Pleurs','cry'],['Feu','fire'],['Bravo étoile','star']
];
const palette=[
 [20,27,24],[255,207,75],[255,239,164],[74,42,29],
 [255,104,96],[255,255,255],[91,202,240],[105,214,119],
 [214,104,223],[255,144,61],[110,119,255],[70,80,74]
];
function frame(kind,t){
 let w=64,h=48,p=new Uint8Array(w*h),dy=[0,-3,0][t];
 const dot=(x,y,c)=>{x=Math.round(x);y=Math.round(y);if(x>=0&&x<w&&y>=0&&y<h)p[y*w+x]=c};
 const circle=(x,y,r,c)=>{for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++)if(i*i+j*j<=r*r)dot(x+i,y+j,c)};
 const line=(x,y,X,Y,c,th=1)=>{let n=Math.max(Math.abs(X-x),Math.abs(Y-y),1);for(let i=0;i<=n;i++)circle(Math.round(x+(X-x)*i/n),Math.round(y+(Y-y)*i/n),th,c)};
 if(kind==='heart'){
  circle(25,19+dy,9,4);circle(39,19+dy,9,4);
  for(let i=0;i<15;i++)line(18+i*.9,22+i+dy,46-i*.9,22+i+dy,4,0);
 }else if(kind==='fire'){
  for(let i=0;i<27;i++)line(32,8+i+dy,20+i*.1,34+dy,9,1);
  circle(32,33+dy,11,9);circle(32,35+dy,6,1);
 }else if(kind==='star'||kind==='win'){
  let pts=Array.from({length:10},(_,i)=>{let a=-Math.PI/2+i*Math.PI/5,r=i%2?7:17;return [32+Math.cos(a)*r,24+dy+Math.sin(a)*r]});
  for(let i=0;i<10;i++)line(32,24+dy,...pts[i],1,2);
 }else{
  circle(32,24+dy,17,1);circle(26,17+dy,5,2);
  if(kind==='sleep'){line(22,22+dy,28,22+dy,3);line(36,22+dy,42,22+dy,3);line(28,32+dy,36,32+dy,3)}
  else if(kind==='angry'){line(21,17+dy,28,21+dy,3);line(36,21+dy,43,17+dy,3);circle(26,24+dy,2,3);circle(38,24+dy,2,3);line(26,34+dy,38,34+dy,3)}
  else {
   circle(25,21+dy,2,3);circle(39,21+dy,2,3);
   if(kind==='shock')circle(32,32+dy,4,3);
   else if(kind==='cry'){line(24,25+dy,22,32+dy,6,2);line(40,25+dy,42,32+dy,6,2);line(28,34+dy,36,34+dy,3)}
   else {line(24,28+dy,29,33+dy,3);line(29,33+dy,35,33+dy,3);line(35,33+dy,40,28+dy,3)}
   if(kind==='laugh'){circle(20,27+dy,2,6);circle(44,27+dy,2,6)}
   if(kind==='dance'||kind==='clap'){line(14,32,8,18+dy,1,2);line(50,32,56,18-dy,1,2)}
  }
 }
 return p;
}
function base64(bytes){
 const chars='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';let out='';
 for(let i=0;i<bytes.length;i+=3){let n=(bytes[i]<<16)|((bytes[i+1]||0)<<8)|(bytes[i+2]||0);
  out+=chars[(n>>18)&63]+chars[(n>>12)&63]+(i+1<bytes.length?chars[(n>>6)&63]:'=')+(i+2<bytes.length?chars[n&63]:'=')}
 return out;
}
const cache=new Map();
export function gif(kind){
 if(cache.has(kind))return cache.get(kind);
 if(!reactions.some(x=>x[1]===kind))kind='smile';
 let b=[],str=s=>{for(let c of s)b.push(c.charCodeAt(0))},u16=n=>b.push(n&255,n>>8);
 str('GIF89a');u16(64);u16(48);b.push(0xf7,0,0);
 for(let i=0;i<256;i++)b.push(...(palette[i]||[0,0,0]));
 b.push(0x21,0xff,11);str('NETSCAPE2.0');b.push(3,1,0,0,0);
 for(let t=0;t<3;t++){
  b.push(0x21,0xf9,4,4);u16(14);b.push(0,0,0x2c);
  u16(0);u16(0);u16(64);u16(48);b.push(0,8);
  let pixels=frame(kind,t),packed=[],bits=0,acc=0;
  const code=n=>{acc|=n<<bits;bits+=9;while(bits>=8){packed.push(acc&255);acc>>=8;bits-=8}};
  for(let i=0;i<pixels.length;i++){if(i%200===0)code(256);code(pixels[i])}
  code(257);if(bits)packed.push(acc&255);
  for(let i=0;i<packed.length;i+=255){let part=packed.slice(i,i+255);b.push(part.length,...part)}
  b.push(0);
 }
 b.push(0x3b);let url='data:image/gif;base64,'+base64(b);cache.set(kind,url);return url;
}
