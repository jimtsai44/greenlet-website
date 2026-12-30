/* 城堡（玫瑰莊園）和玩家可以蓋的庭園擺設、城堡建材。1 格 = 16 像素。 */
const MANOR = (() => {
'use strict';
const { hash } = ART, { sprite, R, blob, ball, line, foliage, GREEN } = ART.tools, INK = '#2a1a1f';

/* ---------- 共用的畫法：磚牆、圓頂、窗、門 ---------- */
const two=f=>{f(-1);f(1)};
function brick(x,y,w,h,P,o={}){const r=o.r||7,l=o.l||14;for(let j=0;j<h;j++)for(let i=0;i<w;i++){const u=i/w,row=Math.floor(j/r),seam=j%r===r-1||(i+(row%2)*(l>>1))%l===l-1,b=hash(Math.floor((i+(row%2)*(l>>1))/l),row,o.s||3);
 let k=o.round?(u<.14?2.3:u<.42?3.1:u<.66?2.4:u<.84?1.6:.9):u>.94?1.7:2.4;if(o.vary&&b>.7)k+=b>.86?.7:-.7;if(seam)k-=o.seam??.9;R(x+i,y+j,1,1,P[Math.max(0,Math.min(3,Math.round(k)))])}}
const band=(x,y,w,P)=>{R(x,y,w,1,P[3]);R(x,y+1,w,2,P[2]);R(x,y+3,w,1,P[0])};
function cone(cx,y,r,h,B,trim,cv=1.2){for(let j=0;j<h;j++){const w=r*(j/h)**cv+.4;for(let i=Math.ceil(-w);i<=w;i++){const u=i/w;R(cx+i,y+j,1,1,B[Math.max(0,(u<-.45?3:u<.15?2:u<.65?1:0)-((j+(i&1))%5===4&&u>-.7?1:0))])}}R(cx-r-1,y+h,r*2+3,1,trim);R(cx-r,y+h+1,r*2+1,1,B[0])}
function dome(cx,y,r,h,B,trim){for(let j=0;j<h;j++){const w=r*Math.sqrt(1-((h-j)/h)**2*.985);for(let i=Math.ceil(-w);i<=w;i++){const u=i/w,rib=[-.72,-.3,.18,.62].some(q=>Math.abs(u-q)<.6/w+.02);R(cx+i,y+j,1,1,B[Math.max(0,(u<-.4?3:u<.2?2:u<.7?1:0)-(rib?1:0))])}}R(cx-r-1,y+h,r*2+3,2,trim)}
function mansard(cx,y,a,b,h,B,trim){for(let j=0;j<h;j++){const w=a+(b-a)*(j/h)**1.5;for(let i=Math.ceil(-w);i<=w;i++){const u=i/w;R(cx+i,y+j,1,1,B[Math.max(0,(u<-.55?3:u<.35?2:1)-((j%5===4||(i+(Math.floor(j/5)%2)*3)%6===0&&j%5>2)?1:0))])}}R(cx-a-1,y-2,a*2+3,2,trim);R(cx-b-1,y+h,b*2+3,2,trim)}
const finial=(cx,y,c,l)=>{R(cx,y-7,1,8,c);blob(cx,y-2,1.6,1.6,c);R(cx-1,y-3,1,1,l)};
function win(cx,y,w,h,F,G=['#3c5a92','#5f86bc','#ffdf9a'],sq){const r=w/2;for(let j=-2;j<h+1;j++){const k=j<r&&!sq?Math.sqrt(Math.max(0,1-((r-j)/(r+2))**2))*(r+1.5):r+1.5;R(cx-k,y+j,k*2,1,F[3])}for(let j=0;j<h;j++){const k=j<r&&!sq?Math.sqrt(1-((r-j)/r)**2*.96)*r:r;R(cx-k,y+j,k*2,1,j<h*.4?G[0]:j<h*.7?G[1]:G[2])}R(cx-.5,y,1,h,F[3]);if(h>12)R(cx-r,y+h*.5,w,1,F[3]);R(cx-r-2,y+h,w+4,2,F[3]);R(cx-r-2,y+h+2,w+4,1,F[0])}
function door(cx,by,r,h,F,D,G,sq){const y=by-h+r;if(sq){R(cx-r-3,by-h-3,r*2+6,h+3,F[0]);R(cx-r-2,by-h-2,r*2+4,h+2,F[3]);R(cx-r,by-h,r*2,h,INK);R(cx-r+1,by-h+1,r*2-2,h-1,D[1])}else{blob(cx-.5,y,r+3,r+3,F[0]);R(cx-r-3,y,r*2+6,by-y,F[0]);blob(cx-.5,y,r+2,r+2,F[3]);R(cx-r-2,y,r*2+4,by-y,F[3]);blob(cx-.5,y,r,r,INK);R(cx-r,y,r*2,by-y,INK);blob(cx-.5,y+1,r-1,r-1,D[1]);R(cx-r+1,y+1,r*2-2,by-y-1,D[1])}
 for(let x=-r+3;x<r-1;x+=4)R(cx+x,y-(sq?r-2:r*.45),1,by-y+(sq?r-2:r*.45),D[2]);R(cx-.5,by-h+1,1,h-1,INK);R(cx-r+1,by-h*.62,r*2-2,1,G[1]);R(cx-r+1,by-h*.25,r*2-2,1,G[1]);R(cx-3,by-h*.45,2,3,G[2]);R(cx+1,by-h*.45,2,3,G[2])}
const roses=(n,x0,x1,y0,y1,s,c)=>{for(let i=0;i<n;i++){const x=x0+hash(i,1,s)*(x1-x0),y=y0+hash(i,2,s)*(y1-y0);blob(x,y,1.9,1.5,GREEN[1+i%3]);if(i%4===0){R(x-1,y-1,3,2,c[i%c.length]);R(x,y-2,1,1,c[i%c.length])}}};
const G=['#a86a1c','#e9b83a','#ffe48a'];
const RB=['#8e4450','#b9626a','#d98d8c','#f0b8ae'],CR=['#a08a78','#cdb9a2','#efe2cb','#fffaee'],CU=['#1f5a56','#35867a','#5cb09c','#a0dcc4'],RC=['#e23b64','#ff8fae','#ffe3ea','#c4204a'],WD=['#3f2219','#6b3a26','#8f5636'];
const WH=['#8f8a86','#c4bcb0','#e6dfd2','#faf6ec'],SL=['#262c40','#3c4660','#586582','#8492ae'],IR=['#25232b','#45414d','#6d6876'],GL='#33415c',GL2='#5f7fa8',WX='#ffd98c';
const LAV=['#8a6cc8','#b79aec'],box=(x,y,w,h)=>{R(x,y,w,h,GREEN[1]);for(let i=0;i<w*h/7;i++)R(x+hash(i,1,w)*(w-1),y+hash(i,2,h)*(h-1),2,1,GREEN[2+(i&1)])};
const course=(x,y,w)=>{R(x,y,w,1,'#ffffff');R(x,y+1,w,1,WH[2]);R(x,y+2,w,1,WH[0])};
const cross=(cx,y,w,h,lit)=>{const x=Math.round(cx-w/2);R(x-2,y-2,w+4,h+4,WH[3]);R(x-2,y+h+1,w+4,1,WH[0]);R(x-2,y-3,w+4,1,WH[1]);R(x,y,w,h,GL);R(x,y,w,Math.ceil(h*.35),GL2);if(lit)R(x,y+Math.ceil(h*.4),w,Math.floor(h*.6),WX);R(x+Math.floor(w/2),y,1,h,WH[3]);R(x,y+Math.floor(h*.38),w,1,WH[3])};
const yew=(h,s,box=1)=>sprite(24,h,()=>{const P=['#0b2f2a','#124a33','#1c6638','#2f8544'];for(let j=0;j<h-15;j++){const w=(j/(h-15))*9.5+.5;for(let i=Math.ceil(-w);i<=w;i++){const u=i/w,k=(u<-.35?2.6:u<.3?1.8:.7)+hash(i,j,s)*1.1-.4;R(11.5+i,2+j,1,1,P[Math.max(0,Math.min(3,Math.round(k)))])}}const y=h-14;R(2,y,20,12,WH[3]);R(4,y+2,16,8,WH[2]);for(let x=5;x<20;x+=3)R(x,y+2,1,8,WH[1]);R(17,y,5,12,WH[1]);for(const x of [1,19]){R(x,y-1,4,14,x<9?'#ffffff':WH[2]);blob(x+1.5,y-3,1.7,1.7,'#ffffff')}},INK);
/* ---------- 庭園擺設 ---------- */
const drops = f => { for (const s of [-1, 1]) { for (let i = f; i < 14; i += 3) { R(28 + s * i * .7, 6 + (i / 5) ** 2 * 1.7, 1, 2, '#ffffff'); R(28 + s * (10 + i * .35), 20 + i * 1.1, 1, 2, '#ffffff'); } } for (let i = 0; i < 7; i++) R(10 + hash(i, f, 2) * 34, 34 + hash(i, f, 3) * 6, 3, 1, '#ffffff'); }; // 往下流的水
const basin = sprite(56,50,()=>{blob(28,39,27,9,CR[0]);blob(28,37,27,9,CR[2]);blob(28,36,25,7,CR[3]);blob(28,37,23,6,'#3a8fc4');blob(26,36,18,3.6,'#7ccbea');R(26,18,5,18,CR[2]);R(26,18,1,18,CR[3]);blob(28,20,11,3.4,CR[1]);blob(28,19,11,3,CR[3]);blob(28,19,9,2,'#7ccbea');for(const s of [-1,1]){for(let i=0;i<14;i++){R(28+s*i*.7,6+(i/5)**2*1.7,1,2,'#dcf6ff');}for(let i=0;i<14;i++)R(28+s*(10+i*.35),20+i*1.1,1,2,'#c8efff')}R(27,5,2,12,'#ffffff');for(let i=0;i<9;i++)R(10+hash(i,1,2)*36,34+hash(i,2,2)*6,3,1,'#ffffff')},INK);
const FOUNT = [0, 1, 2].map(f => sprite(56, 50, () => { ART.tools.paste(basin, 0, 0); drops(f); }));
const pillar = sprite(20, 52, () => { R(4, 13, 12, 36, WH[2]); R(4, 13, 3, 36, WH[3]); R(13, 13, 3, 36, WH[1]); for (let y = 20; y < 46; y += 7) R(4, y, 12, 1, WH[1]); R(2, 10, 16, 3, '#ffffff'); R(2, 13, 16, 1, WH[0]); blob(9.5, 6, 4, 4, WH[2]); blob(8.5, 5, 2, 2, '#ffffff'); R(2, 45, 16, 5, WH[1]); R(2, 45, 16, 1, '#ffffff'); }, INK);
const irongate = sprite(34, 50, () => {
  for (let i = 0; i < 34; i++) { const y = 13 - Math.sin(i / 33 * Math.PI) * 9; R(i, y, 1, 2, IR[1]); R(i, 18, 1, 1, IR[1]); if (i % 4 === 2) R(i, y, 1, 18 - y, IR[2]); }
  blob(16.5, 11, 3, 3, G[1]); blob(16.5, 11, 1.5, 1.5, G[2]);
  for (const x of [1, 27]) { for (const q of [0, 2, 5]) { R(x + q, 21, 1, 27, IR[q === 2 ? 2 : 1]); R(x + q, 19, 1, 2, G[1]); } for (const y of [22, 34, 46]) R(x, y, 6, 1, IR[1]); R(x + 2, 28, 2, 2, G[1]); }
}, INK);
const rail = sprite(16, 22, () => { // 左右不描邊，排在一起才會連起來
  R(0, 3, 16, 1, INK); R(0, 4, 16, 2, '#ffffff'); R(0, 6, 16, 2, WH[2]); for (const x of [1, 6, 11]) { R(x + 1, 8, 3, 2, WH[1]); blob(x + 2, 11, 1.8, 2.2, WH[3]); R(x + 1, 14, 3, 2, WH[2]); } R(0, 16, 16, 2, WH[3]); R(0, 18, 16, 3, WH[1]); R(0, 21, 16, 1, INK);
});
const PICS = { rail, pillar, irongate, yew: yew(46, 3), fountain: FOUNT[0],
  topiary: sprite(20,42,()=>{foliage([[10,8,6,5.5]],GREEN,4);foliage([[10,20,8.5,7]],GREEN,5);R(9,26,3,6,'#6b3a26');R(4,31,13,9,CR[2]);R(4,31,3,9,CR[3]);R(14,31,3,9,CR[1]);R(3,30,15,2,CR[3]);blob(10,35,2,2,RC[0])},INK),
  urn: sprite(22,36,()=>{R(4,28,14,7,WH[2]);R(4,28,14,1,'#ffffff');R(15,28,3,7,WH[1]);R(8,24,6,4,WH[1]);ball(10.5,20,6.5,5,WH);R(3,15,16,2,'#ffffff');for(let i=0;i<30;i++){const x=4+hash(i,1,3)*14,y=5+hash(i,2,3)*10;blob(x,y,1.8,1.6,i%3?GREEN[2+i%2]:['#ffffff','#f7b6cc','#b79aec'][i%9/3|0])}},INK),
  twinlamp: sprite(26,48,()=>{R(12,8,2,34,IR[1]);R(12,8,1,34,IR[2]);R(8,43,10,4,WH[1]);R(9,40,8,3,WH[3]);line(5,11,12,16,IR[1]);line(20,11,13,16,IR[1]);R(12,3,2,5,G[1]);for(const x of [2,18]){R(x,5,6,8,WX);R(x+1,6,2,5,'#fffbe0');R(x-1,3,8,2,IR[0]);R(x+1,1,4,2,IR[0]);R(x,13,6,1,IR[0])}},INK),
  parterre: sprite(50,36,()=>{R(1,1,48,34,'#e6d6b0');box(1,1,48,3);box(1,32,48,3);box(1,1,3,34);box(46,1,3,34);for(const [x,y] of [[8,7],[28,7],[8,21],[28,21]]){box(x,y,14,8);R(x+2,y+2,10,4,LAV[0]);for(let i=0;i<9;i++)R(x+2+hash(i,1,x)*9,y+2+hash(i,2,y)*3,1,1,i%2?LAV[1]:'#ffffff')}blob(25,18,4.5,4.5,GREEN[1]);blob(25,17.5,3,3,'#f07a98');blob(25,17,1.4,1.4,'#ffd6de')},INK),
  rosearch: sprite(52,60,()=>{for(const x of [4,42]){R(x,18,6,40,CR[2]);R(x,18,2,40,CR[3]);R(x+5,18,1,40,CR[0]);R(x-1,54,8,4,CR[1])}for(let a=0;a<=60;a++){const t=Math.PI*a/60,x=26-Math.cos(t)*19,y=20-Math.sin(t)*15;R(x-2,y-2,5,5,CR[2])}for(let a=0;a<130;a++){const t=Math.PI*hash(a,1,5),d=hash(a,2,5)*7-3.5,x=26-Math.cos(t)*(19+d),y=20-Math.sin(t)*(15+d);blob(x,y,2.2,1.8,GREEN[1+a%3]);if(a%4===0){blob(x,y,1.6,1.4,RC[a%3]);R(x,y,1,1,RC[3])}}roses(40,3,11,18,50,8,RC);roses(40,41,49,18,50,9,RC)},INK),
  gazebo: sprite(60,74,()=>{finial(30,9,G[1],G[2]);R(6,30,48,34,'#7d8f86');R(6,30,48,8,'#5a6c66');dome(30,8,26,20,CU,G[1]);band(5,30,51,CR);for(const x of [7,20,37,50]){R(x,34,4,32,CR[2]);R(x,34,1,32,CR[3]);R(x+3,34,1,32,CR[0])}R(4,64,53,3,CR[3]);R(2,67,57,3,CR[2]);R(0,70,60,3,CR[1]);R(13,54,35,3,WD[2]);R(13,57,35,2,WD[1]);roses(26,5,13,40,62,3,RC);roses(26,48,56,40,62,4,RC)},INK) };

/* ---------- 城堡建材：一格一塊，從下往上排成一面牆，屋頂放最上面。旁邊有沒有接東西，會決定要不要描邊、屋頂要不要變斜 ---------- */
const N = 16, SLATE = (x, y, w, h, u0 = 0, u1 = 1) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const row = j >> 2, u = u0 + (u1 - u0) * i / w; let k = u < .16 ? 3 : u < .6 ? 2 : 1; if (j % 4 === 3 || (i + (row & 1) * 4) % 8 === 7) k--; else if (hash((i + (row & 1) * 4) >> 3, row, x + 5) > .8) k++; R(x + i, y + j, 1, 1, SL[Math.max(0, Math.min(3, k))]); } };
const ASHLAR = (x, y, w, h, shade) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const row = j >> 3, seam = j % 8 === 7 || (i + (row & 1) * 8) % 16 === 15, u = i / w; R(x + i, y + j, 1, 1, shade ? (seam && u > .5 ? WH[1] : u < .14 ? WH[2] : u < .46 ? WH[3] : u < .74 ? WH[2] : u < .9 ? WH[1] : '#aaa297') : seam ? '#cfc5b5' : WH[2]); } };
const lip = (w, u) => { R(0, 0, w, 2, '#ffffff'); R(0, 2, w, 2, WH[2]); R(0, 4, w, 1, WH[0]); for (let i = 1; i < w; i += 4) { R(i, 5, 2, 5, WH[3]); R(i + 2, 5, 1, 5, WH[0]); } R(0, 11, w, 1, u ? WH[1] : '#cfc5b5'); };
const DRAW = {
  mstone: () => ASHLAR(0, 0, N, N), mwin: () => { ASHLAR(0, 0, N, N); cross(8, 3, 7, 9, 1); },
  meave: () => { ASHLAR(0, 0, N, N); lip(N); },
  mroof: () => SLATE(0, 0, N, N, .3, .5),
  mdormer: () => { SLATE(0, 0, N, N, .3, .5); R(3, 5, 10, 11, WH[3]); R(12, 5, 1, 11, WH[1]); cross(8, 8, 5, 6, 1); for (let j = 0; j < 5; j++) R(7.5 - j * 1.2, j, j * 2.4 + 1, 1, j < 1 ? '#ffffff' : WH[2]); R(7, 3, 2, 2, G[1]); },
  rwall: () => ASHLAR(0, 0, 48, N, 1), rwin: () => { ASHLAR(0, 0, 48, N, 1); cross(16, 3, 7, 9, 1); R(34, 3, 5, 9, WH[1]); R(35, 4, 3, 7, GL); },
  reave: () => { ASHLAR(0, 0, 48, N, 1); lip(48, 1); },
};
const ROOFS = { mroof: 1, mdormer: 1 }, cache = new Map();
function block(k, near) { // near：上右下左有沒有接東西，左右是不是接著屋頂
  const key = k + near.join(''); if (cache.has(key)) return cache.get(key);
  const [up, right, down, left, roofL, roofR] = near, w = k[0] === 'r' ? 48 : N, slantL = ROOFS[k] && !roofL, slantR = ROOFS[k] && !roofR;
  const im = sprite(w, N, () => {
    DRAW[k]();
    if (ROOFS[k] && !up) { R(0, 0, w, 1, INK); R(0, 1, w, 1, SL[0]); }
    if (!ROOFS[k]) { if (!up) R(0, 0, w, 1, INK); if (!left) R(0, 0, 1, N, INK); if (!right) R(w - 1, 0, 1, N, INK); }
    if (!down) { if (!ROOFS[k]) { R(0, N - 5, w, 1, '#ffffff'); R(0, N - 4, w, 3, WH[1]); if (!left) R(0, 0, 1, N, INK); if (!right) R(w - 1, 0, 1, N, INK); } R(0, N - 1, w, 1, INK); }
  });
  if (slantL || slantR) { const g = im.getContext('2d'), both = slantL && slantR; for (let j = 0; j < N; j++) { const cut = Math.round((N - 1 - j) * (both ? .5 : .9)); // 兩邊都沒有接屋頂就變成尖的
    if (slantL) { g.clearRect(0, j, cut, 1); g.fillStyle = INK; g.fillRect(cut, j, 1, 1); if (j > 1) { g.fillStyle = SL[3]; g.fillRect(cut + 1, j, 2, 1); } } if (slantR) { g.clearRect(N - cut, j, cut, 1); g.fillStyle = INK; g.fillRect(N - 1 - cut, j, 1, 1); } } }
  cache.set(key, im); return im;
}
const mdoor = sprite(18, 32, () => { R(1, 9, 16, 22, WH[3]); blob(8.5, 9, 7.5, 7.5, WH[3]); R(16, 9, 1, 22, WH[1]); blob(8.5, 10, 5.5, 5.5, INK); R(3, 10, 12, 21, INK); blob(8.5, 11, 4.5, 4.5, '#33517a'); R(4, 11, 10, 20, '#33517a'); for (const x of [6, 11]) R(x, 9, 1, 22, '#5b7fae'); R(8.5, 7, 1, 24, INK); R(4, 14, 10, 1, G[1]); R(4, 25, 10, 1, G[1]); R(7, 19, 1, 2, G[2]); R(10, 19, 1, 2, G[2]); R(7, 1, 4, 3, G[1]); }, INK);
const mchim = sprite(12, 26, () => { R(2, 5, 8, 20, WH[2]); R(8, 5, 2, 20, WH[1]); R(1, 4, 10, 3, WH[3]); R(1, 7, 10, 1, WH[0]); R(3, 1, 2, 3, '#a4553a'); R(7, 1, 2, 3, '#a4553a'); for (const y of [12, 18]) R(4, y, 3, 3, SL[1]); }, INK);
const rcone = sprite(56, 66, () => { const c = 27.5; R(c, 1, 1, 9, IR[1]); blob(c, 8, 1.6, 1.6, G[1]); for (let j = 0; j < 52; j++) { const w = 26 * (j / 52) ** 1.1 + .5; for (let i = Math.ceil(-w); i <= w; i++) { const u = i / w, row = j >> 2; let k = u < -.45 ? 3 : u < .1 ? 2 : u < .65 ? 1 : 0; if (j % 4 === 3 && (i + row * 2 & 3)) k--; R(c + i, 10 + j, 1, 1, SL[Math.max(0, k)]); } } R(1, 62, 54, 1, '#ffffff'); R(1, 63, 54, 2, WH[1]); }, INK);
const none = [0, 0, 0, 0, 0, 0]; Object.keys(DRAW).forEach(k => { PICS[k] = block(k, none); }); Object.assign(PICS, { mdoor, mchim, rcone });
const BLOCKS = new Set([...Object.keys(DRAW), 'mdoor', 'mchim', 'rcone']);
function joined(k, x, y, map) { // map：座標 → 建材的種類
  if (!DRAW[k]) return PICS[k]; const w = k[0] === 'r' ? 3 : 1, at = (a, b) => map.get(a + ',' + b), solid = q => q && q !== 'mchim' ? 1 : 0;
  let up = 1, down = 1; for (let i = 0; i < w; i++) { if (!solid(at(x + i, y - 1))) up = 0; if (!solid(at(x + i, y + 1))) down = 0; }
  const l = at(x - 1, y), r = at(x + w, y); return block(k, [up, solid(r), down, solid(l), l && (ROOFS[l] || l === 'rcone') ? 1 : 0, r && (ROOFS[r] || r === 'rcone') ? 1 : 0]);
}

