// Original cut-paper illustrations. Local paths only, including the opaque-origin edition.
const svg=(drawing,view='0 0 48 48',cls='print')=>`<svg aria-hidden="true" viewBox="${view}" class="${cls}" fill="none" stroke-linecap="round" stroke-linejoin="round">${drawing}</svg>`;
const barn=`<path d="M6 22 13 11 24 5 36 11 42 21V43H6Z" fill="#bd4030" stroke="#703224" stroke-width="2"/>
<path fill="#ed6846" d="M7 22 14 12 24 6 35 12 41 22Z"/><path d="M10 24v15m5-14v14m18-14v14m5-14v14" stroke="#912921" stroke-width="2"/>
<path d="M4 22 12 10 24 4 36 10 44 22" stroke="#243c39" stroke-width="5"/><path d="M4 24 13 12 24 6 35 12 44 24M6 23h36M8 42h32" stroke="#ffefc8" stroke-width="2.4"/>
<path d="M19 13h10v7H19zM15 26h18v16H15z" fill="#822929" stroke="#fff1cc" stroke-width="2.4"/>
<path d="m16 27 16 14m0-14L16 41" stroke="#fff1cc" stroke-width="2"/>`;
const pictures={
  barn,
  menu:`<path d="M17 13Q17 4 24 5Q31 4 31 13" stroke="#6e4230" stroke-width="4"/>
  <rect x="3" y="23" width="42" height="17" rx="6" fill="#c98235" stroke="#663a2b" stroke-width="2"/>
  <rect x="8" y="10" width="32" height="34" rx="7" fill="#90532d" stroke="#613728" stroke-width="2"/>
  <path d="M8 17Q8 10 14 10H34Q40 10 40 17V24Q24 33 8 24Z" fill="#e9a544" stroke="#754428" stroke-width="2"/>
  <path d="M11 17Q11 13 16 13H32Q37 13 37 17M13 32h22v8H13z" stroke="#ffe2a0" stroke-width="2"/>
  <rect x="20" y="21" width="8" height="10" rx="2" fill="#71402a" stroke="#ffe299" stroke-width="2"/><path d="M23 25h2" stroke="#ffc753" stroke-width="2"/>`,
  journal:`<g transform="rotate(9 24 24)"><rect x="6" y="5" width="36" height="40" rx="5" fill="#844937"/>
  <rect x="8" y="4" width="32" height="39" rx="4" fill="#fff4cc"/><path d="M31 33h6v14l-3-3-3 3Z" fill="#cd583c"/>
  <rect x="6" y="2" width="34" height="37" rx="5" fill="#176455" stroke="#143b32" stroke-width="1.5"/>
  <path d="M11 4v33" stroke="#85b690" stroke-width="1.8"/><path d="M15 6h21v29H15z" stroke="#edbd68"/>
  <path d="M23 30Q22 22 31 13" stroke="#ffe09d" stroke-width="1.8"/><path d="M23 26Q15 23 18 16Q25 19 23 26M24 24Q32 26 33 19Q25 18 24 24M24 19Q20 12 31 10Q31 17 24 19" fill="#ffdf8c"/></g>`,
  ribbon:`<path d="m15 23-6 22 9-4 4 5 3-17 4 17 4-5 8 3-7-23" fill="#b64734"/>
  ${Array.from({length:12},(_,i)=>`<ellipse cx="24" cy="11" rx="6" ry="10" transform="rotate(${30*i} 24 20)" fill="#176b60"/>`).join('')}
  <circle cx="24" cy="20" r="13" fill="#e9a039" stroke="#fff0b3" stroke-width="2"/><path d="m24 10 3 6 7 1-5 5 1 6-6-3-6 3 1-6-5-4 7-2z" fill="#fff1be"/>`,
  balloon:`<path d="M19 35 21 42H27L29 35" stroke="#674530" stroke-width="2"/><path d="M19 36C-23-5 71-9 29 36Z" fill="#c44134" stroke="#793d2b" stroke-width="1.5"/>
  <path d="M20 35Q1 4 24 3Q46 4 28 35Z" fill="#ffcf75"/><path d="M23 35Q12 5 24 3Q36 5 25 35Z" fill="#e4613d"/>
  <path d="M8 19Q24 25 40 19L38 24Q24 29 10 24Z" fill="#fff1d4"/><path d="M19 40h10l-1 6h-8Z" fill="#885221"/>`,
  compass:`<circle cx="24" cy="24" r="21" fill="#e6a144" stroke="#734528" stroke-width="2"/><circle cx="24" cy="24" r="17" fill="#ffefc7" stroke="#fff9e8" stroke-width="2"/>
  <path d="M24 9v3m0 24v3M9 24h3m24 0h3" stroke="#765541" stroke-width="2"/><path d="m14 35 5-16 10 10Z" fill="#21615b"/><path d="M34 13 19 19 29 29Z" fill="#d9543f"/><circle cx="24" cy="24" r="3" fill="#ffed9a"/>`
};
export function icon(key){return svg(pictures[key]||barn)}
const shape=[
  ['#f57921','#ffba44','M48 42C22 46 2 36 3 11Q3 -1 19 7Q34 13 48 33Z','M48 39C11 18 5 58 22 68Q43 83 48 39Z'],
  ['#3aa2f2','#84e8f7','M47 44C9 45 -4 12 17 7Q33 3 47 35Z','M47 40C27 28 2 58 24 68Q46 78 47 40Z'],
  ['#ffd746','#ffef96','M48 41Q1 46 4 5Q30 6 48 34Z','M48 39Q5 22 16 59L14 76 21 64Q44 78 48 39Z'],
  ['#b55887','#fcadbd','M48 41Q3 48 10 14Q16 -8 48 33Z','M48 39Q3 31 24 54Q47 79 48 39Z'],
  ['#a9d067','#fffcc2','M48 44Q2 49 4 16Q26 16 48 31Z','M48 39Q-4 36 26 60Q45 77 48 39Z']
];
export function wings(n){
  const [a,b,top,tail]=shape[n];
  const half=`<g stroke="#302331" stroke-width="4"><path d="${tail}" fill="${a}"/><path d="${top}" fill="${a}"/>
    <path d="M45 38 16 12Q42 17 45 38M45 42Q39 62 28 60L24 46Z" fill="${b}" stroke="none"/>
    <path d="M46 40 17 29 10 19M46 40 26 21 21 12M46 40 28 47 17 55M46 40 32 63M26 21 20 29" stroke-width="1.5"/>
    ${n===2?'<path fill="#302331" stroke="none" d="M11 7 22 27 18 8 25 11 32 29 31 14 36 17 40 30 40 23Z"/>':'<path d="M6 15 17 16 11 22 20 25 14 29" stroke-width="4"/>'}
    <g stroke="none" fill="#fff4db">${[[9,12],[13,18],[16,25],[18,32],[24,35],[23,61],[30,66],[37,64]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="1.7"/>`).join('')}</g>
    ${n===2||n===3?'<circle cx="25" cy="56" r="5" fill="#68d7fd"/><circle cx="25" cy="56" r="2" fill="#fff" stroke="none"/>':''}</g>`;
  return svg(`<g class="wing">${half}<g transform="translate(96 0) scale(-1 1)">${half}</g></g>
   <ellipse cx="48" cy="42" rx="3.5" ry="16" fill="#292030"/><path d="M39 16Q48 22 48 35Q48 21 57 16" stroke="#271f27" stroke-width="2"/>`,'0 0 96 80','specimen');
}
export function print(season=0){
  const [sky,sun,hills,fields,ground]=[
    ['#80bfce','#fff0af','#719f6f','#f0c563','#316b54'],['#f7a985','#fff6ba','#bb6251','#e9ad48','#6e4c57'],
    ['#223856','#fff7cf','#336582','#2b515c','#173e41'],['#a3c2d8','#fffcdf','#698da5','#e8f3fc','#8dadbe'],
    ['#9cbbbd','#ffe6ad','#487678','#668868','#244746'],['#f0c4a1','#fff6d2','#849b78','#d99588','#3e6852']
  ][season];
  return svg(`<path fill="${sky}" d="M0 0h260v124H0z"/><circle fill="${sun}" cx="185" cy="40" r="29"/>
    <path d="M6 36h86Q81 29 69 30Q58 6 38 27Q20 23 6 36M195 52h68Q249 41 238 45Q225 27 211 46Q202 45 195 52Z" fill="#fff" opacity=".53"/>
    <path fill="${hills}" d="M0 71Q34 46 65 65T156 61Q204 47 260 74V124H0Z"/>
    <path fill="${fields}" d="M0 90Q59 63 139 84T260 70V124H0Z"/>
    <g transform="translate(90 34) scale(1.12)">${barn}</g>
    <path d="M34 93Q17 85 26 63Q33 42 43 65Q51 89 34 93M57 85Q46 82 52 53Q59 20 65 57Q69 81 57 85M199 91Q175 72 197 58Q224 68 199 91" fill="${ground}"/>
    <path d="M34 99V72m24 19V52m141 50V73" stroke="#694933" stroke-width="3"/>
    <path d="M0 83Q69 73 145 100T260 82V126H0Z" fill="${ground}"/>
    <path d="M117 82Q97 92 146 97T169 126H120Q177 112 132 104T117 82Z" fill="#fff3bc"/>
    <path d="M0 101Q43 93 98 115M219 104l41-8M0 111Q41 105 81 124" stroke="${fields}" stroke-width="3"/>
    <path d="M130 20q5-2 9 4 2-6 7-5m-30 9q3 0 5 4 1-4 5-4" stroke="${ground}" stroke-width="2"/>
    ${season===4?Array.from({length:32},(_,i)=>`<path d="M${i*71%260} ${i*23%92}l-4 11" stroke="white" opacity=".7"/>`).join(''):''}`,'0 0 260 124','woodcut');
}
const crops={
 wheat:`<g transform="rotate(30 24 24)"><path stroke="#a87627" stroke-width="3" d="M24 12v34"/>
 ${[0,1,2,3].map(i=>`<path fill="${i%2?'#f2a72d':'#ffcd52'}" stroke="#a97026" d="M23 ${34-i*7}q-10-2-9-11 10 2 9 11m2 0q10-1 9-11-10 2-9 11"/>`).join('')}
 <path d="M24 12q-7-7 0-11 7 4 0 11" fill="#ffe975" stroke="#c3842b"/></g>`,
 carrot:`<path fill="#44813c" d="m27 17-4-10q3-8 7 2 9-16 10-4l-5 6q19-3 6 4l-11 5z"/>
 <path fill="#f37923" stroke="#b75520" stroke-width="2" d="M4 44Q18 1 32 16T4 44Z"/>
 <path d="m18 21 5 4m-12 6 5 3m14-6-4-3" stroke="#ffd16a" stroke-width="2"/>`,
 corn:`<g transform="rotate(31 24 24)"><ellipse cx="24" cy="23" rx="11" ry="20" fill="#e39925" stroke="#895a23"/>
 ${[0,1,2,3,4].map(i=>`<path d="M18 ${10+i*6}h1m5 0h1m5 0h1" stroke="#ffde64" stroke-width="4.2"/>`).join('')}
 <path fill="#649343" d="M25 45Q10 43 7 18Q18 24 25 40Q28 20 41 14Q39 43 25 45"/></g>`,
 soybean:`<path d="M3 40Q12 3 44 6Q38 41 3 40Z" fill="#6e9e3d" stroke="#375c31" stroke-width="2"/>
 <circle cx="15" cy="31" r="5" fill="#c2d96a"/><circle cx="24" cy="22" r="6" fill="#c2d96a"/><circle cx="34" cy="14" r="4" fill="#c2d96a"/>`,
 tomato:`<path fill="#e7492b" stroke="#a43521" stroke-width="2" d="M24 12C.5 3-4 42 24 44C51 44 48 3 24 12Z"/><path fill="#4a813d" d="m24 11-5-9 5 1 3 7 13-3-10 7 6 7-12-4-9 6 4-8-10-6z"/>
 <path d="M9 26q0-4 3-6" stroke="#ffb278" stroke-width="4"/>`,
 sugarcane:`<path fill="#52974c" d="M23 24Q24 5 42 2L27 16Q35 9 47 15L25 23Q5 23 7 7L20 17Q11 5 21 1Z"/>
 <path d="m29 17-16 26" stroke="#886335" stroke-width="12"/><path d="m29 17-16 26" stroke="#f0cf6c" stroke-width="8" stroke-dasharray="6 6"/>`,
 strawberry:`<path d="M24 45C-17 14 16 7 24 12C32 7 65 14 24 45Z" stroke="#9b3435" stroke-width="2" fill="#d93440"/>
 <path fill="#58813b" d="M24 12Q12 1 6 4L19 13 8 18 23 16 28 22 29 14 43 9 29 10 32 2Z"/><path d="m14 23 .3 1m8 0 .3 1m10-3 .3 1m-13 7 .3 1m7 4 .3 1m3-7 .3 1" stroke="#ffe597" stroke-width="2.6"/>`,
 pumpkin:`<path d="M24 15Q20 5 30 4" stroke="#527340" stroke-width="6"/>
 ${[13,34,18,29,24].map((x,i)=>`<ellipse fill="${i<2?'#eb7827':'#ffa734'}" cx="${x}" cy="27" rx="${i===4?6:10}" ry="${14+i*.5}" stroke="#c85b18" stroke-width="1.6"/>`).join('')}`
};
export function fruit(id){return svg(crops[id])}
