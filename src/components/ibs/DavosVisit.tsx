import { Download, MapPin, ArrowUpRight } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { getWelcomePage } from "@/lib/db/welcome-page";
import { welcomeUrl } from "@/data/welcome-page";

// Reuse the two Davos documents, never other campaigns' downloads.
const guideId = "ibs-davos-2027-access";
const agendaId = "a1a959fa-c937-4d4e-9775-928442e1553d";

export async function DavosVisit({locale}: {locale:"ar"|"en"}) {
 const ar = locale === "ar";
 const settings = await getWelcomePage().catch(()=>null);
 if (!settings) return null;
 const files = [guideId,agendaId].map(id => settings.downloads.find(f => f.id === id && f.visible));
 const guide = files[0] && settings.venue.enabled ? settings.venue : null;
 if (!files.some(Boolean)) return null;
 return (
  <section id="visit" className="scroll-mt-24 bg-[#f1f6f7] py-16 lg:py-20">
   <Container>
    <div className="grid items-center gap-10 lg:grid-cols-[1.2fr_1fr]">
     <div>
      <p className="flex items-center gap-2 text-sm font-bold text-teal"><MapPin size={18}/>{ar?"دافوس بلاتس، سويسرا":"Davos Platz, Switzerland"}</p>
      <h2 className="mt-4 text-3xl font-bold leading-tight text-navy-dark lg:text-4xl">{ar?"خطّطوا لزيارة البيت العراقي":"Plan your visit"}</h2>
      {guide && <>
       <p className="mt-5 font-semibold text-navy" dir="ltr" style={{textAlign:ar?"right":"left"}}>{guide.address[locale]}</p>
       <p className="mt-4 leading-8 text-slate">{guide.walk[locale]}</p>
       <details className="my-4 border-y border-line py-3 text-navy">
        <summary className="cursor-pointer py-1 font-bold">{ar?"القطارات والحافلات":"Trains and local buses"}</summary>
        <p className="mt-2 leading-8">{guide.rail[locale]}</p>
        <p className="mt-2 leading-8">{guide.localTransit[locale]}</p>
        {guide.timetableUrl&&<a className="inline-flex min-h-11 items-center gap-2 font-semibold text-teal underline" href={guide.timetableUrl} target="_blank" rel="noopener noreferrer">{ar?"مواعيد القطارات":"Train timetables"}<ArrowUpRight size={16}/></a>}
       </details>
       {guide.directionsUrl&&<a href={guide.directionsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 font-bold text-teal underline underline-offset-4">{ar?"الاتجاهات على خرائط Google":"Directions on Google Maps"}<ArrowUpRight size={16}/></a>}
      </>}
      <div className="mt-5 flex flex-wrap gap-3">
       {files.map(file=>file&&<a key={file.id} href={welcomeUrl(file.url,locale)} download target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-navy px-5 py-3 text-sm font-semibold text-white hover:bg-teal"><Download size={17}/>{file.title[locale]}</a>)}
      </div>
     </div>
     {guide && <figure>
      <a className="block overflow-hidden rounded-2xl border border-line bg-[#f1f2ef]" href={guide.mapUrl} target="_blank" rel="noopener noreferrer"><img src={guide.mapUrl} loading="lazy" className="mx-auto max-h-[460px] w-full object-contain" alt={ar?"تكبير خريطة الوصول إلى البيت العراقي في دافوس":"Enlarge the Iraqi House venue map"}/></a>
      <figcaption className="mt-3 text-sm leading-6 text-slate">{guide.mapNote[locale]}</figcaption>
     </figure>}
    </div>
   </Container>
  </section>
 );
}
