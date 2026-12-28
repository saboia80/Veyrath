import { useEffect, useRef, useState } from 'react'
import { MENU_OPTIONS, type Screen } from '../../visual/navigation'
import { reducedMotion, type VisualSettings } from '../../visual/settings'
import { CORE_ENGINE_VERSION } from '../../version'
import { Brand } from './VisualPrimitives'
import type { DuelMode } from '../../types/duel'
import { ProfileMenu, type ProfileMenuProps } from './ProfileMenu'

const shapes = [
  'M5 20 15 4l10 16-10-5z M9 25h12M12 20v5M18 20v5',
  'M5 10h14v15H5z M9 6h14v15M13 2h14v15',
  'M3 6h24v18H3z M15 6v18M7 11h4M19 11h4M7 17h4M19 17h4',
  'M15 3v4M15 23v4M3 15h4M23 15h4M7 7l3 3M20 20l3 3M7 23l3-3M20 10l3-3M15 9a6 6 0 1 0 0 12 6 6 0 0 0 0-12',
  'M15 3 27 9v12l-12 6-12-6V9z M15 10v1M15 14v7',
]
const particles=Array.from({length:24},(_,i)=>({left:((i*37+11)%94)+3+'%',top:((i*61+7)%89)+4+'%',delay:-(i%13)+'s',duration:14+i%11+'s'}))
type MainMenuItem = {key:string;label:string;screen:Screen;iconIndex:number;mode?:DuelMode}
const menuItems: MainMenuItem[] = MENU_OPTIONS.flatMap((option,index):MainMenuItem[]=>option.screen==='setup'
  ? [
    {key:'local-duel',label:'Duelo local',screen:option.screen,mode:'local' as const,iconIndex:index},
    {key:'ai-duel',label:'Contra a IA',screen:option.screen,mode:'ai' as const,iconIndex:index},
  ]
  : [{key:option.screen,label:option.label,screen:option.screen,iconIndex:index}])
