/**
 * Little familiars, an original set of four illustrated compositions.
 * Works in an ordinary browser, Node, resvg and librsvg without a dependency.
 * Each SVG is intended to render as its own image.
 */
const colours = [
 // sky high, sky low, ink, fur, fur shadow, blush, accent, highlight, sparks
 [
  ['#484a88','#b7a8ea','#543963','#fff7e0','#efc7b1','#f49a98','#a991e7','#f6d9ff','#ffdc82'],
  ['#274d6d','#99d4cf','#414267','#fff6ef','#eeccce','#ee8794','#6ba4d2','#b8f7ed','#ffdd92'],
  ['#784a76','#e5b1cb','#614068','#ffece6','#eeb9ba','#ea8991','#b177b2','#fce2e5','#ffd98d'],
  ['#303d76','#8f96d1','#49395c','#ffd899','#f3a063','#fd8786','#7b83cb','#c3e0ff','#ffe295']
 ],
 [
  ['#f2a9be','#ffdfce','#854d54','#fff8e8','#f6ccbe','#fc9293','#de687a','#ffe7a5','#ffc665'],
  ['#9acbc4','#fff0cf','#594856','#fff3de','#f1c6a8','#ff8892','#529f98','#fcedbf','#ffd17b'],
  ['#bcabed','#ffe4e9','#664965','#fff9ee','#e9c6d4','#f493b1','#a06abf','#ffe6a6','#ffd37b'],
  ['#f9c08d','#ffebd6','#894f50','#fff3ee','#f3c9ba','#ff8290','#e06b5e','#ecfbab','#ffcc6b']
 ],
 [
  ['#f0c178','#ffe5c8','#793b30','#e9ab65','#c47749','#fc7573','#eb6757','#ffe3b5','#ffcf62'],
  ['#a2c5b4','#fff1cd','#66463a','#df9c62','#af6342','#f88173','#659f83','#fff1bb','#f8ba59'],
  ['#d18e86','#ffe0b6','#693c38','#efaf74','#c5734d','#fa8b7b','#d94456','#fff0ba','#ffde75'],
  ['#93aec7','#f8e3d7','#67413e','#f4c680','#d99157','#fc8379','#7293ba','#ffefb0','#ffc766']
 ],
 [
  ['#155666','#69bcb3','#6d3f47','#ffad60','#e97342','#fc7575','#b93645','#b1f9e0','#ffdb88'],
  ['#514671','#c085a3','#683654','#fff2df','#f1bea9','#fc8293','#a22758','#bff9e8','#ffd991'],
  ['#245167','#86aabc','#663e48','#ffb678','#db704a','#ef6967','#9a2330','#ade8e2','#ffdf89'],
  ['#963e54','#e69d84','#77333e','#fff8de','#f1bd9b','#f6897b','#168884','#bdf6cf','#ffd582']
 ]
];
const round = n => Math.round(n*100)/100;
const point = (x,y) => round(x)+' '+round(y);
const tau = Math.PI*2;

