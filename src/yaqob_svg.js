function yqSVG(u,dark){
 const BG=dark?['#2f6a52','#173d2e','#0b2119']:['#fbf0db','#ecd3a4','#cfa96d'],GR=dark?'#0f2c21':'#b99a60',PL=dark?'#1f4a37':'#5d7a3a';
 let sd=1337;const R=()=>{sd=sd*16807%2147483647;return(sd-1)/2147483646};
 const f=n=>n.toFixed(1);
 const HAIR=['#1b1613','#241e1a','#2f2823','#3c352f','#4d463f','#655e56','#857e76','#a8a29a'],HW=[3,4,4,3.4,2.6,1.8,1,.5],HT=HW.reduce((a,b)=>a+b,0);
 const hc=()=>{let r=R()*HT;for(let i=0;i<HAIR.length;i++){r-=HW[i];if(r<=0)return HAIR[i]}return HAIR[0]};
 const strokes=(pts,len,w)=>pts.map(([x,y,a])=>{const L=len[0]+R()*(len[1]-len[0]),b=a+(R()-.5)*.45;return`<path d="M${f(x)} ${f(y)}l${f(Math.cos(b)*L)} ${f(Math.sin(b)*L)}" stroke="${hc()}" stroke-width="${w}"/>`}).join('');
 /* beard: a band along the jaw, thin on the cheeks and full at the chin */
 const C=[120,126],RX=35.5,RY=51;
 const outer=t=>{const p=Math.PI*(1-t);return[C[0]+RX*Math.cos(p),C[1]+RY*Math.sin(p)]};
 const thick=t=>4.5+16.5*Math.pow(Math.sin(Math.PI*t),2.4);
 const inner=t=>{const[x,y]=outer(t),dx=C[0]-x,dy=C[1]-y,d=Math.hypot(dx,dy)||1,k=thick(t);return[x+dx/d*k,y+dy/d*k]};
 let bp='M';for(let i=0;i<=44;i++){const[x,y]=outer(i/44);bp+=(i?'L':'')+f(x)+' '+f(y)}for(let i=44;i>=0;i--){const[x,y]=inner(i/44);bp+='L'+f(x)+' '+f(y)}bp+='Z';
 const bpts=[];for(let k=0;k<420;k++){const t=.02+R()*.96,d=R()*.82,[ox,oy]=outer(t),[ix,iy]=inner(t),x=ix+(ox-ix)*d,y=iy+(oy-iy)*d,ra=Math.atan2(y-C[1]+30,x-C[0]);bpts.push([x,y,Math.PI/2+(ra-Math.PI/2)*.45])}
 /* moustache */
 const m0=104,m1=136,mT=t=>141.4-3.6*Math.sin(Math.PI*t)+(Math.abs(t-.5)<.05?1.5:0),mB=t=>146.6-1.8*Math.sin(Math.PI*t);
 let mp='M';for(let i=0;i<=32;i++){const t=i/32;mp+=(i?'L':'')+f(m0+(m1-m0)*t)+' '+f(mT(t))}for(let i=32;i>=0;i--){const t=i/32;mp+='L'+f(m0+(m1-m0)*t)+' '+f(mB(t))}mp+='Z';
 const mpts=[];for(let k=0;k<140;k++){const t=R(),x=m0+(m1-m0)*t,y=mT(t)+(mB(t)-mT(t))*R()*.75;mpts.push([x,y,Math.PI/2+(t-.5)*1.35])}
 /* eyebrows: hairs along a curve, fuller near the nose */
 const brow=(x0,y0,cx,cy,x1,y1,dir)=>{const P=[];for(let k=0;k<52;k++){const t=R(),q=1-t,x=q*q*x0+2*q*t*cx+t*t*x1,y=q*q*y0+2*q*t*cy+t*t*y1,tx=2*q*(cx-x0)+2*t*(x1-cx),ty=2*q*(cy-y0)+2*t*(y1-cy),a=Math.atan2(ty,tx),o=(R()-.5)*(3.2-1.8*t);P.push([x-Math.sin(a)*o,y+Math.cos(a)*o,a+dir*(.42-.25*t)])}return P};
 const bl=brow(114.6,104.4,104.5,99.4,95,106.8,1),br=brow(125.4,104.4,135.5,99.4,145,106.8,-1);const HAIRB=HAIR;
 const eye=(cx,side)=>`<g class="eye eye-${side}"><ellipse cx="${cx}" cy="111.2" rx="10" ry="4.6" fill="#6e3f22" opacity=".2" filter="url(#b2${u})"/>
 <path d="M${cx-7.6} 113.4C${cx-5.2} 109.4 ${cx+5.2} 108.9 ${cx+7.8} 113C${cx+5} 116.5 ${cx-4.8} 116.7 ${cx-7.6} 113.4Z" fill="#f1e9de"/>
 <g clip-path="url(#ec${side}${u})"><g class="iris"><circle cx="${cx+.3}" cy="113.2" r="3.9" fill="url(#ir${u})"/><circle cx="${cx+.3}" cy="113.2" r="1.7" fill="#0f0905"/><circle cx="${cx+1.6}" cy="111.9" r="1" fill="#fff" opacity=".9"/></g><path d="M${cx-8} 112.2C${cx-5} 109.6 ${cx+5} 109.4 ${cx+8} 112.2L${cx+8} 110H${cx-8}Z" fill="#5b3420" opacity=".28"/></g>
 <path d="M${cx-7.9} 113.5C${cx-5.2} 109 ${cx+5.4} 108.5 ${cx+8.1} 113" fill="none" stroke="#2e1b10" stroke-width="1.7" stroke-linecap="round"/>
 <path d="M${cx-6.6} 109.2C${cx-3.4} 106.5 ${cx+4} 106.3 ${cx+6.9} 109" fill="none" stroke="#8a5333" stroke-width="1" opacity=".55"/>
 <path d="M${cx-6.4} 115.4C${cx-3} 117.2 ${cx+3.6} 117.2 ${cx+6.6} 115.2" fill="none" stroke="#97603e" stroke-width=".9" opacity=".55"/></g>`;
 const eclip=(cx,side)=>`<clipPath id="ec${side}${u}"><path d="M${cx-7.6} 113.4C${cx-5.2} 109.4 ${cx+5.2} 108.9 ${cx+7.8} 113C${cx+5} 116.5 ${cx-4.8} 116.7 ${cx-7.6} 113.4Z"/></clipPath>`;
 /* a straw farmer's hat with a creased crown, a leather band and a wide brim that curls up at the sides */
 const CROWN='M89 86C88 74 89.5 63 93.5 56C97 50.5 106 47.5 120 51.5C134 47.5 143 50.5 146.5 56C150.5 63 152 74 151 86C139 89 101 89 89 86Z';
 const BRIM='M44 75C54 82 70 86 89 86L151 86C170 86 186 82 196 75C195 84 181 93 154 96C138 97.8 102 97.8 86 96C59 93 45 84 44 75Z';
 const side=(x0,x1,dir)=>{const P=[];for(let k=0;k<80;k++){const y=91+R()*37;P.push([x0+(x1-x0)*R(),y,Math.PI/2+dir*(.18+R()*.28)])}return P};
 return`<svg viewBox="0 0 240 240" xmlns="http://www.w3.org/2000/svg" class="yq" role="img" aria-label="Yaqob" data-vis="0">
<defs>
<radialGradient id="bg${u}" cx="50%" cy="30%" r="78%"><stop offset="0" stop-color="${BG[0]}"/><stop offset=".6" stop-color="${BG[1]}"/><stop offset="1" stop-color="${BG[2]}"/></radialGradient>
<radialGradient id="sk${u}" cx="44%" cy="34%" r="74%"><stop offset="0" stop-color="#dfa676"/><stop offset=".55" stop-color="#c98d5b"/><stop offset="1" stop-color="#a86b40"/></radialGradient>
<radialGradient id="ir${u}" cx="45%" cy="40%" r="60%"><stop offset="0" stop-color="#8a5a33"/><stop offset=".6" stop-color="#5a3a20"/><stop offset="1" stop-color="#2a190d"/></radialGradient>
<linearGradient id="jk${u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7b8c45"/><stop offset=".6" stop-color="#66773a"/><stop offset="1" stop-color="#4c5a28"/></linearGradient>
<linearGradient id="bd${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#48413b"/><stop offset="1" stop-color="#2f2925"/></linearGradient>
<linearGradient id="ht${u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ead09a"/><stop offset=".5" stop-color="#d3ad6b"/><stop offset="1" stop-color="#a47c42"/></linearGradient>
<linearGradient id="hb${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2c385"/><stop offset=".55" stop-color="#c79e5c"/><stop offset="1" stop-color="#8e6935"/></linearGradient>
<linearGradient id="hs${u}" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".2"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/><stop offset=".7" stop-color="#3a2408" stop-opacity="0"/><stop offset="1" stop-color="#3a2408" stop-opacity=".3"/></linearGradient>
<pattern id="sw${u}" width="2.6" height="2.6" patternUnits="userSpaceOnUse" patternTransform="rotate(28)"><path d="M0 1.3h2.6" stroke="#8a6532" stroke-width=".5" opacity=".32"/></pattern>
<linearGradient id="er${u}" x1="0" x2="1"><stop offset="0" stop-color="#b5734a"/><stop offset="1" stop-color="#d79b6b"/></linearGradient>
<filter id="b1${u}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1"/></filter>
<filter id="b2${u}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.2"/></filter>
<filter id="b4${u}" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="4"/></filter>
<clipPath id="cl${u}"><circle cx="120" cy="120" r="120"/></clipPath>
<clipPath id="fc${u}"><path d="M84 104C84 84 156 84 156 104L157 122C157 150 141 172 120 174C99 172 83 150 83 122Z"/></clipPath>
${eclip(105,'l')}${eclip(135,'r')}
</defs>
<g clip-path="url(#cl${u})">
<rect width="240" height="240" fill="url(#bg${u})"/>
<g filter="url(#b2${u})" opacity=".6"><path d="M0 182C60 166 180 166 240 182V240H0Z" fill="${GR}"/>
<g fill="none" stroke="${PL}" stroke-linecap="round"><path d="M206 240C204 212 202 188 198 160" stroke-width="8"/><path d="M198 158C184 146 167 145 152 155M198 158C189 136 174 127 157 126M198 158C200 135 210 122 227 118M198 158C214 146 230 148 241 160M198 158C196 137 192 122 183 110" stroke-width="5"/>
<path d="M30 240C31 218 33 198 37 178" stroke-width="6"/><path d="M37 177C27 168 15 168 4 175M37 177C31 162 21 155 8 155M37 177C42 161 51 154 64 152M37 177C48 170 60 172 68 181" stroke-width="4"/></g></g>
<g class="body">
<path d="M14 240C20 206 54 188 94 182L120 206L146 182C186 188 220 206 226 240Z" fill="url(#jk${u})"/>
<path d="M30 240C36 222 46 209 62 199M210 240C204 222 194 209 178 199" fill="none" stroke="#3f4b20" stroke-width="3" opacity=".45" filter="url(#b1${u})"/>
<path d="M94 182L104 240M146 182L136 240" stroke="#4a5724" stroke-width="1.6" opacity=".7"/>
<path d="M120 206V240" stroke="#3e4a1c" stroke-width="2"/><circle cx="120" cy="219" r="2.6" fill="#2f3814"/><circle cx="120" cy="233" r="2.6" fill="#2f3814"/>
<path d="M98 175L120 204L142 175L134 168L120 188L106 168Z" fill="#ece3d0"/><path d="M106 168L120 188L134 168" fill="none" stroke="#c9bda4" stroke-width="1.4"/>
<path d="M101 142L100 183Q120 198 140 183L139 142Z" fill="#a4683e"/><ellipse cx="120" cy="170" rx="17" ry="9" fill="#5a3119" opacity=".45" filter="url(#b2${u})"/>
<g class="tag"><rect x="128" y="214" width="44" height="16" rx="3" fill="#f3ead5" stroke="#c9bb98"/><text x="150" y="225.6" font-size="9.5" font-weight="700" text-anchor="middle" fill="#3f4b20" font-family="'IBM Plex Sans Arabic',Tahoma,sans-serif">يعقوب</text></g>
</g>
<g class="tilt"><g class="head">
<path d="M79.5 89C77 100 77 112 78.6 123C79.6 129.5 82 134 85.5 137L154.5 137C158 134 160.4 129.5 161.4 123C163 112 163 100 160.5 89Z" fill="#3a332d"/>
<g class="ears"><path d="M85 108C78 103 72 108 72.5 117C73 126 77 133 84.5 133Z" fill="url(#er${u})"/><path d="M155 108C162 103 168 108 167.5 117C167 126 163 133 155.5 133Z" fill="url(#er${u})"/>
<g fill="none" stroke-linecap="round"><path d="M81.5 111.5C77.5 110 76 116 77.5 121C78.5 125 80.5 127.5 83 127.5M158.5 111.5C162.5 110 164 116 162.5 121C161.5 125 159.5 127.5 157 127.5" stroke="#8f5534" stroke-width="1.3" opacity=".55"/><path d="M80.2 116.5C79.4 119 79.8 121.6 81.2 123.6M159.8 116.5C160.6 119 160.2 121.6 158.8 123.6" stroke="#73401f" stroke-width=".9" opacity=".45"/></g></g>
<path d="M84 104C84 84 156 84 156 104L157 122C157 150 141 172 120 174C99 172 83 150 83 122Z" fill="url(#sk${u})"/>
<g clip-path="url(#fc${u})">
<path d="M80 112C86 96 104 90 120 90C136 90 154 96 160 112" fill="none" stroke="#3d1c0c" stroke-width="9" opacity=".38" filter="url(#b2${u})"/>
<ellipse cx="153" cy="130" rx="8" ry="26" fill="#6b3a1d" opacity=".36" filter="url(#b4${u})"/><ellipse cx="86" cy="130" rx="5" ry="22" fill="#6b3a1d" opacity=".2" filter="url(#b4${u})"/>
<ellipse cx="113" cy="101" rx="12" ry="3.2" fill="#f4cda5" opacity=".35" filter="url(#b2${u})"/>
<ellipse cx="99" cy="124" rx="8" ry="4" fill="#f2c69c" opacity=".3" filter="url(#b2${u})"/><ellipse cx="141" cy="124" rx="7" ry="4" fill="#f2c69c" opacity=".2" filter="url(#b2${u})"/>
<ellipse cx="97" cy="131" rx="8.5" ry="4.5" fill="#d5744b" opacity=".16" filter="url(#b2${u})"/><ellipse cx="143" cy="131" rx="8.5" ry="4.5" fill="#d5744b" opacity=".16" filter="url(#b2${u})"/>
<path d="M107 99Q120 96 133 99" fill="none" stroke="#8f5532" stroke-width="1" opacity=".45"/>
</g>
${eye(105,'l')}${eye(135,'r')}
<g fill="none" stroke="#8f5634" stroke-linecap="round" stroke-width=".8" opacity=".5"><path d="M96.4 115.8l-3.4 1.4M96.8 118l-2.8 2.2M143.6 115.8l3.4 1.4M143.2 118l2.8 2.2"/></g>
<g class="brow-l"><path d="M115 104.6C109 100.2 100 99.4 94.6 106.4C100.4 102.8 108.6 103 115 106.2Z" fill="#2e2722" opacity=".75" filter="url(#b1${u})"/><g stroke-linecap="round">${strokes(bl,[1.8,3],.7)}</g></g><g class="brow-r"><path d="M125 104.6C131 100.2 140 99.4 145.4 106.4C139.6 102.8 131.4 103 125 106.2Z" fill="#2e2722" opacity=".75" filter="url(#b1${u})"/><g stroke-linecap="round">${strokes(br,[1.8,3],.7)}</g></g>
<path d="M117.2 112.5C115.6 120 114.4 126 114.2 130" fill="none" stroke="#7d4529" stroke-width="2.6" opacity=".32" filter="url(#b1${u})"/>
<path d="M121 112C121.6 119 122.2 125 122.6 129.5" fill="none" stroke="#efc296" stroke-width="2.2" opacity=".45" filter="url(#b1${u})"/>
<ellipse cx="120.5" cy="135.6" rx="7" ry="2.4" fill="#5c2f17" opacity=".4" filter="url(#b1${u})"/>
<path d="M113.4 131.2C114.2 134.6 117.6 135.4 120 135C122.4 135.4 125.8 134.6 126.6 131.2" fill="none" stroke="#7e4428" stroke-width="1.5" stroke-linecap="round"/>
<ellipse cx="116.8" cy="133.4" rx="1.7" ry="1" fill="#4d2514"/><ellipse cx="123.2" cy="133.4" rx="1.7" ry="1" fill="#4d2514"/><ellipse cx="120.4" cy="131" rx="2.6" ry="1.5" fill="#ecbb8e" opacity=".5"/>
<g fill="none" stroke="#91583a" stroke-width="1.2" opacity=".4" stroke-linecap="round"><path d="M109 136.5Q105.6 142 107.6 148.5"/><path d="M131 136.5Q134.4 142 132.4 148.5"/></g>
<g class="mouth"><path d="M111.4 148.2C114 152 126 152 128.6 148.2C125 147.6 115 147.6 111.4 148.2Z" fill="#5d2a1c" opacity=".35" filter="url(#b1${u})"/>
<ellipse class="m-open" cx="120" cy="148.6" rx="6.8" ry="3.8" fill="#330f09"/><path class="m-teeth" d="M114 147.9Q120 146.5 126 147.9L125.5 149.5Q120 148.6 114.5 149.5Z" fill="#f2e9dd"/><path class="m-tongue" d="M115.6 151.2Q120 149.2 124.4 151.2Q120 152.6 115.6 151.2Z" fill="#9b4a3a"/>
<g class="lips"><path d="M111.8 148C114.6 146.2 117.8 146 120 146.9C122.2 146 125.4 146.2 128.2 148C124.8 149 115.2 149 111.8 148Z" fill="#7f3f2e"/>
<g class="lip-lo"><path d="M112.8 148.5C115.4 152.2 124.6 152.2 127.2 148.5C123.4 149.5 116.6 149.5 112.8 148.5Z" fill="#a8604a"/><ellipse cx="120" cy="150.3" rx="3.4" ry=".8" fill="#d99474" opacity=".6"/></g></g>
<path class="smile-c" d="M110.6 147.4Q109.2 145.6 108.6 144.2M129.4 147.4Q130.8 145.6 131.4 144.2" fill="none" stroke="#7b3f2b" stroke-width="1.2" stroke-linecap="round"/></g>
<path d="${bp}" fill="url(#bd${u})" opacity=".9" filter="url(#b1${u})"/>
<g stroke-linecap="round" opacity=".85">${strokes(bpts,[1.3,2.5],.75)}</g>
<path d="${mp}" fill="#3a332d" filter="url(#b1${u})"/>
<g stroke-linecap="round" opacity=".85">${strokes(mpts,[1.4,2.4],.75)}</g>
<g stroke-linecap="round" opacity=".9">${strokes(side(81,87.5,1),[2.2,3.6],.85)}${strokes(side(152.5,159,-1),[2.2,3.6],.85)}</g>
<g class="hat">
<ellipse cx="120" cy="99.5" rx="38" ry="4.4" fill="#2b1306" opacity=".45" filter="url(#b2${u})"/>
<ellipse cx="84" cy="96" rx="6" ry="9" fill="#2b1306" opacity=".22" filter="url(#b2${u})"/><ellipse cx="156" cy="96" rx="6" ry="9" fill="#2b1306" opacity=".22" filter="url(#b2${u})"/>
<path d="${BRIM}" fill="url(#hb${u})"/><path d="${BRIM}" fill="url(#sw${u})"/>
<path d="M58 83.6C72 88 88 89.6 120 90.1C152 89.6 168 88 182 83.6" fill="none" stroke="#f3dfb0" stroke-width="1" opacity=".45"/>
<path d="${CROWN}" fill="url(#ht${u})"/><path d="${CROWN}" fill="url(#sw${u})"/><path d="${CROWN}" fill="url(#hs${u})"/>
<g fill="none" stroke-linecap="round"><path d="M104 52Q120 58.5 136 52" stroke="#8a6533" stroke-width="1.3" opacity=".55"/><path d="M107.5 57C109 63 109.4 69 108.8 75M132.5 57C131 63 130.6 69 131.2 75" stroke="#96703c" stroke-width="1.5" opacity=".42" filter="url(#b1${u})"/><path d="M97 58C95 64 94.5 71 95 77" stroke="#fff3d6" stroke-width="1.4" opacity=".35"/></g>
<path d="M89.6 78.5C101 81.5 139 81.5 150.4 78.5L151 86C139 89 101 89 89 86Z" fill="#4a2c19"/><path d="M89.8 79.1C101 82.1 139 82.1 150.2 79.1" fill="none" stroke="#7c5636" stroke-width=".9"/>
<path d="M47 78.5C58 88 76 94.6 120 96.7C164 94.6 182 88 193 78.5" fill="none" stroke="#94703d" stroke-width="1.7" opacity=".6"/>
<path d="${BRIM}" fill="none" stroke="#5c4020" stroke-width=".8" opacity=".55"/><path d="${CROWN}" fill="none" stroke="#5c4020" stroke-width=".8" opacity=".5"/>
</g>
</g></g>
</g>
</svg>`}