export function DimensionalScene({ambient,intensity,backgroundUrl}:{ambient:boolean;intensity:VisualSettings['intensity'];backgroundUrl?:string}){
  const [failedBackground,setFailedBackground]=useState<string>()
  const [hidden,setHidden]=useState(()=>typeof document!=='undefined'&&document.hidden)
  const backgroundVideo=useRef<HTMLVideoElement>(null)
  const showOfficialBackground=!!backgroundUrl&&failedBackground!==backgroundUrl
  useEffect(()=>{
    const update=()=>setHidden(document.hidden)
    document.addEventListener('visibilitychange',update)
    return ()=>document.removeEventListener('visibilitychange',update)
  },[])
  useEffect(()=>{
    const video=backgroundVideo.current
    if(!video)return
    if(ambient&&!hidden)void video.play().catch(()=>{})
    else video.pause()
  },[ambient,hidden,backgroundUrl,showOfficialBackground])
  return <div className="vx-scene" aria-hidden="true" data-ambient={ambient&&!hidden?'on':'off'} data-intensity={intensity} data-official-background={showOfficialBackground?'true':'false'}>
    {!showOfficialBackground&&<><div className="vx-nebula"/><div className="vx-horizon"/><div className="vx-stars">{particles.map((p,i)=><i key={i} style={{left:p.left,top:p.top,animationDelay:p.delay,animationDuration:p.duration}}/>)}</div>
    <svg className="vx-world" viewBox="0 0 1000 840" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet">
      <defs>
        <linearGradient id="vx-metal" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#776994"/><stop offset=".2" stopColor="#292b42"/><stop offset=".55" stopColor="#101421"/><stop offset=".8" stopColor="#45405b"/><stop offset="1" stopColor="#997b58"/></linearGradient>
        <linearGradient id="vx-rock" x2=".4" y2="1"><stop stopColor="#38394f"/><stop offset=".5" stopColor="#131824"/><stop offset="1" stopColor="#080b12"/></linearGradient>
        <linearGradient id="vx-crystal" x2="1" y2="1"><stop stopColor="#e9d4ff"/><stop offset=".28" stopColor="#9367e6"/><stop offset=".68" stopColor="#46236f"/><stop offset="1" stopColor="#21162f"/></linearGradient>
        <radialGradient id="vx-core"><stop stopColor="#f5ddff" stopOpacity=".87"/><stop offset=".14" stopColor="#a66cff" stopOpacity=".75"/><stop offset=".44" stopColor="#533495" stopOpacity=".45"/><stop offset=".74" stopColor="#261e4e" stopOpacity=".68"/><stop offset="1" stopColor="#0a0c18"/></radialGradient>
        <radialGradient id="vx-aura"><stop stopColor="#a66cff" stopOpacity=".43"/><stop offset=".6" stopColor="#683ac4" stopOpacity=".17"/><stop offset="1" stopColor="#542c91" stopOpacity="0"/></radialGradient>
      </defs>
      <ellipse className="vx-aura" cx="535" cy="412" rx="337" ry="365" fill="url(#vx-aura)"/>
      <g opacity=".45" stroke="#57497c" strokeWidth="1"><path d="M50 515 173 385 220 400 285 285 350 311 398 226M750 251 803 318 858 312 956 455M90 641 222 582 334 625 408 542 520 575 657 532 768 628 922 584"/><path d="M173 385l40 49-26 80M803 318l-22 101 58 66"/></g>
      <g className="vx-outer-ring">
        <ellipse cx="535" cy="410" rx="255" ry="315" stroke="#b69adf" strokeOpacity=".25" strokeWidth="2" strokeDasharray="3 12"/>
        <ellipse cx="535" cy="410" rx="242" ry="302" stroke="#a38ad8" strokeOpacity=".4" strokeWidth="1"/>
        {Array.from({length:12},(_,i)=><g key={i} transform={'rotate('+(i*30)+' 535 410)'}><path d="M535 96l-10 16 10 15 10-15z" fill="#c6a56b" opacity=".72"/><path d="M522 127h26" stroke="#756299"/></g>)}
      </g>
      <g>
        <path d="M535 105 664 145 751 246 785 410 751 574 664 675 535 715 406 675 319 574 285 410 319 246 406 145Z M535 157 431 190 366 273 342 410 366 547 431 630 535 663 639 630 704 547 728 410 704 273 639 190Z" fill="url(#vx-metal)" fillRule="evenodd" stroke="#c6a56b" strokeOpacity=".8" strokeWidth="2.5"/>
        <path d="M535 127 650 165 730 257 759 410 730 563 650 655 535 693 420 655 340 563 311 410 340 257 420 165Z" stroke="#8d74c7" strokeWidth="3" fill="none"/>
        <path d="M535 155 635 190 703 272 728 410 703 548 635 630 535 665 435 630 367 548 342 410 367 272 435 190Z" stroke="#d7bbff" strokeOpacity=".74" strokeWidth="3" fill="url(#vx-core)"/>
        <path d="M535 169 626 202 692 280 715 410 692 540 626 618 535 651 444 618 378 540 355 410 378 280 444 202Z" stroke="#a66cff" strokeWidth="2" strokeDasharray="5 7"/>
        <g className="vx-energy" stroke="#d5a6ff" strokeOpacity=".78"><path d="M535 173 500 278 555 326 512 382 552 439 500 519 535 646M357 410 451 392 498 425 535 410 590 391 715 410M378 280 450 306 500 278M692 540 609 501 552 439" strokeWidth="2"/><path d="M535 257 590 335 535 410 480 335Z M535 410 590 485 535 563 480 485Z" strokeOpacity=".37" strokeWidth="1.5"/></g>
        <path d="M535 321 596 410 535 499 474 410Z" fill="#c2a2ff" fillOpacity=".13" stroke="#efe0ff" strokeWidth="2"/>
        <path className="vx-core-crystal" d="M535 335 575 410 535 485 495 410Z" fill="url(#vx-crystal)" stroke="#ede0ff" strokeWidth="1.5"/>
        <path d="M535 335v150M495 410h80M535 335l-23 75 23 75 23-75z" stroke="#f3eaff" strokeOpacity=".65"/>
      </g>
      <g className="vx-shard vx-shard-a"><path d="M187 186 225 97 256 231 218 276 188 224Z" fill="url(#vx-crystal)" stroke="#bd9beb"/><path d="M225 97l-7 179 38-45z" fill="#6a4492" stroke="#d4beff" strokeOpacity=".5"/><path d="M185 287l32 18 40-14-27 31-33-8z" fill="url(#vx-metal)"/></g>
      <g className="vx-shard vx-shard-b"><path d="M808 154 851 53 889 180 854 236 813 206Z" fill="url(#vx-crystal)" stroke="#d9bdff"/><path d="M851 53l3 183 35-56z" fill="#4d3273" stroke="#ad8fe8" strokeOpacity=".6"/></g>
      <g className="vx-shard vx-shard-c"><path d="M875 457 897 399 928 483 900 526z" fill="url(#vx-crystal)" stroke="#b9a1ec"/><path d="M897 399l3 127 28-43" stroke="#d8bbff" strokeOpacity=".6"/></g>
      <g className="vx-shard vx-shard-d"><path d="M119 421 153 346 175 451 146 494z" fill="url(#vx-crystal)" stroke="#c5a9fa"/><path d="M153 346l-7 148 29-43" stroke="#fac8ff" strokeOpacity=".5"/></g>
      <g fill="url(#vx-rock)" stroke="#545069" strokeWidth="1.5"><path d="M63 636 155 598 245 623 272 668 194 689 183 760 129 710 78 681Z"/><path d="M777 643 864 612 964 655 934 718 863 748 838 700 787 693Z"/><path d="M263 730 431 687 641 687 805 735 712 778 681 837 510 812 397 840 354 783Z"/></g>
      <g stroke="#a66cff" strokeOpacity=".7"><path d="M63 636 155 621 245 623M777 643 866 649 964 655M263 730 431 709 641 709 805 735M393 780l38-71 79 103 61-103 110 128"/><path d="M431 687 482 665h107l52 22" stroke="#c6a56b" strokeWidth="3"/></g>
      <g stroke="#c6a56b" strokeOpacity=".64" fill="#131825"><path d="M382 701 411 667 430 674 430 709 400 719Z M640 674l19-7 29 34-18 18-30-10Z"/><path d="M425 728h219l42 16-150 29-154-29z"/></g>
      <g fill="#a66cff" opacity=".45"><circle cx="220" cy="520" r="3"/><circle cx="840" cy="378" r="2"/><circle cx="360" cy="166" r="3"/><circle cx="784" cy="596" r="2"/><circle cx="323" cy="651" r="2"/></g>
    </svg></>}
    {showOfficialBackground&&backgroundUrl&&<video ref={backgroundVideo} className="vx-official-background" src={backgroundUrl} autoPlay={ambient&&!hidden} loop muted playsInline preload="auto" onError={()=>setFailedBackground(backgroundUrl)}/>}
    <div className="vx-scene-vignette"/>
  </div>
}
function MenuBrand({brandUrl}:{brandUrl?:string}){
 const [failedBrand,setFailedBrand]=useState<string>()
 return brandUrl&&failedBrand!==brandUrl
  ? <img className="vx-official-brand" src={brandUrl} alt="Veyrath — Ecos da Grande Fratura" onError={()=>setFailedBrand(brandUrl)}/>
  : <Brand/>
}
export function MainMenu({settings,onNavigate,onStartMode,onTutorial,backgroundUrl,brandUrl,profileMenu}:{settings:VisualSettings;onNavigate:(screen:Screen)=>void;onStartMode?:(mode:DuelMode)=>void;onTutorial?:()=>void;backgroundUrl?:string;brandUrl?:string;profileMenu?:ProfileMenuProps}){
 const [systemReduced,setSystemReduced]=useState(()=>typeof window!=='undefined'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)
 useEffect(()=>{
   const media=window.matchMedia('(prefers-reduced-motion: reduce)')
   const update=()=>setSystemReduced(media.matches)
   media.addEventListener('change',update)
   return ()=>media.removeEventListener('change',update)
 },[])
 return <section className="db-menu vx-main-menu">
  <DimensionalScene ambient={settings.ambient&&!reducedMotion(settings,systemReduced)} intensity={settings.intensity} backgroundUrl={backgroundUrl}/>
  <div className="vx-menu-topline"><i/> ALPHA · CORE ENGINE · {CORE_ENGINE_VERSION}</div>
  {profileMenu&&<ProfileMenu {...profileMenu} onSettings={()=>onNavigate('settings')}/>}
  <div className="vx-menu-content"><MenuBrand brandUrl={brandUrl}/>
    <div className="vx-divider"><i/> <span>✧</span><i/></div>
    <nav aria-label="Navegação principal" className="vx-menu-links">{menuItems.map((item,index)=><button className={'vx-menu-button menu-'+(item.screen==='setup'?'duel':item.screen)+(index===0?' primary':'')} key={item.key} onClick={()=>{if(item.mode){if(onStartMode)onStartMode(item.mode);else onNavigate('setup')}else onNavigate(item.screen)}}><svg aria-hidden="true" viewBox="0 0 30 30" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d={shapes[item.iconIndex]}/></svg><span>{item.label}</span><span aria-hidden="true" className="vx-menu-arrow">›</span></button>)}{onTutorial&&<button className="vx-menu-button" onClick={onTutorial}><svg aria-hidden="true" viewBox="0 0 30 30" fill="none" stroke="currentColor"><path d={shapes[2]}/></svg><span>Aprender a jogar</span></button>}</nav>
  </div>
  <footer className="vx-menu-footer"><span>VEYRATH <b> / </b> ALPHA</span><span>CORE ENGINE {CORE_ENGINE_VERSION}</span></footer>
 </section>
}
