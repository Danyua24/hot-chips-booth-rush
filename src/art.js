/* Hand-authored paths. The same renderer runs on a phone and in the local video exporter. */
function makeCanvasArt(c,world){
  const {sin,cos,pi,clamp,smooth,lerp,pose}=world, ink='#16384d',paper='#fff4cd', coral='#e84b35', gold='#ffbd30'
  const TAU=pi*2,pathCache=new Map()
  function begin(x=0,y=0,r=0,s=1,z=s){c.save(); c.translate(x,y); if(r)c.rotate(r);c.scale(s,z)}
  function end(){c.restore()}
  function dark(col,w=3){c.lineWidth=w;c.strokeStyle=col;c.lineJoin=c.lineCap='round'}
  function path(d,f,l=null,w=3){
    let shape
    if(typeof d==='string'){shape=pathCache.get(d); if(!shape){shape=new Path2D(d);if(pathCache.size<900)pathCache.set(d,shape)}}
    else shape=d
    if(f){c.fillStyle=f;c.fill(shape)}
    if(l){dark(l,w);c.stroke(shape)}
  }
  function poly(a,f,l=null,w=3,closed=true){
    c.beginPath();c.moveTo(...a[0]);for(let i=1;i<a.length;i++)c.lineTo(...a[i]);if(closed)c.closePath()
    if(f){c.fillStyle=f;c.fill()}if(l){dark(l,w);c.stroke()}
  }
  function line(a,l=ink,w=3){poly(a,null,l,w,false)}
  function el(x,y,rx,ry,f,l=null,w=3,r=0){c.beginPath();c.ellipse(x,y,Math.max(0,rx),Math.max(0,ry),r,0,TAU);if(f){c.fillStyle=f;c.fill()}if(l){dark(l,w);c.stroke()}}
  function box(x,y,w,h,r,f,l=null,b=3){c.beginPath();c.roundRect(x,y,w,h,r);if(f){c.fillStyle=f;c.fill()}if(l){dark(l,b);c.stroke()}}
  function grad(y,a,h,b,m=null){let g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,a);if(m)g.addColorStop(.55,m);g.addColorStop(1,b);return g}
  function txt(s,x,y,sz,col,stroke=null,w=3,font='Arial',weight='900',align='center'){
    c.font=weight+' '+sz+'px "'+font+'",Arial,sans-serif';c.textAlign=align;c.textBaseline='middle'
    if(stroke){dark(stroke,w);c.strokeText(s,x,y)}c.fillStyle=col;c.fillText(s,x,y)
  }
  function star(x,y,r,f,n=4){poly(Array.from({length:2*n},(_,i)=>[x+r*(i%2?.33:1)*sin(i*pi/n),y-r*(i%2?.33:1)*cos(i*pi/n)]),f)}
  function cloud(x,y,s){
    begin(x,y,0,s)
    path('M-80 1 Q-75 -14 -49 -15 C-45 -34 -27 -36 -15 -31 C1 -59 38 -50 45 -22 Q63 -28 67 -12 Q89 -12 97 1 Z','#fff6cf')
    path('M-69 1 Q-57 -8 -31 -7 Q-16 -21 3 -14 Q25 -27 43 -9 Q64 -15 86 1 Z','#ffe6c0')
    end()
  }
  function ship(x,y,s){
    begin(x,y,0,s)
    path('M-38 -5 L36 -5 L27 4 L-28 4Z','#37657a')
    path('M-3 -11 L-3 -69 L-32 -11Z','#fff2c9')
    path('M0 -14 L0 -60 Q22 -44 30 -14Z','#ec7452')
    line([[-3,-7],[-3,-70]],'#366174',1.8);line([[-44,6],[41,6]],'#ece9c2',2)
    end()
  }
  function lighthouse(){
    begin(468,454,-.014,.87)
    path('M-23 0 L-12 -121 L13 -121 L25 0Z','#fff4d9','#486680',2.4)
    path('M-20 -32 L-17 -57 L19 -57 L22 -32Z M-15 -80 L-13 -103 L15 -103 L17 -80Z','#e45443')
    path('M6 -119 L13 -119 L24 0 L14 0Z','#45658044')
    box(-18,-144,36,26,2,'#ffc251','#376075',3)
    line([[-7,-144],[-7,-118]],'#466276',2);line([[6,-144],[6,-118]],'#466276',2)
    line([[0,-166],[0,-151]],'#365469',3)
    path('M-23 -144 Q-16 -161 0 -162 Q16 -161 23 -144Z','#f4513c','#365469',2)
    box(-26,-120,52,6,2,'#39566a')
    for(let i=0;i<5;i++)line([[-22+i*11,-120],[-22+i*11,-129]],'#39566a',1.7)
    line([[-24,-129],[24,-129]],'#39566a',1.7)
    box(-5,-79,8,15,4,'#325c71');box(-7,-28,13,28,5,'#325c71');end()
  }
  function sky(t){
    box(-400,-400,1340,1680,0,'#31abce')
    box(-400,-150,1340,650,0,grad(0,'#2cb1d5',490,'#ffdea4','#8be0eb'))
    for(let [r,co] of [[123,'#ffe89929'],[99,'#ffedab66'],[78,'#fff0ac']])el(124,317,r,r,co)
    cloud(32+sin(t*.19)*14,248,.79);cloud(397+t*.9,218,.88);cloud(88+t*.38,380,1.05);cloud(257-1.6*t,410,.42)
    for(let [a,b,s] of [[166,289,1],[208,268,.68],[220,305,.53],[367,328,.73]]){
      begin((a+4*t)%660,b+4*sin(t*2+a),.05,s)
      path('M-10 -3 Q-4 -5 0 2 Q4 -4 10 -3',null,'#3f7795',2.6);end()
    }
    path('M-200 479 L-170 345 L-100 350 L-25 388 L34 410 L50 428 L79 425 L102 444 L165 454 L189 462 L333 462 L390 446 L489 395 L700 367 L770 374 L842 420 L905 438 L1010 492Z','#86bcc2')
    path('M-220 474 L-20 394 L33 430 L39 455 L78 465 L102 470 L230 479Z','#477f92')
    lighthouse()
    path('M313 489 L379 451 L399 444 L427 434 L462 429 L493 435 L561 406 L604 398 L820 455 L790 484Z','#478593')
    path('M361 479 L388 452 L415 451 L416 441 L447 438 L463 442 L481 462 L493 438 L524 436 L555 406 L715 410 L790 436 L846 446 L905 489Z','#36647d')
    for(let [x,y] of [[447,437],[392,452],[520,432],[539,415],[477,444],[486,442],[427,443]])el(x,y,17,8,'#458870')
    box(-400,477,1340,262,0,grad(475,'#238eb1',268,'#85e3cd','#21bbc1'))
    for(let i=0;i<35;i++){
      let y=480+i*4.29,x=120+sin(i*21.42+.44*t)*(i+13)*2,v=11+31*(.5+.5*sin(i*3.1+t*.9))
      line([[x-v*.64,y],[x+v,y]],i%2?'#ffeb99a9':'#fffad1',1.2+i*.05)
    }
    for(let i=0;i<67;i++){
      let x=143+540*sin(i*426.13)+11*cos(t+i),y=482+174*(.5+.5*sin(i*79.2+1.61))
      line([[x,y],[x+6+13*(1+sin(i)),y]],i%2?'#b8f5e1a3':'#107f9e89',1+(y-482)*.01)
    }
    ship(49+4*t,505+1.1*sin(t*2),.73);ship(362-1.7*t,488+sin(2.4*t),.48)
    for(let i=0;i<9;i++)star(92+58*sin(i*3.46),490+i*14,4*(1+sin(3*t+i))*.61,'#fffad9')
    path('M-430 704 Q-188 681 -110 687 C-40 690 32 640 94 662 Q150 683 300 661 Q512 639 661 663 L1000 650 L1000 1310 L-430 1310Z','#fff8d7')
    path('M-430 724 Q-34 701 82 672 Q133 693 305 673 Q531 650 697 680 L1000 700 L1000 1270 L-430 1270Z','#f3be75')
    for(let i=0;i<73;i++)el(270+465*sin(14*i),695+86*(1+cos(6.88*i)),2+1.8*cos(42*i),1.6,'#d8925e')
  }
  function pier(t){
    box(-430,736,1400,545,0,grad(744,'#eeb475',306,'#cc7853'))
    for(let y=740,k=0;y<1290;y+=31+4*(++k)){
      line([[-430,y],[970,y]],'#a9604b',2.4)
      line([[-430,y+2],[970,y+2]],'#ffda93',2)
      for(let i=-1;i<=2;i++){
        let x=(k%2?66:232)+i*315
        line([[x,y],[x+(x-270)*.045,y+35+4*k]],'#ae674f',2.8)
        for(let u of [-12,11])el(x+u,y+10,1.9,1.44,'#974d46')
      }
      for(let j=0;j<12;j++){
        let x=270+451*sin(k*211+j*18.11),py=y+7+11*(1+sin(3*j+k*13))
        line([[x,py],[x+10+36*(1+sin(j*3.63)),py]],j%2?'#efad72':'#b26a4b88',1.55)
      }
    }
    for(let x of [-395,-221,-68,101,271,441,608,780,950]){
      if(x<940)path('M'+x+' 638 q84 46 168 0',null,'#835446',5.5)
      box(x-9,614,17,143,6,'#784a41','#563b41',2)
      box(x-6,614,7,138,3,'#c18355');el(x,615,8,3,'#f8ca83')
      for(let y of [626,632,638])box(x-11,y,22,6,3,'#f5d399','#673e34',1)
    }
    for(let [x,scale,co] of [[14,.91,'#ef6f4a'],[551,.9,'#4090b2']]){
      begin(x,681,0,scale)
      line([[0,0],[0,-121]],'#ae6856',6)
      begin(0,-121,.018*sin(t*2+x))
      path('M-91 18 Q-70 -22 0 -29 Q67 -25 91 18Z',co,'#803f42',2)
      path('M-55 18 Q-49 -12 0 -29 Q-16 -8 -17 18Z M14 18 Q17 -6 0 -29 Q53 -11 60 18Z','#fff1cb')
      for(let j=0;j<5;j++){let a=-91+j*36.4;path('M'+a+' 18 q18 22 36.5 0Z',j%2?'#f7d8b7':co,'#844b48',1)}
      el(0,-30,5,4,'#804948')
      end();end()
    }
    for(let [x,sz] of [[43,1],[519,.79]]){
      begin(x,793,0,sz);el(3,-1,40,7,'#8e4a4755')
      path('M-21 -18 L-7 -61 Q0 -68 7 -61 L22 -15Z','#ff7640',ink,3)
      path('M-14 -39 L-10 -50 L10 -50 L15 -39Z M-18 -26 L-15 -34 L15 -34 L19 -26Z',paper)
      box(-26,-18,52,14,4,'#ff663c',ink,3);end()
    }
  }
  function fry(x,y,r=0,s=1){
    begin(x,y,r,s)
    path('M-5 0 L-6 -44 L1 -50 L7 -46 L6 0Z','#ffb627','#813e24',2.6)
    path('M-4 -42 L1 -46 L2 -6 L-3 -4Z','#ffe460')
    end()
  }
  function carton(x,y,r=0,s=1,missing=false){
    begin(x,y,r,s)
    for(let j=-4;j<=4;j++){if(j===0&&missing)continue;fry(j*5,-17-(j===0?13:0),j*.096,(j===0?1.12:.85+.12*sin(j*9)))}
    path('M-33 -36 Q0 -16 33 -36 L24 11 Q0 19 -24 11Z','#ff5139',ink,3)
    path('M-26 -30 L-20 7 M22 -30 L19 7',null,'#ff9061',4)
    star(0,-6,13,'#fff088',5);end()
  }
  /* The cook rises behind the roof. s: 0 hidden, .5 hat and eyes, 1 pan ready. */
  function chef(t,s,mood,swing){
    if(s<.03)return
    begin(88,70-s*78,.04*sin(t*5),1.24)
    path('M-30 74 L-27 14 Q-24 0 0 0 Q24 0 27 14 L30 74Z','#fffaf0',ink,4)
    path('M-10 2 L0 13 L10 2 L6 20 L-6 20Z',coral,ink,2.4)
    for(let y of [28,42])el(9,y,2.6,2.6,ink)
    if(mood!=='peek'){
      const flail=mood==='hauled'
      begin(-24,18,flail?-.5+.6*sin(t*21):-.1);line([[0,0],[-22,flail?-30:14]],ink,17);line([[0,0],[-22,flail?-30:14]],'#fffaf0',10);el(-24,flail?-32:16,8,8,'#f2b48f',ink,3);end()
      begin(24,16,flail?.5-.6*sin(t*21+1):lerp(.12+.05*sin(t*9),-1.25,swing));line([[0,0],[20,-22]],ink,17);line([[0,0],[20,-22]],'#fffaf0',10)
      el(21,-24,8,8,'#f2b48f',ink,3)
      if(!flail){line([[21,-24],[27,-50]],ink,10);line([[21,-24],[27,-50]],'#7a4a35',5);el(32,-72,24,23,'#3b4656',ink,4);el(30,-74,16,15,'#566476')}
      end()
    }
    el(0,-20,25,24,'#f6bd98',ink,4);el(-25,-18,5,7,'#f6bd98',ink,3);el(25,-18,5,7,'#f6bd98',ink,3)
    const mad=mood==='watch'||mood==='hauled'
    for(let i of [-1,1]){
      el(i*9,-25,7,mad?8.4:7,'white',ink,2.4);el(i*9-2.6,-27.5,3.3,3.8,ink)
      line([[i*17,mad?-39:-37],[i*3,mad?-32:-37]],ink,4.4)
    }
    el(0,-14,7,5.4,'#e88f72',ink,2.4)
    path('M0 -10 Q-10 -15 -21 -5 Q-12 1 0 -5 Q12 1 21 -5 Q10 -15 0 -10Z','#6b3a2a',ink,2.6)
    if(mad)path('M-7 -1 Q0 6 7 -1Z','#8c2430',ink,2)
    path('M-21 -39 Q-41 -46 -33 -63 Q-27 -77 -11 -71 Q0 -86 13 -71 Q31 -75 34 -60 Q38 -46 21 -39Z','#ffffff',ink,4)
    box(-22,-46,44,11,3,'#e9f2f4',ink,3.4)
    end()
  }
  function van(t,v,g){
    let {gt,kind,lift,q,hit,twist}=v
    let flying=kind===3, shift=flying?Math.min(0,v.y-478):0
    const base=gt-5
    el(base,801,186-lift*55,20-lift*14,'rgba(87,38,47,'+(.35-.20*lift)+')')
    if(flying&&hit>.28&&hit<1.38){
      const u=(hit-.28)/1.1
      for(let j=0;j<12;j++){
        let x=gt+(j%2?1:-1)*(104+u*(52+j*11)),y=799-u*(18+43*Math.abs(sin(j*.74)))
        c.globalAlpha=clamp(1.05-u)*.84
        el(x,y,12+u*24,9+u*15,'#ffedc8')
      }
      c.globalAlpha=1
    }
    begin(flying?v.x:gt,552+shift,twist)
    begin(-5,0)
    const mood=flying?'hauled':g.chef==='watch'?'watch':'peek',a0=world.last(g)
    chef(t,flying?clamp(hit*3):g.chefRise,a0&&a0.swat&&q<1?'watch':mood,a0&&a0.swat&&q>=0?clamp(1-Math.abs(q-.42)*5):0)
    box(-158,140,317,68,12,'#273b50',ink,4)
    for(let x of [-123,103]){
      begin(x,208,flying?-hit*3.3:0)
      el(0,0,38,38,'#263247',ink,3.8);el(0,0,30,30,'#384761')
      el(0,0,24,24,'#fff4cd','#19364b',3);el(0,0,14,14,'#5aa5b7',ink,2.4)
      for(let k=0;k<6;k++)el(18*sin(k*pi/3),18*cos(k*pi/3),2,2,ink)
      el(-3,-3,6,6,paper);end()
    }
    path('M-184 180 Q-195 180 -194 160 L-192 114 Q-192 103 -175 97 L-159 44 Q-154 30 -137 30 L-114 30 Q-108 4 -78 4 L142 4 Q171 4 171 38 L171 176 Q171 193 153 193 L143 193 Q135 165 103 165 Q72 165 61 197 L-79 197 Q-89 164 -123 164 Q-157 164 -165 192 L-184 192 Z',grad(25,'#fe6c43',168,'#df382f'),ink,5)
    path('M-161 43 Q-154 30 -137 30 L-114 30 Q-108 4 -78 4 L142 4 Q171 4 171 38 L171 117 L-192 117 L-191 109 Q-186 99 -175 97Z','#ffefc2',ink,3.4)
    path('M-169 96 L-152 48 Q-150 41 -140 41 L-119 41 L-119 96Z','#4494ae',ink,3.4)
    path('M-158 92 L-134 44 L-124 44 L-148 92Z','#9cd8d7')
    path('M-121 93 L-130 77 Q-133 73 -137 78 L-126 93Z',ink)
    line([[-158,101],[-158,166]],'#b83a30',2);line([[-111,39],[-111,158]],ink,2.7)
    box(-146,108,18,6,3,ink)
    box(-185,128,12,22,4,'#ffcf33',ink,2.5)
    box(-201,169,32,14,4,'#a5cfcd',ink,3);box(156,169,24,14,4,'#a5cfcd',ink,3)
    box(-92,34,214,77,5,'#29394a',ink,4)
    path('M-83 40 H112 V67 H-83Z','#132b3d')
    for(let j=0;j<3;j++){
      let x=45+j*22
      box(x,76,15,22,3,j===1?'#e34236':'#f1ae31',ink,1.5)
      box(x+3,68,9,10,1,paper,ink,1.4)
      box(x,85,14,7,1,paper)
    }
    for(let j=0;j<4;j++)box(-80,88+3*j,47,5,2,'#82c4be',ink,1.3)
    box(-102,100,235,12,4,'#ffd680',ink,3)
    box(-90,111,203,7,2,'#b57644')
    for(let j=0;j<10;j++){
      let x=-103+j*24,co=j%2?'#fff5ce':'#ff5740'
      path('M'+x+' 35 v13 q12 17 24 0 V35 Z',co,ink,2.6)
      poly([[x,36],[x+24,36],[x+24-(j-4)*2,15],[x-(j-5)*2,15]],co)
    }
    path('M-103 36 L-93 15 L127 15 L137 36 Z',null,ink,3)
    box(-85,-4,197,19,7,'#62aeb7',ink,3)
    box(-68,-11,159,16,5,'#a0dcce',ink,3)
    for(let i=0;i<3;i++)line([[140,70+i*9],[159,70+i*9]],'#ad765a',3.3)
    box(158,141,8,16,3,'#ffba3a',ink,1.8)
    path('M-183 157 H-163 M145 157 H159 M-81 173 H61',null,'#f7a94c',3)
    txt('HOT CHIPS',-1,143,30,'#fff1c8',ink,5,'Arial Black','900')
    star(-103,143,8,'#ffca46',5);star(103,143,8,'#ffca46',5)
    for(let j=0;j<3;j++)el(-49+j*14,182,2,2,'#fcc473')
    end()
    if(kind!==2)carton(0,-19,0,1,kind===1)
    end()
  }
  function wing(p,far,tip=ink){
    begin(-7,1,-1.03*p-.18,far?.87:1)
    path('M7 2 C-6 -23 -40 -31 -89 -24 Q-98 -22 -74 -10 Q-84 -4 -56 1 Q-63 7 -39 10 Q-20 19 6 8 Z',far?'#acccdb':'#e6f4f4',ink,4)
    path('M-87 -22 Q-69 -20 -56 -17 L-60 -14 L-48 -8 L-56 -2 Q-73 -5 -72 -10 Z',tip,tip===ink?null:ink,2)
    if(!far)path('M-48 -19 Q-11 -15 -3 0 Q-10 3 -30 0 Q-26 -3 -20 -3 Q-45 -6 -37 -11Z','#91b8ca')
    end()
  }
  function gull(v){
    let {x,y,dir,flap,tilt,size,kind,hit,t,p,scarf='#fa4936',brim='#1b5175'}=v
    let strain=kind===3&&hit<.69, grabbing=p==='dive'||p==='lift'
    begin(x,y-38,tilt,dir*size,size)
    if(!grabbing){
      let len=cos(t*6)*4
      for(let j=0;j<2;j++)line([[-27-13*j,4+j*5],[-40-13*j+len,4+j*5]],'#fff9cd',2)
    }
    path('M-32 -4 L-65 -8 L-49 9 L-62 15 L-21 16 Z','#c3dbe6',ink,4)
    wing(-flap*.44+.73,true,v.scarf)
    for(let i=0;i<2;i++){
      let k=-12+i*16,m=(grabbing?0:-11)+k
      line([[k,14],[m,33]],ink,8);line([[k,14],[m,33]],gold,3.8)
      begin(m,34,grabbing?0:.2)
      path('M-3 -3 Q-6 7 11 5 Q16 3 12 0 L6 -2 L4 -3 Z',gold,ink,2.4);end()
    }
    path('M-43 4 C-36 -14 -18 -14 -1 -15 C5 -43 45 -47 51 -17 Q57 -4 45 0 C41 36 -20 36 -43 4Z','#fffdf1',ink,4)
    path('M-36 6 Q-21 11 -3 9 Q14 27 38 9 C29 26 -20 33 -36 6Z','#bfd6e2')
    path('M30 -6 Q41 -15 54 -12 C66 -10 69 -4 65 3 Q62 -1 55 2 L37 3 Z',gold,ink,3.6)
    path('M39 2 Q40 12 54 3Z','#ef7536',ink,2)
    if(strain||sin(t*3.1+1.91)>.992){
      line([[25,-23],[33,-19],[24,-15]],ink,3.7)
    }else{
      el(28,-20,7.7,9.3,'white',ink,2.6)
      el(30.8,-18.7,4.1,5,ink);el(32,-21,1.35,1.45,'white')
    }
    path('M19 -33 L35 -29',null,ink,3.8)
    el(16,-9,6.1,3.7,'#ffbba4')
    begin(14,-36,-.16+sin(t*5)*.045)
    path('M-21 -10 Q-24 -27 4 -20 Q15 -20 20 -10 L17 -3 L-17 -2Z',paper,ink,3.6)
    path('M-20 -7 H22 Q28 -2 31 -2 Q16 4 -15 0Z',brim,ink,2.9)
    el(-2,-17.6,1.5,1.5,null,'#1b5175',1.5);line([[-2,-16],[-2,-8.4]],'#1b5175',1.9);line([[-4.6,-14.2],[.6,-14.2]],'#1b5175',1.5);path('M-7 -11.4 Q-6 -8.2 -2 -8.2 Q2 -8.2 3 -11.4',null,'#1b5175',1.8)
    end()
    begin(-1,0,.07*sin(8*t))
    path('M-4 -9 Q7 -1 20 2 L14 11 Q-6 8 -11 1 L-43 0 L-33 -8 L-42 -12 Q-24 -16 -4 -9Z',scarf,ink,2.7);end()
    wing(flap,false,v.scarf)
    if(strain)for(let k=0;k<2;k++){
      let u=((t*5+12.4*k)%1)
      el(47+11*u,-25-u*15,2.8,5.2,'#a4f6ff',ink,1.5,.57)
    }
    end()
  }
  function status(g,v,clip){
    const {gt:tgt,t,kind,q,hit,p,aim,power}=v
    if(p==='ready'||p==='aim'){
      let dx=Math.abs(v.x-tgt),good=dx<world.tol(g,world.level(aim)||1)
      let x=v.x
      if(p==='aim'||!clip){
        c.save();c.setLineDash([6,8]);line([[x,v.y+7],[x,459]],good?'#fffbd8':'#fff4bfaa',2.4);c.restore()
      }
      const danger=g.chef==='watch',m=danger?coral:good?'#3ecd84':'#ffb72f'
      {
        begin(tgt,435+4*sin(5*t))
        path('M-13 -6 L0 5 L13 -6 L9 -12 L0 -5 L-9 -12Z',m,ink,3);end()
      }
      if(danger||g.chef==='peek'){
        const hot=danger,cx=tgt+2,cy=hot?376:424,s=1+.1*sin(t*(hot?26:14))
        begin(cx+44,cy,.1,s);path('M-26 -19 Q-26 -31 -14 -31 L17 -31 Q29 -31 29 -19 L29 6 Q29 18 17 18 L-6 18 L-22 31 L-16 17 Q-26 15 -26 6Z',hot?coral:'#fff4cd',ink,3.6)
        txt(hot?'!!':'?',1,-5,31,hot?'#fff':ink,null,0,'Arial Black');end()
      }
      if(p==='aim'){
        let x=270
        let top=232
        box(x-94,top-9,188,23,11,'#1a3e55','#ffefd2',3)
        if(power>0)box(x-90,top-5,Math.max(4,180*power),15,7,world.level(aim)===3?'#ff6436':world.level(aim)===2?'#ffbf2f':'#42d9a1')
        for(let pct of [.42/1.53,1.28/1.53])line([[x-90+180*pct,top-6],[x-90+180*pct,top+11]],ink,2.5)
        if(power>=.84){
          for(let [x0,d] of [[152,1],[388,-1]]){
            begin(x0,top,0,d,1);path('M-5 -14 L8 -14 L1 -4 L13 -4 L-6 17 L-3 3 L-12 3Z',gold,ink,2);end()
          }
        }
      }
    }
    if(hit>0&&hit<.38){
      let s=clamp(hit/.38)
      for(let k=0;k<13;k++){
        let angle=k*TAU/13+1.09
        star(tgt+(46+106*s)*sin(angle),491+(23+64*s)*cos(angle),(.5+.5*sin(k*2.52)+.7)*(1-s)*14,k%3?'#fff7c0':gold)
      }
    }
    if(q>.45&&q<1.6){
      const a=world.last(g),label=kind?'+'+a.gain:a.swat?'BONK!':'MISS'
      const s=clamp((q-.45)*7)*(1-smooth((q-1.25)/.26))
      if(s>0&&label){
        begin(kind===3?270:tgt-(a.x<270?1:-1)*112,(kind===3?300:427)-49*(q-.43),-.09,s*(kind===3?1.7:1.15))
        if(a.nerve)txt('NERVE x2',0,-36,21,'#8ff0c8',ink,5,'Arial Black')
        if(a.heal)txt('+1 FEATHER',0,30,16,'#ffffff',ink,4,'Arial Black')
        txt(label,0,0,34,kind?'#ffde4f':paper,ink,6,'Arial Black');end()
      }
    }
    if(kind===3&&hit>.45){
      for(let j=0;j<25;j++){
        let h=hit-.45,u=h*(.68+.46*sin(j))
        let x=tgt+(125+u*195)*sin(j*3.39),y=743-695*u+432*u*u+sin(j*31)*82
        if(y<808){begin(x,y,t+j+h*5);box(-5,-2,10,5,1,['#fff4c2','#ff4639','#ffb737','#2bbba7'][j%4]);end()}
      }
    }
  }
  /* Each stolen truck moves the pier on: day, sunset, night, dawn. */
  const washes=[null,['#ffbd96','#f3a6ab'],['#4d63b8','#5668b4'],['#e9c0f0','#ffdcc4']]
  let washNow=0
  function tint(g,t){
    const n=g.scene%4,w=washes[n];washNow=n
    if(!w)return
    c.save();c.globalCompositeOperation='multiply';box(-400,-400,1340,1680,0,grad(0,w[0],900,w[1]));c.restore()
    if(n!==2)return
    el(124,317,66,66,'#fff4cf');el(150,300,56,56,'#2c62a0')
    for(let i=0;i<34;i++){const x=(i*197.3)%560-10,y=(i*91.7)%330-20;star(x,y,(2.2+1.6*sin(t*2+i))*1.5,'#fff6d0')}
    c.save();c.globalCompositeOperation='screen';begin(466,328,sin(t*.7)*.5-2.7)
    path('M0 0 L760 -86 L760 86Z','#ffe9a03d');end();c.restore();el(466,328,11,11,'#fff3b8')
    for(let i=0;i<9;i++){const x=-60+i*82;line([[x,560+9*sin(i)],[x+82,560+9*sin(i+1)]],'#24345f',2);el(x+41,569+5*sin(i*2),6,7,['#ffd25a','#ff7d5c','#7fe3d0'][i%3])}
  }
  function draw(g,opt={}){
    const {t}=g, v=pose(g),clip=!!opt.clip
    const release=g.attempts.at(-1),r=v.hit
    let push=clip&&release&&v.p==='lift' ? (v.kind===3?.075:.125)*sin(pi*clamp(r/.85))**2 : 0
    let zoom=1+push
    let shake=opt.still?0:(v.kind===3?1.8:1.55)*Math.exp(-r*4.1)*sin(92*r)
    begin(270+shake,480+shake*.75,0,zoom)
    c.translate(-270,-480)
    sky(t);pier(t);tint(g,t);van(t,v,g)
    if(v.kind===1)fry(v.x-5,v.y+37,-.1+.18*sin(r*9),1.12)
    if(v.kind===2)carton(v.x,v.y+60,.13*sin(r*8),1.05)
    gull(v);if(!opt.clean)status(g,v,clip);end()
  }
  return {draw,sky,pier,tint,van,gull,fry,carton,poly,txt,box,el,path,star,line,begin,end,ink,gold,paper,coral}
}
if(typeof module!=='undefined')module.exports=makeCanvasArt