export function artwork(seed, device) {
  if (!Number.isSafeInteger(seed) || seed<0) throw new TypeError('seed must be a nonnegative integer');
  if (device!=='desktop' && device!=='phone') throw new TypeError('device must be phone or desktop');
  const phone=device==='phone', scene=seed%4, night=scene===0||scene===3;
  const W=phone?1100:1920,H=phone?2390:1080;
  // Four variants cycle before a palette repeats. Details have independent randomness.
  const variant=Math.floor(seed/4)%4;
  let state=seed>>>0;
  function rand() {
    state=(state+0x6D2B79F5)>>>0;
    let n=state; n=Math.imul(n^n>>>15,n|1);
    n^=n+Math.imul(n^n>>>7,n|61);
    return ((n^n>>>14)>>>0)/4294967296;
  }
  const rr=(a,b)=>round(a+(b-a)*rand());
  const pick=a=>a[Math.floor(rand()*a.length)];
  const [top,bottom,ink,fur,shade,blush,accent,light,sun]=colours[scene][variant];
  const milk='#fff8e3',white='#fffef5',gold='#efae56',rose='#f87378',leaf='#72a676';
  const bgInk=night?light:milk;
  const sign=rand()>.5?-1:1;
  const viewX=phone?550:960+sign*rr(45,160),viewY=phone?1425:540;
  const zoom=phone?rr(1,1.095):rr(.93,1.015);
  const esc=id=>'url(#'+id+')';
  const grad=(id,colors,radial=false,xy='')=>{
    const tag=radial?'radialGradient':'linearGradient';
    return '<'+tag+' id="'+id+'" '+(xy||(radial?'':'x1="0" y1="0" x2="0" y2="1"'))+'>'+colors.map((c,i)=>{
      const [col,a=1]=Array.isArray(c)?c:[c];return '<stop offset="'+round(100*i/(colors.length-1))+'%" stop-color="'+col+'" stop-opacity="'+a+'"/>';
    }).join('')+'</'+tag+'>';
  };
  const group=(x,y,rot,s,content,attrs='')=>'<g transform="translate('+point(x,y)+') rotate('+round(rot)+') scale('+(typeof s==='number'?round(s):s)+')" '+attrs+'>'+content+'</g>';
  const flip=(s,content)=>group(0,0,0,s+' 1',content);
  const both=fn=>[-1,1].map(s=>flip(s,fn(s))).join('');
  const multi=(count,fn)=>Array.from({length:count},(_,i)=>fn(i)).join('');
  const alpha=(a,content)=>'<g opacity="'+round(a)+'">'+content+'</g>';
  const paint=(fill,sw,stroke)=>' fill="'+(fill||'none')+'"'+(sw?' stroke="'+stroke+'" stroke-width="'+round(sw)+'"':'');
  const p=(d,f,w=0,l=ink,a='')=>'<path d="'+d+'"'+paint(f,w,l)+' '+a+'/>';
  const stroke=(d,l=ink,w=4,a='')=>p(d,'none',w,l,a);
  const o=(x,y,rx,ry,f,w=0,l=ink)=>'<ellipse cx="'+round(x)+'" cy="'+round(y)+'" rx="'+round(rx)+'" ry="'+round(ry)+'"'+paint(f,w,l)+'/>';
  const dot=(x,y,r,f,w,l)=>o(x,y,r,r,f,w,l);
  const halo=(x,y,r)=>dot(x,y,r,esc('glow'));
  const dash=(d,l=ink,w=3,seq='6 9')=>stroke(d,l,w,'stroke-dasharray="'+seq+'"');
  const ring=(x,y,rx,ry,c,w=2)=>o(x,y,rx,ry,'none',w,c);
  const defs='<defs>'+
    grad('sky',[top,bottom])+
    grad('glow',[[light,.85],[light,.31],[light,0]],true)+
    grad('cheek',[[blush,.95],[blush,.55],[blush,0]],true)+
    grad('softfur',[fur,fur,shade])+
    grad('lightfur',[white,milk,'#ffdfc0'])+
    grad('honey',[white,sun,'#f19750'])+
    grad('coat',[light,accent,accent])+
    grad('metal',[sun,'#fff6b9','#ebb46b',sun],'','x1="0" y1="0" x2="1" y2="1"')+
    grad('jam',['#ffb283','#f66466','#ca3f56'])+
    grad('jade',['#fffbd8','#93e7bc','#38968b'])+
    grad('eye',[ink,ink,'#af6755'])+
    grad('caramel',['#f9b55b','#f08738','#bd5640'])+
    grad('cream',[white,milk,'#f7c999'])+
    grad('pancake',['#ffc779','#ffdc9d','#ef9850'])+
    grad('aurora',[[light,0],[milk,.25],[light,0]])+
    '</defs>';
  // The same illustrated motifs recur on the costume and its surroundings.
  const gleam=(x,y,r,c=milk,a=0)=>group(x,y,a,r/20,p('M0-27Q1-3 20 0Q1 2 0 27Q-2 3-20 0Q-2-3 0-27Z',c));
  const star=(x,y,r,angle=0,c=esc('honey'),sw=3)=>group(x,y,angle,r/50,
    p('M-12-39 Q0-65 12-39 L22-21 42-18 Q62-14 48 2 L31 17 34 37 Q36 58 16 47 L0 39-17 47 Q-37 57-33 34 L-30 17-46 1 Q-63-17-41-19 L-21-21Z',c,sw)+
    stroke('M-11-27 L-4-39 Q0-46 4-37',white,4)+o(-24,-8,5,4,white));
  const heart=(x,y,size,c=rose,a=0,w=0)=>group(x,y,a,size/32,p('M0 28 C-8 22-25 10-30-4 C-40-32-8-34 0-15 C13-39 42-24 28-1 Q18 17 0 28Z',c,w)+o(-18,-14,5,3,'#fff9de'));
  const petal=(x,y,r,c,ang=0)=>group(x,y,ang,r/25,p('M0 20 C-16 8-22-24-7-20 Q-1-18 0-12 Q6-26 13-18 C25-9 11 11 0 20Z',c));
  const flower=(x,y,r,angle=0,c=milk,count=5)=>group(x,y,angle,r/46,
    multi(count,i=>group(0,0,360*i/count,1,p('M-6 0 C-37-17-14-60 0-40 C14-60 35-16 6 0Z',c,2,ink)+stroke('M0-18 0-5',sun,3)))+
    dot(0,0,12,sun,2.5)+dot(-3,-4,4,white));
  const gem=(x,y,r,c=esc('jade'))=>group(x,y,0,r/32,
    dot(0,0,35,esc('metal'),3)+dot(0,0,28,c,2)+stroke('M-19-6 Q-15-17-4-19',white,5)+dot(-9,13,3,white)+gleam(10,5,9));
  const ribbon=(x,y,r,angle=0,col=accent)=>group(x,y,angle,r/84,
    both(()=>p('M0 4 Q28 24 48 72 L25 63 15 77 Q18 43-9 15Z',col,4)+
      p('M2-7 C37-50 84-65 82-14 Q91 59 18 18 L1 12Z',col,4)+
      alpha(.36,p('M14 11 Q62-14 73 15 Q56 31 14 11Z',ink))+
      stroke('M21-7 Q43-24 58-23',milk,3))+
    p('M-16 6 Q-25-20-5-18 Q21-23 18-2 Q17 19 2 17 Q-17 18-16 6Z',col,4)+gem(0,-1,13,esc('honey')));
  const sprig=(x,y,s,a,colour=leaf)=>group(x,y,a,s,
    stroke('M0 24 C-10-20 26-55 16-111',ink,3)+
    multi(4,i=>group([1,6,14,18][i],-i*22,-40+(i%2)*82,.77+i*.05,
      p('M0 0Q-33-16-8-52Q19-37 0 0Z',colour,2.5)+stroke('M-4-30 0-4',milk,2))));
  const cheeks=(x,y,r)=>both(()=>o(x,y,r,r*.59,esc('cheek'))+multi(3,i=>stroke('M'+point(x-13+i*11,y+4)+'l5-10',blush,3.6))+dot(x+20,y-8,2.6,milk));
  const expression=Math.floor(rand()*5);
  function eyes(x,y,r,mode=expression) {
    return both(s=>group(x,y,0,r/23,
      (mode===1||(mode===2&&s===1))?
        stroke('M-20 4 Q-4 21 21-2',ink,7)+stroke('M14 4 24 6',ink,4):
        mode===3?stroke('M-20 7 Q-5-16 17 0 L22 7',ink,7):
        o(0,0,20,25,esc('eye'),3)+stroke('M15-18 23-23',ink,4)+dot(-6*s,-10,7.6,white)+dot(8*s,6,3.7,white)+
          (mode===4?gleam(-5,10,6,sun):o(-2,17,6,3,'#efb78d'))));
  }
  function mouth(y=0,scale=1) {
    return group(0,y,0,scale,
      ((expression===0||expression===3)?p('M-13 5Q-8 42 10 26Q16 19 14 5Z','#9b524e',3.5)+p('M-6 21 Q0 14 10 19 Q6 35-6 21Z','#ff9b95'):'')+
      p('M-10-8 Q0-14 10-8 Q13-4 0 4 Q-13-3-10-8Z',ink)+o(-3,-7,3,1.5,milk)+
      stroke('M-23 5 Q-9 19 0 3 Q13 20 24 5',ink,4.3));
  }
  function paw(x,y,r=1,a=0,c=esc('softfur')){
    return group(x,y,a,r,p('M-37 2C-41-25-25-45 8-43C35-42 45-20 41 6C36 45-34 48-37 2Z',c,5)+
      stroke('M-16 17-15 28M4 20 4 31',ink,3)+o(-10,-23,13,5,white));
  }
  const hair=(x,y,w=1,c=shade)=>group(x,y,0,w,p('M-28-3Q-2 45 4 1Q31 29 19-10Q-2-24-28-3Z',c));


  function kitten(){
    const furPatch=variant===3?'#e78348':pick(['#eebc94','#bd9ec9','#e8aa86','#bdabbc']);
    const hat=variant%2;
    const arc='M-36-363C-213-271-286-42-117 97C28 215 221 180 320 48C273 305 0 427-221 293C-471 145-425-284-36-363Z';
    const kittenHead=
      both(()=>p('M52-88 Q114-186 158-188 Q191-190 181-45 L152 12Z',esc('softfur'),5)+
          p('M95-82 Q132-141 156-150 Q173-153 165-47Z','#feb5ad',3))+
      p('M-176-47 C-151-163 137-194 175-43 Q230 93 100 116 C20 132-151 134-179 78 Q-206 25-176-47Z',esc('softfur'),5)+
      p('M-162-78Q-90-148 16-135Q25-87-32-80Q-69-73-58-40Q-139-15-162-78Z',furPatch)+
      hair(40,-115,.84,furPatch)+
      cheeks(120,44,54)+eyes(81,12,22)+mouth(38,.92)+
      both(()=>stroke('M153 31 212 20 M160 48 218 51 M150 64 199 81',ink,4)+
        stroke('M67-30 Q76-36 86-32',ink,3.8))+
      (hat?group(-85,-121,-22,.93,
       p('M-70 44 Q-40-70-15-108Q9-153 135-100Q70-99 81 36Z',esc('coat'),5)+
       star(126,-96,24,10)+star(14,-42,24,22)+
       multi(4,i=>gleam([-16,37,55,70][i],[7,-90,-7,-66][i],10))+
       p('M-81 46 Q-92 13-56 14 Q15-1 84 15 Q102 17 97 45 Q97 66 56 57 Q-1 47-57 58 Q-79 59-81 46Z',milk,4)):
       group(120,-100,17,1,star(0,0,42,-10)+star(-42,18,19,-8,accent)+gleam(44,6,11)));
    return group(0,5,rr(-5,3),1,
      p(arc,esc('honey'),5)+
      p('M-37 88 Q113 175 204 57 C232 16 214-16 213-51 C215-121 311-97 304 18 Q289 194 68 209Z',esc('softfur'),5)+
      p('M215-49 C226-124 311-83 300 13 Q261-9 222 7Z',furPatch)+
      stroke('M218 25 Q255 14 293 42 M207 52 Q249 48 276 79',furPatch,14)+
      o(30,106,146,111,esc('softfur'),5)+
      group(7,-65,rr(-7,7),.97,kittenHead)+
      p('M-91 46Q-5 92 130 38Q182 83 101 97Q39 126-84 82Z',accent,4)+
      dash('M-75 72 Q-6 114 130 72',light,4)+
      p('M-349-130 C-350 32-228 144-53 167C122 191 265 118 320 48C274 304 0 427-221 293C-347 210-401 9-349-130Z',esc('honey'),5)+
      stroke('M-332-47Q-270 207-14 201Q162 208 278 117',white,6)+
      dash('M-356 7 Q-291 350-16 322 Q151 306 252 173','#c78854',3,'4 11')+
      paw(-52,145,1.05,21)+paw(88,140,.97,-14)+
      multi(6,i=>star([-290,-234,-152,-67,41,152][i],[86,172,235,270,255,214][i],[15,21,29,18,29,17][i],rr(-28,27),milk,1.5))+
      o(-213,247,35,17,'#fdaf7a')+stroke('M-285 108 Q-277 134-238 130',ink,5)+
      group(-154,218,0,1,stroke('M0 57V150',sun,4)+dot(0,119,8,milk,2)+gem(0,163,22))+
      group(271,179,0,1,stroke('M0 0V113',sun,3)+dot(0,21,7,milk,2)+star(0,118,37,16)+gleam(40,103,11))+
      group(106,321,0,1,stroke('M0-23V90',sun,4)+gem(0,31,16)+star(0,96,39,7)+gleam(-43,116,12))+
      star(302,-178,61,-13)+gleam(365,-220,22)+
      star(-261,-132,32,-18,light)+gleam(-271,-194,21)
    );
  }
  function macaroon(x,y,r,rot,c){
    return group(x,y,rot,r/73,
      p('M-63 12 Q-79-1-61-12 L61-12Q81 0 64 13Z',milk,3)+
      both(()=>dot(48,1,5,sun))+
      p('M-71-12 Q-61-60-1-55Q59-58 71-12Q72-5 0-4Q-71-5-71-12Z',c,4)+
      p('M-71 14 Q0 8 71 14Q60 56-5 53Q-62 48-71 14Z',c,4)+
      dash('M-58-18 H59 M-58 24 H57',milk,4,'3 9')+stroke('M-43-32Q-31-41-16-40',white,5));
  }
  function tea(){
    const tulip=pick([rose,'#ffb75f','#e993b7']);
    const ear=c=>group(77,-105,c,.92,
       p('M-37 14 C-74-66-53-224 3-237C65-255 73-94 35 9Z',esc('softfur'),5)+
       p('M-21-10 C-34-65-21-206 3-198C36-190 42-78 19-14Z','#ffb7b3')+
       stroke('M7-164Q18-149 14-97',milk,6));
    const bunny=group(-15,-63,rr(-7,7),1,
      flip(-1,ear(rr(13,30)))+ear(rr(4,15))+
      p('M-153-52C-103-159 90-160 151-58 C194 18 203 116 61 124 C-78 139-218 114-153-52Z',esc('softfur'),5)+
      hair(-7,-104,.81)+
      cheeks(110,43,47)+eyes(73,10,20)+mouth(42,.8)+
      both(()=>stroke('M55-33Q66-41 77-38',ink,3.7))+
      group(115,-88,12,1,sprig(-10,-5,.82,42)+ribbon(-14,0,58,-22)+flower(9,-24,34,4,tulip)+flower(-43,6,23,21,milk)));
    const teacup=
      p('M210 108 C407 30 409 262 176 267 L171 222 C342 227 344 106 207 153Z',esc('coat'),5)+
      stroke('M253 111 C370 82 372 184 295 223',light,6)+
      o(2,331,327,54,esc('coat'),5)+o(0,321,311,43,esc('lightfur'),4)+ring(0,322,281,33,gold,4)+
      p('M-103 293L99 290Q140 346 0 344Q-132 344-103 293Z',accent,5)+
      p('M-237 95 Q-228 330 0 317Q212 330 237 95Z',accent,5)+
      p('M-214 128C-199 238-121 295-1 294Q129 293 193 178Q81 261-28 252C-113 245-146 220-177 132Z',light)+
      o(0,99,239,45,esc('lightfur'),5)+o(0,103,217,32,'#895140',3)+
      o(-2,105,208,26,'#d48c55');
    return group(9,13,rr(-3.5,4),1,
      stroke('M213 74C169-14 339-31 303-110Q272-182 242-152C214-121 287-98 312-156Q331-200 286-236',milk,6)+
      heart(301,-273,28,rose,18)+heart(258,-316,13,accent,-13)+
      group(-203,103,-30,1,stroke('M0 12V-161',ink,23)+stroke('M0 9V-162',sun,15)+o(0,-182,26,47,esc('metal'),4)+stroke('M-14-180Q-14-209-1-215',milk,4))+
      teacup+o(1,70,144,55,esc('softfur'),4)+bunny+
      ribbon(0,81,60,-2)+
      p('M-239 91Q-233 186-196 173Q-171 203-137 184Q-111 217-75 193Q-52 218-6 202Q25 219 59 199Q100 217 133 185Q169 207 194 169Q235 176 238 90C228 146-180 168-239 91Z',milk,4)+
      stroke('M-231 109 C-143 166 172 152 230 111',gold,4)+
      paw(-121,118,1.02,-13)+paw(126,118,.94,21)+
      group(0,232,0,1,both(()=>group(51,-9,61,.57,sprig(0,0,1,0)))+flower(0,0,50,-1,tulip)+both(()=>flower(82,0,19,13,milk)))+
      group(-228,296,0,.76,sprig(-16,3,1,-44)+sprig(-12,-1,1,1)+flower(12,-12,59,-20,tulip)+flower(-56,12,36,26,milk)+flower(54,26,34,3,light))+
      group(249,302,-5,.95,macaroon(0,0,65,-12,tulip)+macaroon(-22,-54,62,4,'#91c897'))+
      macaroon(-308,-130,52,-21,accent)+flower(348,0,39,12,tulip)+flower(-323,-240,26,26,milk)+
      both(()=>flower(159,370,16,-5,white)));
  }


  function berry(x,y,r,a){
    return group(x,y,a,r/57,
      p('M0 62 C-21 58-67-11-47-36 C-39-49-17-57 2-47C20-57 45-51 50-33Q63 2 12 57Z',esc('jam'),4)+
      p('M-1-48 Q-18-72-35-58L-21-44Q-40-50-51-28Q-30-33-15-29Q-15-11-3-9L5-37Q25-21 44-25L22-44Q43-49 37-62L8-50Q11-71-9-73Z',leaf,3)+
      multi(10,i=>o([-26,-3,21,-39,-19,5,31,-14,11,1][i],[-16,0,-14,-6,9,23,4,27,6,42][i],2.5,5,milk))+
      stroke('M-34-20Q-38-16-37-12',milk,6));
  }
  function bread(y,r,c){
    return group(0,y,0,r,p('M-221-34 C-284 35-210 59-18 57 C227 63 257 27 220-39Z',esc('pancake'),5)+
      o(0,-31,227,44,c,4)+stroke('M-215 0 Q-126 40 128 19',milk,6)+
      dash('M-187 29Q-27 65 181 24','#cc7547',4,'2 11'));
  }
  function bear(){
    const hat=group(-23,-105,-9,.95,
       p('M-115-3Q-135-87-124-97 C-220-109-182-211-99-193C-61-253 23-242 48-204C115-239 196-146 111-96L99-9Z',esc('cream'),6)+
       stroke('M-94-192Q-74-179-85-155 M40-202Q72-191 60-162 M-117-98Q-99-96-92-82M110-95Q78-84 71-77','#ebbb92',6)+
       p('M-133-36 Q-17-86 111-39L101 2 Q-16-42-118 10Z',accent,5)+dash('M-118-22Q-2-67 105-26',milk,5)+
       berry(66,-68,35,23));
    const bearHead=group(0,-46,rr(-5,5),1,
      both(()=>dot(150,-86,71,esc('softfur'),6)+dot(150,-86,46,'#c57153',4)+dot(150,-86,33,'#ffb48d'))+
      p('M-174-25 C-163-185 150-197 178-32C219 133 62 134-2 134C-120 134-204 98-174-25Z',esc('softfur'),6)+
      hair(0,-101,1)+hat+o(0,58,73,58,milk)+cheeks(120,55,47)+eyes(83,15,21)+mouth(49,1.14)+
      o(0,35,19,12,ink)+o(-6,30,6,3,white)+
      both(()=>stroke('M63-30Q74-37 90-31',ink,4)+dot(134,-19,3.3,shade)+dot(145,-4,3.9,shade)+dot(129,-4,3,shade)));
    return group(0,8,rr(-4,4),.99,
      p('M-160 260Q-174 59-98 29H86Q184 98 177 282Z',esc('softfur'),5)+
      both(()=>p('M108 40 Q139 50 184 83 Q203 89 217 75 L238 115 Q184 183 106 126Z',esc('softfur'),5)+p('M165 75L193 83Q190 116 211 122L191 141Q160 119 165 75Z',accent,3))+bearHead+ribbon(3,112,72,-4)+
      group(-246,64,-31,1,
        stroke('M0 120V-114',ink,23)+stroke('M0 122V-118',gold,14)+
        p('M0-198C-27-159-65-134-40-95Q0-58 39-96C56-120 31-165 0-198Z',esc('metal'),4)+
        stroke('M-23-116Q-25-136-16-145',milk,6)+
        paw(2,27,.99,-35))+
      group(239,67,22,1,stroke('M0 90V-137',ink,18)+stroke('M0 91V-143',milk,12)+
         berry(3,-126,54,-20)+paw(-6,27,.96,31))+
      o(0,338,330,65,accent,5)+o(0,327,326,58,milk,5)+ring(0,327,288,44,accent,4)+
      bread(301,1.07,'#e89445')+bread(245,1.03,'#e38d47')+bread(182,1,'#f5ae58')+
      p('M-209 145 C-187 114-114 119-71 110C56 102 193 101 210 146C245 214 179 187 166 208C151 225 178 281 143 282C106 284 137 209 101 206Q55 191 42 212C37 241 12 229 12 200C-11 165-89 190-99 206 C-113 237-81 314-123 312C-155 311-131 236-164 220Q-237 212-209 145Z',esc('caramel'),4)+
      stroke('M-192 161 C-196 185-174 198-152 198 M156 121Q200 133 193 151 M-122 240L-120 285 M144 247V262','#ffdf8e',6)+
      group(-16,126,-4,1,p('M-56-11 L-10-25 49-7V10 L9 29-56 11Z','#e7ae50',3)+p('M-56-11L-11-28 49-7 10 11Z','#ffed9e',3)+stroke('M-41-9 L-14-20',milk,4))+
      berry(-115,96,54,-32)+berry(98,104,47,17)+
      group(-225,306,0,1,sprig(-17,3,.54,-43)+berry(-3,0,42,-53)+dot(47,29,20,'#716995',3)+gleam(41,22,7))+
      group(246,287,19,1,berry(-16,11,58,12)+flower(-11,-26,24,7)+dot(27,34,24,'#7974a2',4)+gleam(20,27,8))+
      heart(-274,-213,38,accent,-24)+heart(290,-180,25,rose,15)+flower(296,-279,33,25,milk));
  }
  function wisp(x,y,scale,a){
    return group(x,y,a,scale,halo(0,-12,118)+p('M22 38 C-26 67-55 19-25-24Q-3-50-14-95Q-4-77 17-66Q39-55 28-16C56-6 44 28 22 38Z',esc('jade'),3,'#a4ecce')+
      p('M0 32Q-22 17 2-8Q11-19 8-38 Q41 15 0 32Z',milk)+dot(-12,6,4,ink)+dot(14,6,4,ink)+gleam(51,-51,10));
  }
  function tassel(x,y,size,a,c=accent){
    return group(x,y,a,size,
      stroke('M0-14V84',sun,4)+dot(0,9,9,milk,3)+gem(0,39,17)+dot(0,66,7,sun,2)+
      p('M-12 80Q-16 120-25 165Q-9 174 21 164Q11 125 12 80Z',c,3)+
      stroke('M-8 99Q-10 139-15 160M0 100V164M7 100L13 160',sun,2.5)+o(0,87,14,9,esc('metal'),2));
  }
  function fox(){
    const tail=group(-2,115,-4,1,
      p('M-35 162 C-133 7-117-81-53-191 Q11-276-26-359 C141-301 128-127 92-12Q62 89 24 162Z',esc('softfur'),5)+
      p('M-82-136 C-58-200 19-232-26-359Q133-300 103-40Q88-115 56-115L38-78Q31-138-3-155L-25-111Q-29-184-82-136Z',esc('lightfur'),4)+
      stroke('M67-162 Q94-237 43-282',gold,5)+star(54,-182,14,-22)+
      stroke('M25-88 Q45-44 7 40',milk,5));
    const tails=both(()=>group(40,39,34,1.09,tail)+group(141,111,68,.97,tail)+group(140,236,104,.93,tail));
    const head=group(0,-73,rr(-6,6),1,
      both(()=>p('M66-84Q91-146 190-204 Q207-119 161-8Z',esc('softfur'),5)+
        p('M116-91Q130-133 173-164Q195-84 142-42Z','#ff9e91',3)+
        p('M113-85Q105-109 129-124L138-90L157-108Q148-72 131-65Z',milk))+
      p('M-166-3Q-146-134-2-129Q136-135 165-12L205 54 Q82 139 0 139 Q-104 129-209 55Z',esc('softfur'),5)+
      p('M-208 54Q-140-11-87 35 Q-45 59-3 55 Q46 64 91 32 Q153-16 204 54L177 70L190 83Q95 99 79 117Q0 177-94 113Q-152 92-189 88 L-171 69Z',esc('lightfur'),3)+
      cheeks(119,45,45)+eyes(87,10,20,expression===2?1:expression)+mouth(60,.91)+
      p('M0-90 Q8-66 23-57 Q9-51 0-28 Q-7-47-22-57Q-6-66 0-90Z',accent)+
      both(()=>p('M28-74 Q57-60 34-42 Q44-58 28-74Z',accent)+
        p('M108-35Q126-43 135-28Q123-32 108-19Z',milk)+
        stroke('M135 24 L150 15 M143 36 157 28',accent,4))+
      group(-116,-94,-18,1,sprig(-4,-5,.67,-35,gold)+sprig(14,0,.63,46,leaf)+
      tassel(-19,8,.82,25)+flower(0,0,45,-18,accent)+flower(39,12,28,36,milk)+gem(1,0,11)));
    return group(0,-8,rr(-4,4),1,tails+
      p('M-111 81Q-179 224-122 300Q10 357 131 286Q158 141 98 49Z',esc('softfur'),5)+
      o(0,224,92,109,esc('lightfur'),4)+
      both(()=>paw(83,294,1.19,12,esc('lightfur')))+
      p('M-127 46Q-7 6 122 49 Q139 129 5 143Q-141 113-127 46Z',accent,5)+
      stroke('M-118 70Q-62 126 5 128Q75 127 118 74',sun,4)+
      head+gem(0,107,29)+
      p('M-63 150Q0 112 63 150Q107 173 62 216Q30 244 2 228Q-36 243-64 212Q-93 171-63 150Z',accent,5)+
      gem(0,191,51,esc('jade'))+tassel(0,238,.79,8)+
      both(()=>paw(73,192,.99,31,esc('lightfur')))+
      both(()=>group(125,322,0,1,stroke('M-47 12Q34 40 164 0Q113 15 133-14C144-37 198-28 216-16C206-40 251-74 281-31',light,5)+
        stroke('M-1 43Q108 79 233 2Q249-9 283-10',sun,3)))+
      wisp(-296,-185,.84,-13)+wisp(301,-117,1.06,17)+wisp(266,210,.63,31)+
      flower(-224,224,42,14,accent)+flower(-279,203,26,0,milk)+flower(177,298,23,-16,sun));
  }


  const focal=[kitten,tea,bear,fox][scene]();
  const specks=multi(250,i=>{
    const x=rr(12,W-12),y=rr(10,H-10);
    const a=phone&&y<605?.15:1;
    return alpha(rr(.2,.79)*a,i%7===0?gleam(x,y,rr(4,11),milk,rr(-18,12)):dot(x,y,rr(1.1,3.7),bgInk));
  });
  const trim=group(0,0,0,1,multi(12,i=>{
    const a=tau*i/12,r=417;
    const x=r*Math.cos(a),y=r*Math.sin(a);
    return group(x,y,30*i+90,1, dot(0,0,6,milk)+dot(0,-18,3,sun)+
      (i%3===0?gleam(0,-36,9,sun):''));
  }));
  const centre=group(viewX,viewY,0,zoom,
    halo(0,0,662)+
    alpha(.48,ring(0,0,415,415,milk,2.4)+ring(0,0,427,427,milk,1.4)+trim)+
    alpha(.72,group(0,0,rr(-23,23),1,ring(0,10,505,265,light,2.5)))+
    (scene===3?alpha(.35,dot(0,-55,313,milk)+ring(0,-55,328,328,sun,7)+ring(0,-55,341,341,milk,1)):alpha(.24,dot(0,-12,385,milk)))+
    alpha(.47,multi(58,()=>{
      const a=rand()*tau,r=rr(350,493);
      return dot(Math.cos(a)*r,Math.sin(a)*r,rr(1.3,4.5),milk);
    }))+
    flip(sign,focal)+
    multi(18,i=>{
      const a=tau*(i+rr(-.26,.26))/18,r=rr(355,459);
      const x=Math.cos(a)*r,y=Math.sin(a)*r;
      if(i%5===1){
        if(!night)return heart(x,y,rr(9,18),milk,rr(-27,27));
        return gleam(x,y,rr(12,22),sun);
      }
      return gleam(x,y,rr(4,13),white,rr(-20,20));
    }));
  const motif=(x,y,r,a,i)=>{
    const col=pick([milk,light,bgInk,night?sun:accent]);
    if(scene===0)return i%4===0?group(x,y,a,1,halo(0,0,r*1.8)+star(0,0,r,0,esc('honey'),1.8)+
      dot(-r*.2,0,r*.07,ink)+dot(r*.2,0,r*.07,ink)+stroke('M-4 4 Q0 9 4 4',ink,2.6)):
      i%3===1?ring(x,y,r*.28,r*.28,col,2.8):gleam(x,y,r*.6,col,a);
    if(scene===1)return i%5===1?flower(x,y,r,a,col):i%2===0?petal(x,y,r*.86,col,a+58):heart(x,y,r*.56,col,a);
    if(scene===2)return i%5===1?berry(x,y,r*.86,a):i%5===2?flower(x,y,r*.9,a,milk):
      (i%5===3?heart(x,y,r*.63,col,a):star(x,y,r*.48,a,milk,0));
    return i%5===1?wisp(x,y,r*.0092,a):i%5===0?flower(x,y,r,a,accent):i%3===1?gleam(x,y,r*.63,col,a):petal(x,y,r,col,a+70);
  };
  const extras=multi(phone?31:36,i=>{
    const row=i>>1,side=(i%2===0?1:-1);
    let x,y;
    if(phone){
      y=637+row*111+rr(-37,37);
      if(Math.abs(y-viewY)<366)return '';
      x=550+side*rr(42,510);
      if(Math.hypot(x-viewX,y-viewY)<501)return '';
    }else{
      y=54+(row%6)*190+rr(-11,21);
      x=960+side*(rr(370,518)+Math.floor(row/6)*201);
      if(Math.hypot(x-viewX,y-viewY)<527)return '';
    }
    return alpha(rr(.4,.94),motif(x,y,rr(15,42),rr(-42,45),i));
  });
  const chandeliers=both(s=>{
    const lines=phone?2:3;
    return multi(lines,i=>{
      const x=(phone?[461,360]:[548,694,822])[i],y=phone?rr(672,912):rr(115,372);
      return group(x,0,0,1,alpha(phone?.33:.62,dash('M0 0V'+y,bgInk,2,'4 7'))+
        dot(0,y-27,8,milk)+dot(0,y-66,5,sun)+dot(0,y-88,3,milk)+
        (scene===3?tassel(0,y,.82,0):scene===1?flower(0,y,38,14,light):
          scene===2?heart(0,y,28,accent,0,2):star(0,y,33,13)));
    });
  });
  const background=
     '<rect width="'+W+'" height="'+H+'" fill="url(#sky)"/>'+
     halo(viewX,viewY,phone?1020:980)+
     (scene===2||scene===1?alpha(.079,multi(18,i=>p('M'+point(i*157-310,0)+'l-460 '+H+'h48l460 -'+H+'Z',milk)+
       p('M'+point(i*157-810,0)+'l460 '+H+'h42l-460 -'+H+'Z',milk))):
       alpha(.45,group(W/2,H/2,rr(-35,-11),1,o(0,0,W*1.14,H*.49,esc('aurora')))))+
     specks+group(W/2,0,0,1,chandeliers)+extras;
  const scrolls=both(()=>{
    const x=phone?401:795;
    const y=phone?2075:811;
    return group(x,y,rr(-15,18),phone?.88:1,
       alpha(.54,stroke('M-242 216C-170 83-34 118 19 39C87-80-75-89-90-11C-98 46-35 71-22 22Q-19-1-44 3',milk,3)+
       stroke('M-272 214Q-213 113-105 86 M48 9Q84-51 163-60',bgInk,2.6))+
       dot(-49,2,6,milk)+dot(-140,130,7,milk)+gleam(-127,73,17)+
       (scene===1||scene===2?group(40,34,-7,1,sprig(0,0,.73,43)+flower(0,3,36,20,accent)+flower(36,20,21,4,milk)):
       group(54,-42,-10,1,halo(0,0,83)+star(0,0,37,14)+gleam(31,-34,10))));
  });
  return '<svg xmlns="http://www.w3.org/2000/svg" width="'+W*2+'" height="'+H*2+'" viewBox="0 0 '+W+' '+H+'" stroke-linecap="round" stroke-linejoin="round">'+
    defs+background+group(W/2,0,0,1,scrolls)+centre+'</svg>';
}


