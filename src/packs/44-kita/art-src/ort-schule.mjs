// Zweistöckige Schule und Pausenhof. Grundriss und Treppenanschlüsse wie in 30-schule.js.
import { Sprite, RAMPS as R } from '../../../../tools/pixel/lib.mjs';
import { SheetBuilder, artDir } from '../../../../tools/pixel/sheet.mjs';

const s = new Sprite(960, 528);
const rect = (x, y, w, h, c) => s.rect(2*x, 2*y+96, 2*w, 2*h, c);
const box = (x, y, w, h, r) => s.box(2*x, 2*y+96, 2*w, 2*h, r, {r: 2});
const line = (x, y, xx, yy, c) => s.line(2*x, 2*y+96, 2*xx, 2*yy+96, c);
const oval = (x, y, w, h, c) => s.ellipse(2*x, 2*y+96, 2*w, 2*h, c);
const colors = [R.pink, R.teal, R.yellow, R.blue, R.lilac, R.orange];

// Hof mit niedrigen Hecken, Kreideweg, Kastanie und Wimpelkette.
rect(0, 190, 480, 26, 'grass2');
for (let x = 0; x < 495; x += 13) {
  oval(x, 183, 15, 11+x%3, 'leaf3');
  oval(x+2, 185, 13, 9+x%4, 'leaf2');
  oval(x+3, 184, 12, 6, 'leaf3');
}
rect(0, 190, 480, 4, 'grass3');
for (let i = 0; i < 3; i++) {
  const y = 194+i*6;
  rect(0,y,480,5.5,'sand3');
  for (let x = i%2*10; x < 480; x += 20) rect(x,y,0.5,5.5,'sand2');
}
for (let x = 332; x < 480; x += 11) {
  box(x,175,4,15,R.birch); rect(x+0.5,175,3,1,'cream2');
}
for (const y of [178,185]) box(327,y,153,3,R.birch);
box(461,128,8,62,R.walnut);
for (let i = 0; i < 5; i++) {
  line(464,153+i,439,134+i,'walnut2'); line(463,164+i,480,149+i,'walnut2');
}
for (const [x,y,r] of [[443,128,24],[468,110,31],[480,133,24],[444,105,19]]) {
  oval(x,y,r,r,'green1'); oval(x,y-4,r,r-4,'green2'); oval(x-2,y-9,r-4,r-9,'green3');
  oval(x-7,y-12,5,3,'green4');
}
for (const [x,y] of [[430,124],[447,135],[451,110],[470,120],[462,91],[475,139]]) {
  oval(x,y,2,2,'red2'); line(x,y-2,x+1,y-4,'walnut1'); rect(x-1,y-1,1,1,'cream4');
}
for (let i = 0; i < 11; i++) {
  const x = 325+i*11, h = (j) => 112+Math.round(11*Math.sin(j/11*Math.PI));
  line(x,h(i),x+11,h(i+1),'walnut2');
  for (let k=0;k<8;k++) rect(x+1+k/2,h(i)+1+k,8-k,1,colors[i%6][2]);
}
// Außenkante, warme Wände, Sockel und Parkett mit versetzten Fugen.
rect(28,27,298,169,'walnut1');
rect(30,34,294,156,'cream3');
for (const [x,y,w,h,farbe] of [[31,37,206,70,'glass4'],[240,37,83,70,'lavender4'],[31,114,81,76,'orange4'],[115,114,208,76,'cream4']]) {
  rect(x,y,w,h,farbe);
  rect(x,y,w,2,'cream2');
  rect(x,y+h-20,w,20,'birch3');
  for (let i = 1; i < w; i+=9) rect(x+i,y+h-20,0.5,20,'birch2');
  rect(x,y+h-21,w,1.5,'birch2');
  rect(x,y+h-20,w,0.5,'cream4');
  rect(x,y+h-3,w,3,'birch2');
}
for (const y of [107,190]) {
  rect(27,y,300,6,'walnut1'); rect(27,y,300,4,'wood2'); rect(27,y,300,1,'birch3');
  for (let x = 27; x < 322; x += 25) rect(x,y+0.5,0.5,3.5,'wood1');
}
for (const [x,y] of [[112,114],[237,37]]) box(x,y,3,40,R.birch);
for (const x of [28,323]) {
  box(x,35,3,72,R.birch); box(x,114,3,42,R.birch);
  rect(x,156,3,34,'wood1'); rect(x+1,158,1,32,'wood2');
}
// Eingang mit Glastür und Messingknauf.
box(15,154,13,36,R.teal); box(17,157,9,16,R.glass);
rect(21,157,1,16,'cream4'); rect(17,164,9,1,'cream4');
oval(25,177,1,1,'yellow2');
// Dach, Ziegel, runde Uhr und Glockenturm.
for (let k = 0; k < 18; k++) {
  rect(42-k,10+k,270+k*2,1,k%6===5?'blue0':k%6===0?'blue3':'blue2');
  for (let x = 47+(Math.floor(k/6)%2)*7; x < 312; x+=14) rect(x,10+k,0.5,1,'blue1');
}
box(23,28,308,7,R.blue); rect(28,35,298,2,'cream1');
box(156,1,42,33,R.cream);
for (let i = 0; i <= 21; i++) {
  rect(151+i,12-i,52-2*i,1,'orange2');
  rect(150+i,11-i,3,1,'roof1'); rect(200-i,11-i,3,1,'roof1');
}
rect(177,-19,1,11,'walnut0');
for (let j = 0; j < 6; j++) rect(178,-19+j,12-j,1,'red2');
oval(177,19,12,12,'blue0'); oval(177,19,11,11,'yellow2'); oval(177,19,10,10,'cream4');
for (const [dx,dy] of [[0,8],[0,-8],[8,0],[-8,0]]) oval(177+dx,19+dy,1,1,'walnut1');
line(177,19,177,12,'walnut0'); line(177,19,172,16,'walnut0'); oval(177,19,1,1,'red2');
// Treppengeländer und Stufen mit gleicher Steigung wie die Gehroute.
for (let i = 0; i < 16; i++) {
  const x = 68+i*2.5, y = 185-i*5;
  rect(x,y,5,5,'wood2'); rect(x,y,5,1,'birch3');
  if (!(i%3)) rect(x+1,y-12,1,12,'walnut2');
}
for (const y of [0,0.5,1]) {
  line(68,189+y,110,106+y,'wood0');
  line(68,175+y,110,92+y,'walnut1');
}
// Fenster mit Sicht auf Hügel und Wolken, Stoffvorhänge und Blumenkästen.
function windowAt(x,y,w,h,r) {
  box(x,y,w,h,R.birch);
  rect(x+2,y+2,w-4,h-4,'glass3');
  rect(x+2,y+h-9,w-4,7,'green4');
  for (let i=0;i<4;i++) oval(x+5+i*4,y+7,3,i%2?2:1,'cream4');
  for (let i=0;i<3;i++) oval(x+8+i*7,y+h-8,5,3,'leaf3');
  rect(x+w/2-1,y+1,2,h-2,'cream4'); rect(x+1,y+h/2,w-2,1.5,'cream4');
  box(x-2,y+h-1,w+4,3,R.birch);
  for (let i=0;i<5;i++) rect(x-1+i*w/5,y-1,w/5+2,4,r[i%2?3:2]);
  box(x+3,y+h-4,7,5,R.orange);
  for (let i=0;i<3;i++) { oval(x+4+i*2,y+h-5,1,2,'green2'); oval(x+5+i*2,y+h-7,1,1,'pink2'); }
}
for (const x of [181,231,280]) windowAt(x,129,33,29,R.teal);
for (const x of [40,82,125,203,249,291]) windowAt(x,51,25,24,x<232?R.blue:R.lilac);
windowAt(36,126,25,28,R.orange);
// Bücherregal und Schautafeln mit Planeten, bunten Formen und Basketballkorb.
box(161,47,38,12,R.wood);
for (let i = 0; i < 9; i++) {
  const x=163+i*3.5;
  rect(x,49+i%3,3,9-i%3,colors[i%6][2]); rect(x,55,3,1,colors[i%6][4]);
}
for (let i = 0; i < 3; i++) {
  const x = 121+i*18;
  box(x,122,15,12,R.birch); rect(x+1,123,13,10,'cream4');
  oval(x+7,127,3,3,colors[i+1][2]); line(x+3,129,x+11,125,colors[i+2][1]);
}
box(269,63,16,14,R.cream); rect(273,67,8,6,'red2'); rect(274,68,6,5,'cream4');
for (let i=0;i<6;i++) line(271+2*i,75,273+i,83,'cream4');
box(270,74,14,2,R.orange);
const sheet = new SheetBuilder('ort-schule');
sheet.add('ort.kita:schule', s, { logical: [480,264] });
sheet.write(artDir(import.meta.url));