/* ---------- 城堡：玫瑰莊園。門在正中間 ---------- */
const castle = sprite(232,214,()=>{const M=116;
 // 中央圓頂
 finial(M,10,G[1],G[2]);dome(M,10,30,34,CU,G[1]);brick(M-26,46,52,30,CR,{r:8,l:16,seam:.6});band(M-28,46,57,CR);for(const d of [-17,0,17])win(M+d,54,8,17,CR);
 mansard(M,78,62,74,24,CU,G[1]);for(const d of [-46,-23,23,46]){R(M+d-6,84,13,17,CR[3]);for(let j=0;j<7;j++)R(M+d-j,77+j,j*2+1,1,CU[j%3?1:3]);win(M+d,88,6,11,CR)}
 brick(M-72,104,144,100,RB,{r:4,l:9,vary:1,seam:.7});band(M-74,104,148,CR);band(M-74,152,148,CR);R(M-74,196,148,10,CR[1]);R(M-74,196,148,1,CR[3]);
 for(const d of [-60,-40,40,60]){win(M+d,115,10,26,CR);win(M+d,164,10,24,CR)}
 // 左右翼樓
 two(s=>{const x=M+s*88;brick(x-20,90,40,116,CR,{r:8,l:16,round:1,seam:.6});dome(x,62,23,24,CU,G[1]);finial(x,62,G[1],G[2]);band(x-22,88,45,CR);band(x-22,140,45,CR);band(x-22,198,45,CR);win(x,102,10,26,CR);win(x,154,10,28,CR)});
 // 門廊
 for(let j=0;j<16;j++)R(M-j*1.8-1,102+j,j*3.6+2,1,CR[j<2?1:3]);blob(M,112,3.4,3.4,RC[0]);blob(M,112,1.6,1.6,RC[1]);R(M-30,118,61,4,CR[3]);R(M-30,122,61,2,CR[0]);R(M-28,124,57,82,CR[2]);
 win(M,130,14,24,CR);for(const d of [-26,-15,12,23]){R(M+d,124,5,80,CR[3]);R(M+d+3,124,2,80,CR[1]);R(M+d-1,124,7,2,CR[2])}R(M-28,160,57,2,CR[0]);R(M-28,156,57,4,CR[3]);door(M,206,10,38,CR,WD,G);
 two(s=>{const a=M+s*50;roses(90,a-6,a+6,120,206,40+s,RC);const b=M+s*104;roses(50,b-5,b+3,150,206,50+s,RC)});
 R(4,204,224,6,CR[1]);R(4,204,224,1,CR[3]);R(M-20,206,41,2,CR[3]);R(M-23,208,47,3,CR[2])},INK);
return { castle, PICS, FOUNT, BLOCKS, joined, KIT: { ASHLAR, SLATE, lip, cross, WH, SL, IR, G } }; // KIT：房子外觀的白石零件（house.js）也用這些畫法
})();
