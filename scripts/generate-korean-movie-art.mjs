import {mkdir,writeFile} from "node:fs/promises";
import path from "node:path";

const films=[
  ["parasite","Parasite","#e2b56e","#27313e","house"],
  ["oldboy","Oldboy","#cf7379","#241d40","corridor"],
  ["memories-of-murder","Memories of Murder","#b6ad72","#35413f","field"],
  ["the-handmaiden","The Handmaiden","#e4a0a1","#372340","estate"],
  ["burning","Burning","#ff9c4b","#332c3d","sunset"],
  ["train-to-busan","Train to Busan","#8ec7cf","#203449","train"],
  ["the-wailing","The Wailing","#a5af80","#242a3f","village"],
  ["a-taxi-driver","A Taxi Driver","#f0c76b","#3e4753","taxi"],
  ["decision-to-leave","Decision to Leave","#a7cad0","#344853","mountain"],
  ["a-tale-of-two-sisters","A Tale of Two Sisters","#b3a5de","#292840","mansion"],
];

function motif(kind,accent){
  const glow=`<circle cx="1180" cy="215" r="125" fill="${accent}" opacity=".22"/>`;
  const scenes={
    house:`${glow}<path d="M0 650 360 455l235 130 285-240 300 210 420-230v575H0Z" fill="#131923" opacity=".64"/><path d="M705 625V350l205-135 220 135v275Z" fill="#13151e"/><path d="m675 360 235-165 250 165" fill="none" stroke="${accent}" stroke-width="18" opacity=".67"/><g fill="${accent}" opacity=".8"><rect x="755" y="400" width="60" height="75"/><rect x="1020" y="400" width="60" height="75"/><rect x="873" y="515" width="80" height="110"/></g>`,
    corridor:`${glow}<path d="M0 0h470v900H0zm1130 0h470v900h-470Z" fill="#11101d" opacity=".8"/><path d="M0 0 570 340v560H0zm1600 0-570 340v560h570Z" fill="#332342" opacity=".57"/><path d="m570 900 230-370 230 370" fill="none" stroke="${accent}" stroke-width="8" opacity=".48"/><path d="M570 0v900m460-900v900" stroke="#edb7ae" stroke-width="5" opacity=".22"/>`,
    field:`${glow}<path d="M0 520Q300 420 610 540T1200 500t400 35v365H0Z" fill="#4f5347"/><path d="M0 640q360-130 710 0t890-22v282H0Z" fill="#242e31"/><path d="M0 760q490-110 800 15t800-20v145H0Z" fill="#171e25"/><path d="M775 445q65-80 125 0v185H775Z" fill="#10171d"/>`,
    estate:`${glow}<path d="M0 690 340 480l270 180 260-260 300 270 430-250v480H0Z" fill="#251c32"/><path d="M600 620V340h410v280Z" fill="#30233d"/><path d="m560 350 245-155 245 155" fill="none" stroke="${accent}" stroke-width="18"/><path d="M675 390h75v95h-75zm180 0h75v95h-75z" fill="${accent}" opacity=".72"/><path d="M0 730h1600" stroke="#e8c9c3" stroke-width="7" opacity=".22"/>`,
    sunset:`<circle cx="1190" cy="350" r="205" fill="${accent}" opacity=".62"/><path d="M0 560q320-160 660 0t940-20v360H0Z" fill="#695045"/><path d="M0 670q420-100 800 0t800-30v260H0Z" fill="#312a35"/><path d="M540 640q50-70 100 0v160H540Zm400-80q45-62 90 0v200h-90Z" fill="#171b23"/><path d="M0 810h1600" stroke="#ffbd72" stroke-width="7" opacity=".46"/>`,
    train:`${glow}<path d="M0 690h1600v210H0Z" fill="#17212d"/><path d="m0 900 590-210m1010 210L1010 690" stroke="#a9bcc2" stroke-width="13" opacity=".45"/><path d="M0 850h1600M160 755v145m170-145v145m170-145v145m760-145v145m170-145v145m170-145v145" stroke="#a9bcc2" stroke-width="8" opacity=".4"/><path d="M240 410q0-130 145-130h825q145 0 145 130v300H240Z" fill="#21394a" stroke="${accent}" stroke-width="12"/><path d="M345 370h210v150H345zm280 0h210v150H625zm280 0h210v150H905z" fill="${accent}" opacity=".75"/><path d="M310 580h990v38H310Z" fill="#d6dde0" opacity=".62"/>`,
    village:`${glow}<path d="M0 530q350-220 700 0t900-10v380H0Z" fill="#34434a"/><path d="M0 675q400-170 760 0t840-10v235H0Z" fill="#202c36"/><path d="m350 715 110-120 110 120v130H350zm560-40 155-175 155 175v170H910Z" fill="#181d2b"/><path d="m330 610 130-140 135 140m285-30 180-195 190 195" fill="none" stroke="${accent}" stroke-width="12"/><path d="M414 755h46m558-20h50" stroke="#eddfa8" stroke-width="25" opacity=".75"/>`,
    taxi:`${glow}<path d="M0 650q340-210 740-10t860-60v320H0Z" fill="#23303d"/><path d="M0 755h1600" stroke="#f0dfbc" stroke-width="11" opacity=".57"/><path d="M900 750q32-90 105-100h210q65 10 95 100v88H900Z" fill="${accent}"/><path d="M1020 652h200l-38-90h-105Z" fill="#7d9ca5"/><circle cx="1005" cy="845" r="38" fill="#181d29" stroke="#ddd0b4" stroke-width="10"/><circle cx="1230" cy="845" r="38" fill="#181d29" stroke="#ddd0b4" stroke-width="10"/><path d="M1060 630h95v16h-95Z" fill="#f9e7b0"/>`,
    mountain:`${glow}<path d="m0 700 310-410 220 260 330-390 230 280 270-345 240 330v475H0Z" fill="#344a54"/><path d="m310 290 100 125-100-35-100 170Zm550-130 130 190-120-55-110 90Zm500-65 110 155-105-40-90 100Z" fill="#c0d4d3" opacity=".7"/><path d="M0 760q400-150 800 0t800-10v150H0Z" fill="#1c2c37"/>`,
    mansion:`${glow}<path d="M0 710q310-240 660-20t940-25v235H0Z" fill="#252840"/><path d="M510 680V350h580v330Z" fill="#242539"/><path d="m455 360 345-220 350 220" fill="#171927" stroke="${accent}" stroke-width="10"/><path d="M610 410h110v130H610zm270 0h110v130H880z" fill="${accent}" opacity=".67"/><path d="M760 530h105v150H760Z" fill="#111521"/><path d="M0 815q290-110 580 0t1020-15" fill="none" stroke="#bfb5dc" stroke-width="8" opacity=".24"/>`,
  };
  return scenes[kind];
}

