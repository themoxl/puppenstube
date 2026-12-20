// Kleine ortsübergreifende Bilder, jeweils in der Hand und zum Abstellen.
import { Sprite } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';
const sheet = new SheetBuilder('mitbringsel');
const id = n => 'freizeitorte:' + n;
const ink = '#553344', cream = '#fff4d8', leaf = '#337956', gold = '#ffcb57';
function souvenir(n, s) {
  sheet.add(id(n), s, { logical: [12, 12] });
  sheet.add('item.' + id(n), s, { pivot: { x: 10, y: 17 } });
}
function flowers(s) {
  for (const [x,y,c] of [[5,7,'#eb6560'],[12,3,'#ec91b7'],[18,6,'#a27bd5']]) {
    s.line(x,y,11,16,leaf).line(x+1,y,12,16,leaf);
    s.circle(x,y,3,ink).circle(x,y,2,c).set(x,y,gold).set(x-1,y-1,cream);
  }
  s.line(6,12,12,15,leaf).line(12,14,18,10,leaf);
  return s;
}
for (const full of [false,true]) {
  const s = new Sprite(24,24);
  if (full) flowers(s);
  s.ellipse(11.5,17,7,6,ink).ellipse(11.5,17,6,5,'#488eb6');
  s.rect(8,10,8,4,ink).rect(9,11,6,3,'#79d7dd');
  s.rect(7,9,10,3,ink).rect(8,10,8,1,'#93e4eb');
  s.rect(6,16,12,2,cream).rect(7,14,2,2,'#bdf2fb').rect(8,22,8,2,ink);
  for(let x=8;x<17;x+=4) s.set(x,16,gold);
  souvenir('vase'+(full?'.voll':''),s);
}
const bouquet = flowers(new Sprite(24,24));
bouquet.rect(10,15,3,8,leaf).rect(8,15,7,2,'#d15459').rect(10,16,3,2,gold);
souvenir('strauss',bouquet);
const train = new Sprite(24,24);
train.rect(1,7,11,12,ink).rect(2,8,9,10,'#da5453').rect(3,9,6,5,'#b1e6ea');
train.rect(11,12,11,7,ink).rect(12,13,9,5,gold).rect(16,8,4,5,ink);
train.rect(0,6,13,2,ink).rect(1,17,21,3,leaf);
for(const x of [5,17]) train.circle(x,20,3,ink).circle(x,20,1,cream);
souvenir('holzzug',train);

for(let n=0;n<4;n++){
  const s=new Sprite(38,42);
  for(const x of [7,15,23,31])s.circle(x,36,5,ink).circle(x,35,4,'#aaa4a1').rect(x-2,33,3,2,cream);
  for(const d of [1,-1]){
    for(let i=0;i<6;i++)s.line(6,29+i+d*3,31,29+i-d*3,i===0||i===5?ink:'#a96640');
  }
  if(n){
    const tip=13+3*n;
    s.poly([[8,29],[6,20],[12,24],[tip,3],[24,21],[29,14],[30,25],[25,32],[12,32]],'#da553c');
    s.poly([[10,26],[12,18],[15,23],[tip,11],[24,26],[27,22],[25,30],[14,31]],'#ffac3a');
    s.ellipse(18,27,4,4,'#ffec92').rect(8+n*4,11-n,2,2,gold).rect(29,3+n*2,2,2,gold);
  }
  sheet.add(id('feuer.'+n),s,{logical:[19,21]});
}
const light=new Sprite(64,54);
for(let y=0;y<53;y++)for(let x=0;x<64;x++){
  if((x+y)%3===0 && Math.hypot((x-32)/1.2,y-31)<22)light.set(x,y,'#efa845');
}
sheet.add(id('feuer.schein'),light,{pivot:{x:32,y:54}});
const stars=[
  [[15,29],[34,21],[48,25],[62,38],[92,42],[99,20],[72,15],[62,38]],
  [[17,15],[34,43],[54,25],[79,45],[100,13]],
  [[55,48],[17,24],[28,10],[55,19],[83,10],[97,24],[55,48]],
];
for(const [i,points] of stars.entries()){
  const s=new Sprite(114,60);
  s.rrect(0,0,114,60,ink,14).rrect(2,2,110,56,'#384078',12);
  for(let k=0;k<23;k++)s.set(10+(k*7)%95,9+k*13%43,'#8095ce');
  for(let k=1;k<points.length;k++)s.line(...points[k-1],...points[k],'#8cbee7');
  for(const [x,y] of points)s.rect(x-3,y,7,1,gold).rect(x,y-3,1,7,gold).rect(x-1,y-1,3,3,cream);
  sheet.add(id('sterne.'+i),s,{logical:[57,30]});
}
sheet.write(artDir(import.meta.url));
