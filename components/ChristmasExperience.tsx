"use client";

import Image from "next/image";
import Link from "next/link";
import {useEffect,useState} from "react";
import type {TitleSummary} from "@/lib/db";
import {IMAGE_BLUR_DATA_URL} from "@/lib/image-placeholder";
import {useScrollReveal} from "./useScrollReveal";

type Countdown={days:number;hours:number;minutes:number;seconds:number;isChristmas:boolean};

function getCountdown():Countdown {
 const now=new Date();
 let target=new Date(now.getFullYear(),11,25,23,59,59,999);
 if(now.getTime()>target.getTime())target=new Date(now.getFullYear()+1,11,25,23,59,59,999);
 const distance=Math.max(0,target.getTime()-now.getTime());
 return {days:Math.floor(distance/86400000),hours:Math.floor(distance/3600000)%24,minutes:Math.floor(distance/60000)%60,seconds:Math.floor(distance/1000)%60,isChristmas:now.getMonth()===11&&now.getDate()===25};
}

const moods=[
 {title:"Cozy romance",detail:"Soft hearts & second chances",href:"/browse?genre=Romance",symbol:"♡",className:"christmas-mood-rose"},
 {title:"Laugh together",detail:"A little joy for the evening",href:"/browse?genre=Comedy",symbol:"✧",className:"christmas-mood-gold"},
 {title:"Movie night",detail:"One story, one lovely night",href:"/browse?type=movie",symbol:"▶",className:"christmas-mood-blue"},
 {title:"Surprise me",detail:"Find a new favorite story",href:"/browse?sort=popular",symbol:"❄",className:"christmas-mood-green"},
];

const holidayWishes=["May your evening feel like a warm hug. ♡","Wishing you cozy socks and a favorite story. ✨","May a little movie magic find you tonight. 🎬","Sending you a pocketful of Christmas cheer. 🎄","Hope your day is as sweet as a gingerbread cookie. 🍪"];