function svg(film,landscape){
  const [slug,title,accent,deep,kind]=film;
  const w=landscape?1600:720,h=landscape?900:1080;
  const art=landscape
    ? `<svg x="0" y="0" width="1600" height="900" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">${motif(kind,accent)}</svg>`
    : `<svg x="0" y="0" width="720" height="1080" viewBox="360 0 880 1080" preserveAspectRatio="xMidYMid slice">${motif(kind,accent)}</svg>`;
  const band=landscape?"":`<rect y="735" width="720" height="345" fill="url(#shade)"/><path d="M54 731h78" stroke="${accent}" stroke-width="5"/><text x="54" y="797" fill="#f8f3ec" font-family="Georgia,serif" font-size="20" letter-spacing="7">KOREAN CINEMA</text><text x="54" y="875" fill="#fff8ee" font-family="Georgia,serif" font-size="62" font-weight="600">${title}</text><text x="54" y="935" fill="#e0d8d3" font-family="Arial,sans-serif" font-size="23" letter-spacing="5">KVERSE  ·  ${film[1]===title?film[0].slice(0,4).toUpperCase():"FILM"}</text>`;
  const viewBox=`0 0 ${w} ${h}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" role="img" aria-label="Original KVERSE illustrated artwork for ${title}"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${deep}"/><stop offset="1" stop-color="#10141e"/></linearGradient><linearGradient id="shade" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#14141d" stop-opacity="0"/><stop offset="1" stop-color="#14141d" stop-opacity=".96"/></linearGradient><radialGradient id="halo"><stop stop-color="${accent}" stop-opacity=".17"/><stop offset="1" stop-color="${deep}" stop-opacity="0"/></radialGradient></defs><rect width="${w}" height="${h}" fill="url(#bg)"/><rect width="${w}" height="${h}" fill="url(#halo)"/>${art}<rect width="${w}" height="${h}" fill="none" stroke="#fff" stroke-opacity=".12" stroke-width="3"/>${band}</svg>`;
}

const output=path.resolve(process.cwd(),"public","korean-movies");
await mkdir(output,{recursive:true});
for(const film of films){
  await writeFile(path.join(output,`${film[0]}-poster.svg`),svg(film,false),"utf8");
  await writeFile(path.join(output,`${film[0]}-backdrop.svg`),svg(film,true),"utf8");
}
console.log(`Created original poster and backdrop artwork for ${films.length} Korean films.`);
