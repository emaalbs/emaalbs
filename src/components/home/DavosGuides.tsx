"use client";

import { useId, useRef } from "react";
import { BookOpen, ChevronRight, Download, MapPinned, Users, X } from "lucide-react";
import type { WelcomeDownload } from "@/data/welcome-page";
import styles from "./DavosGuides.module.css";

type Locale = "ar" | "en";

export function DavosGuides({ downloads, locale }: { downloads: WelcomeDownload[]; locale: Locale }) {
 const popup = useRef<HTMLDialogElement>(null);
 const heading = useId();
 const files = downloads.filter(file => file.visible && file.inDavosGuide && (file.url.ar || file.url.en));
 if (!files.length) return null;

 const ar = locale === "ar";
 const languages: Locale[] = ar ? ["ar", "en"] : ["en", "ar"];
 const title = ar ? "استعدّ لدافوس" : "Prepare for Davos";
 const subtitle = ar ? "دليلك إلى قمة الأعمال العراقية في دافوس 2027" : "Your Guide to IBS: Davos 2027";

 return (
  <div className={styles.guides}>
   <button className={styles.trigger} type="button" data-davos-guides aria-haspopup="dialog"
    onClick={() => popup.current?.showModal()}>
    <BookOpen size={27} strokeWidth={1.7} aria-hidden="true"/>
    <span className={styles.label}><strong>{title}{ar ? "" : ":"}</strong>{" "}<span>{subtitle}</span></span>
    <span className={styles.arrow}><ChevronRight size={21} aria-hidden="true"/></span>
   </button>
   <dialog ref={popup} className={styles.panel} aria-labelledby={heading} data-guide-dialog
    onClick={event => { if (event.target === event.currentTarget) popup.current?.close(); }}>
    <div>
     <div className={styles.banner}>
      <button className={styles.close} type="button" aria-label={ar ? "إغلاق" : "Close"} onClick={() => popup.current?.close()}>
       <X size={20} aria-hidden="true"/>
      </button>
      <h2 id={heading}>{title}</h2>
      <p>{subtitle}</p>
     </div>
     <div className={styles.list}>
      {files.map(file => {
       const Icon = file.id === "davos-visitor-2027" ? MapPinned : file.id === "davos-participant-2027" ? Users : BookOpen;
       return <section key={file.id} className={styles.entry} data-guide-id={file.id}>
        <span className={styles.icon}><Icon size={23} aria-hidden="true"/></span>
        <div>
         <h3>{file.title[locale]}</h3>
         {file.description[locale] && <p>{file.description[locale]}</p>}
        </div>
        <div className={styles.links}>
         {languages.map(lang => {
          const href = file.url[lang];
          if (!href) return null;
          const label = lang === "ar" ? "العربية" : "English";
          const name = file.id === "davos-participant-2027" ? "IBS-Davos-2027-Participants" :
           file.id === "davos-visitor-2027" ? "IBS-Davos-2027-Visitors" : file.id;
          return <a key={lang} href={href} hrefLang={lang} data-guide-lang={lang}
           download={name + "-" + lang.toUpperCase() + ".pdf"}
           aria-label={(ar ? "تحميل " : "Download ") + file.title[locale] + " — " + label + " PDF"}>
           <Download size={16} aria-hidden="true"/><span lang={lang}>{label}</span><small>PDF</small>
          </a>;
         })}
        </div>
       </section>;
      })}
     </div>
    </div>
   </dialog>
  </div>
 );
}
