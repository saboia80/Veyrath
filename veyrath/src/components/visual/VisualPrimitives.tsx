import { useEffect, useRef, type ReactNode } from 'react'

export function Brand({compact=false}:{compact?:boolean}){
  return <span className={'vx-brand'+(compact?' vx-brand-compact':'')}>{compact?<span className="vx-brand-name">VEY<span>RATH</span></span>:<h1 className="vx-brand-name">VEY<span>RATH</span></h1>}<span className="vx-brand-subtitle">ECOS DA GRANDE FRATURA</span></span>
}
export function Panel({children,className=''}:{children:ReactNode;className?:string}){
  return <section className={'db-panel vx-panel '+className}>{children}</section>
}
export function Confirmation({title,children,onClose,restorePointerFocus=true}:{title:string;children:ReactNode;onClose:()=>void;restorePointerFocus?:boolean}){
  const dialog=useRef<HTMLElement>(null)
  useEffect(()=>{
    const previous=document.activeElement
    const restoreFocus=restorePointerFocus || (previous instanceof HTMLElement && previous.matches(':focus-visible'))
    const area=dialog.current
    area?.querySelector('button')?.focus()
    function keydown(event:KeyboardEvent){
      if(event.key==='Escape'){event.preventDefault();onClose()}
      if(event.key==='Tab'&&area){
        const buttons=[...area.querySelectorAll<HTMLButtonElement>('button:not([disabled])')]
        if(event.shiftKey&&document.activeElement===buttons[0]){event.preventDefault();buttons.at(-1)?.focus()}
        else if(!event.shiftKey&&document.activeElement===buttons.at(-1)){event.preventDefault();buttons[0]?.focus()}
      }
    }
    area?.addEventListener('keydown',keydown)
    return ()=>{area?.removeEventListener('keydown',keydown);if(restoreFocus&&previous instanceof HTMLElement&&previous.isConnected)previous.focus()}
  },[onClose,restorePointerFocus])
  return <div className="vc-inspector-overlay" onClick={e=>{if(e.target===e.currentTarget)onClose()}}><section ref={dialog} className="db-panel db-leave vx-panel" role="dialog" aria-modal="true" aria-label={title}><h2>{title}</h2>{children}</section></div>
}
