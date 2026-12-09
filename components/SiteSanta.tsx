"use client";

import Image from "next/image";
import {useEffect,useState} from "react";

export function SiteSanta() {
  const [enabled,setEnabled]=useState(false);
  useEffect(()=>{
    const reduceMotion=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const saveData=(navigator as Navigator&{connection?:{saveData?:boolean}}).connection?.saveData===true;
    setEnabled(!reduceMotion&&!saveData);
  },[]);
  if(!enabled)return null;
  return (
    <div className="site-santa-flight" aria-hidden="true">
      <Image
        src="/media/santa-sleigh.gif"
        alt=""
        width={640}
        height={360}
        unoptimized
        draggable={false}
      />
    </div>
  );
}
