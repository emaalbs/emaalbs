"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUpRight, CalendarDays, Clock3, Download, Footprints, Globe2, MapPin, Maximize2, Navigation, TrainFront, Bus, X, FileText, Plus, Ticket } from "lucide-react";
import { DavosGuides } from "./DavosGuides";
import { Logo } from "@/components/site/Logo";
import { welcomeUrl, type WelcomePageSettings } from "@/data/welcome-page";
import type { BookingAvailability } from "@/lib/booking-config";
import css from "./VenueLanding.module.css";

type Props = {settings:WelcomePageSettings; locale:"en"|"ar"; onEnter:()=>void; preview:boolean};

export function VenueLanding({settings:s, locale, onEnter, preview}:Props) {
 const ar = locale==="ar", other=ar?"en":"ar", v=s.venue;
 const [rail,setRail]=useState(false);
 const dialog=useRef<HTMLDialogElement>(null);
 const map=rail?v.railMapUrl:v.mapUrl;
 const venueLabel=ar?"خريطة الموقع":"Venue map", railLabel=ar?"مسارات القطارات":"Rail routes";
 const mapLabel=rail?railLabel:venueLabel;
 const note=(rail?v.railNote:v.mapNote)[locale];
 const [guide,...files]=s.downloads.filter(f=>f.visible && !f.inDavosGuide && welcomeUrl(f.url,locale));
 const contact=welcomeUrl(s.registrationUrl,locale), more=welcomeUrl(s.detailsUrl,locale);
 // Keep this shortcut tied to the Davos campaign and its actual checkout availability.
 const davosPath = "/" + locale + "/ibs/ibs-davos-2027";
 const isDavos = more === davosPath;
 const [canBook, setCanBook] = useState(false);
 useEffect(() => {
  if (!isDavos) return;
  const controller = new AbortController();
  let pending = false;
  async function refresh() {
   if (document.hidden || pending) return;
   pending = true;
   try {
    const res = await fetch("/api/ibs/editions/ibs-davos-2027/booking/availability", {
     cache: "no-store", signal: AbortSignal.any([controller.signal, AbortSignal.timeout(20000)])
    });
    if (!res.ok && res.status !== 404) throw new Error("availability");
    const data: BookingAvailability | null = res.ok ? await res.json() : null;
    if (!controller.signal.aborted) setCanBook(!!data?.enabled && data.tiers.some(t => t.remaining === null || t.remaining > 0));
   } catch {
    // Leave enquiries available on first load. Recheck a transient failure on the next refresh.
   } finally {
    pending = false;
   }
  }
  void refresh();
  const timer = window.setInterval(refresh, 60000);
  window.addEventListener("pageshow", refresh);
  document.addEventListener("visibilitychange", refresh);
  return () => {
   window.clearInterval(timer);
   controller.abort();
   window.removeEventListener("pageshow", refresh);
   document.removeEventListener("visibilitychange", refresh);
  };
 }, [isDavos]);
 const direct = isDavos && canBook;
 const routes=[
  {title:ar?"سيرًا إلى القاعة":"Walking to the venue",text:v.walk[locale],icon:Footprints},
  {title:ar?"بالقطار إلى دافوس":"By train to Davos",text:v.rail[locale],icon:TrainFront},
  {title:ar?"التنقل داخل دافوس":"Getting around Davos",text:v.localTransit[locale],icon:Bus}
 ];
 const title=s.title[locale].split("\n");
 return <main className={css.page} dir={ar?"rtl":"ltr"} data-welcome-page>
  <div className={css.shell}>
   <header className={css.header}>
    <button type="button" onClick={onEnter} aria-label={s.enterLabel[locale]}><Logo tone="dark" height={40}/></button>
    <nav><a href={`/${other}${preview?"/welcome":""}`} lang={other}><Globe2 size={16}/>{ar?"English":"العربية"}</a>
     <button className={css.enter} type="button" onClick={onEnter} data-enter-site>{s.enterLabel[locale]}<ArrowRight size={17}/></button>
    </nav>
   </header>
   <div className={css.hero}>
    <section className={css.info} aria-labelledby="welcome-title">
     <p className={css.kicker}>{s.kicker[locale]}</p>
     <h1 id="welcome-title">{title[0]}{title.length>1&&<span>{title.slice(1).join("\n")}</span>}</h1>
     <p className={css.description}>{s.description[locale]}</p>
     <div className={css.facts}>
      {s.dateLine[locale]&&<p><CalendarDays/>{s.dateLine[locale]}</p>}
      {v.schedule[locale]&&<p><Clock3/>{v.schedule[locale]}</p>}
      <div><MapPin/><div>{s.locationLine[locale]}<small dir="auto">{v.address[locale]}</small></div></div>
     </div>
     <div className={css.actions}>
      {direct ? <a className={css.cta} data-davos-checkout href={davosPath + "/book"}><Ticket size={19}/>{ar?"احجز مقعدك":"Book your seat"}</a> : contact&&<a className={css.cta} href={contact}>{s.registrationLabel[locale]}<ArrowUpRight size={19}/></a>}
      {guide&&<a className={css.download} data-download-id={guide.id} data-agenda="1" href={welcomeUrl(guide.url,locale)} download target="_blank" rel="noopener noreferrer"><Download size={18}/>{guide.title[locale]}</a>}
     </div>
     {direct ? <div className={css.enquiry}>
      <span>{ar?"يتأكد الحجز بعد نجاح الدفع.":"Your booking is confirmed after payment."}</span>
      {contact&&<a href={contact}>{s.registrationLabel[locale]}<ArrowUpRight size={15}/></a>}
     </div> : v.attendance[locale]&&<p className={css.hint}>{v.attendance[locale]}</p>}
     {guide?.description[locale]&&<p className={css.hint}>{guide.description[locale]}</p>}
     <DavosGuides downloads={s.downloads} locale={locale}/>
    </section>
    <section className={css.card} aria-label={mapLabel}>
     <div className={css.tabs}>
      <button aria-pressed={!rail} onClick={()=>setRail(false)}><MapPin size={17}/>{venueLabel}</button>
      {v.railMapUrl&&<button aria-pressed={rail} onClick={()=>setRail(true)}><TrainFront size={17}/>{railLabel}</button>}
     </div>
     <button type="button" className={css.map} aria-label={ar?"تكبير الخريطة":"Enlarge map"} onClick={()=>dialog.current?.showModal()}>
      <img src={map} alt={mapLabel} fetchPriority="high"/><span><Maximize2 size={17}/></span>
     </button>
     <div className={css.caption} aria-live="polite">
      <p>{note}</p>
      {(rail?v.timetableUrl:v.directionsUrl)&&<a href={rail?v.timetableUrl:v.directionsUrl} target="_blank" rel="noopener noreferrer"><Navigation size={16}/>{rail?(ar?"مواعيد القطارات":"Check train times"):(ar?"الاتجاهات على خرائط Google":"Directions on Google Maps")}<ArrowUpRight size={16}/></a>}
     </div>
    </section>
   </div>
   <div className={css.lower}>
    <section><h2>{ar?"كيف تصل إلى القاعة؟":"Getting there"}</h2>
     {routes.map(({title,text,icon:Icon},index)=>text&&<details key={title} open={index===0}>
      <summary><Icon size={19}/>{title}<Plus size={18}/></summary><p>{text}</p>
      {index===1&&v.timetableUrl&&<a target="_blank" rel="noopener noreferrer" href={v.timetableUrl}>{ar?"تحقّق من مواعيد القطارات":"Check train times"}<ArrowUpRight size={16}/></a>}
     </details>)}
    </section>
    {(files.length>0||more)&&<section><h2>{ar?"ملفات القمة":"Summit documents"}</h2>
     {files.map((file,i)=><a key={file.id} data-download-id={file.id} data-agenda={i+2} className={css.file} href={welcomeUrl(file.url,locale)} download target="_blank" rel="noopener noreferrer">
      <FileText size={20}/><span>{file.title[locale]}<small>{file.description[locale]}</small></span><Download size={19}/></a>)}
     {more&&<a href={more} className={css.more}>{ar?"تفاصيل القمة":"Explore the summit"}<ArrowUpRight size={18}/></a>}
    </section>}
   </div>
  </div>
  <dialog ref={dialog} className={css.dialog} aria-label={mapLabel} onClick={e=>{if(e.target===e.currentTarget)dialog.current?.close()}}>
   <div><strong>{mapLabel}</strong><button aria-label={ar?"إغلاق":"Close"} onClick={()=>dialog.current?.close()}><X size={22}/></button></div>
   <section><img src={map} alt={mapLabel}/></section><p>{note}</p>
  </dialog>
 </main>;
}