export function ChristmasExperience({titles}:{titles:TitleSummary[]}) {
 const section=useScrollReveal<HTMLElement>();
 const [countdown,setCountdown]=useState<Countdown>({days:0,hours:0,minutes:0,seconds:0,isChristmas:false});
 const [surprise,setSurprise]=useState<TitleSummary|null>(null);
 const [wishIndex,setWishIndex]=useState(0);

 useEffect(()=>{
  const update=()=>setCountdown(getCountdown());
  update();
  const timer=window.setInterval(update,1000);
  return()=>window.clearInterval(timer);
 },[]);

 function openStocking(){
  if(!titles.length)return;
  const choices=surprise&&titles.length>1?titles.filter(title=>title.id!==surprise.id):titles;
  setSurprise(choices[Math.floor(Math.random()*choices.length)]||titles[0]);
 }

 return <section ref={section} className="christmas-experience scroll-reveal" aria-labelledby="christmas-title">
  <div className="christmas-lights" aria-hidden="true">{Array.from({length:24},(_,i)=><i key={i}/>)}</div>
  <div className="christmas-intro">
   <div className="christmas-intro-copy"><span className="christmas-eyebrow"><i aria-hidden="true">✦</i> THE KVERSE HOLIDAY HOUSE <i aria-hidden="true">✦</i></span><h2 id="christmas-title">Make room for <em>a little magic.</em></h2><p>Settle in, find your holiday mood, and let a good story make the night.</p><a className="christmas-explore-link" href="#holiday-moods">Explore the holiday guide <span aria-hidden="true">↓</span></a></div>
   <div className="christmas-countdown" aria-label={countdown.isChristmas?"Merry Christmas!":`${countdown.days} days until Christmas`}>
    <div className="christmas-countdown-heading"><span className="christmas-countdown-star" aria-hidden="true">✳</span><div><small>THE COZY SEASON IS HERE</small><strong>{countdown.isChristmas?"Merry Christmas!":"Christmas is in"}</strong></div></div>
    {countdown.isChristmas?<p className="christmas-day-message">Wishing you a night full of warmth, wonder, and wonderful stories.</p>:<div className="christmas-clock" aria-live="off">{([[countdown.days,"DAYS"],[countdown.hours,"HRS"],[countdown.minutes,"MIN"],[countdown.seconds,"SEC"]] as [number,string][]).map(([value,label])=><div key={label}><strong>{String(value).padStart(2,"0")}</strong><span>{label}</span></div>)}</div>}
    <span className="christmas-countdown-foot">UNTIL THE MOST WONDERFUL WATCH NIGHT</span>
   </div>
   <span className="christmas-spark christmas-spark-one" aria-hidden="true">✦</span><span className="christmas-spark christmas-spark-two" aria-hidden="true">✧</span><span className="christmas-spark christmas-spark-three" aria-hidden="true">✦</span>
  </div>

  <div id="holiday-moods" className="christmas-mood-area">
   <div className="christmas-section-heading"><div><span className="christmas-eyebrow">YOUR NEXT COZY NIGHT</span><h3>What sounds good tonight?</h3></div><span className="christmas-heading-note">Pick a mood. We’ll bring the stories.</span></div>
   <div className="christmas-mood-grid">{moods.map((mood,index)=><Link className={`christmas-mood-card ${mood.className}`} href={mood.href} key={mood.title}>
    <span className="christmas-mood-number">0{index+1} / HOLIDAY MOOD</span><span className="christmas-mood-icon" aria-hidden="true">{mood.symbol}</span><span className="christmas-mood-copy"><strong>{mood.title}</strong><small>{mood.detail}</small></span><span className="christmas-mood-arrow" aria-hidden="true">↗</span>
   </Link>)}</div>
  </div>

  <div className="christmas-village" aria-label="A tiny Christmas village with Santa flying across the snowy sky">
   <div className="christmas-village-sky" aria-hidden="true">
    <span className="village-star village-star-one">✦</span><span className="village-star village-star-two">✧</span><span className="village-star village-star-three">✦</span>
    <span className="village-moon">☾</span>
    <span className="village-santa" aria-hidden="true"><span>🛷</span><span>🎅🏻</span><span className="santa-sparkles">✦ ✧</span></span>
    <span className="village-cloud village-cloud-one">☁</span><span className="village-cloud village-cloud-two">☁</span>
   </div>
   <div className="village-ground" aria-hidden="true">
    <span className="village-tree">🎄</span><span className="village-house village-house-one"><i>▰</i><b>▣ ▣</b></span><span className="village-house village-house-two"><i>▰</i><b>▣ ▣</b></span><span className="village-snowman">☃️</span><span className="village-tree village-tree-small">🎄</span><span className="village-candy">🍭</span><span className="village-gift">🎁</span>
   </div>
   <span className="village-caption">SANTA’S STORYBOOK STOP</span>
  </div>

  <div className="christmas-wish-box" aria-live="polite">
   <span className="wish-box-heart" aria-hidden="true">💌</span>
   <p>{holidayWishes[wishIndex]}</p>
   <button type="button" onClick={()=>setWishIndex((wishIndex+1)%holidayWishes.length)}>A little more cheer <span aria-hidden="true">✦</span></button>
   <span className="wish-box-spark" aria-hidden="true">✧</span>
  </div>

  <div className="christmas-stocking" aria-live="polite">
   <div className="christmas-stocking-art" aria-hidden="true"><span className="stocking-star">✧</span><span className="stocking-gift">🎁</span><span className="stocking-snow">❄</span></div>
   <div className="christmas-stocking-copy"><span className="christmas-eyebrow">A LITTLE GIFT FROM US</span><h3>Open a mystery stocking</h3><p>Not sure what to watch? Let the holiday magic pick a story for you.</p></div>
   <div className="christmas-stocking-action">
    <button className="christmas-stock-button" type="button" onClick={openStocking} disabled={!titles.length}>{surprise?"Pick another story":"Open my stocking"}<span aria-hidden="true">✦</span></button>
    {surprise&&<Link className="christmas-pick-result" href={`/title/${surprise.slug}`}>
     <span className="christmas-pick-art">{surprise.poster_url?<Image fill src={surprise.poster_url} alt="" sizes="54px" unoptimized placeholder="blur" blurDataURL={IMAGE_BLUR_DATA_URL}/>:<span aria-hidden="true">✧</span>}</span>
     <span><small>YOUR HOLIDAY PICK</small><strong>{surprise.title}</strong><span className="christmas-pick-link">Meet this story ↗</span></span>
    </Link>}
   </div>
  </div>
  <p className="christmas-signoff"><span aria-hidden="true">✦</span> Stories are even warmer when we share them. <span aria-hidden="true">✦</span></p>
 </section>;
}
