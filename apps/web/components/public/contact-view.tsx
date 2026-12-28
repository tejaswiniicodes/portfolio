import { Mail, MapPin, Phone } from "lucide-react";
import type { ContentData } from "@portfolio/shared";
import { ContactForm, CopyEmail } from "./contact-form";
import { PageHeading, phoneDisplay, ResumeLink, SocialLinks } from "./ui";
import { ContentNotice } from "./content-views";
import { PressAnchor } from "./press-feedback";

const fallbackEmail = "tejaswinii.work@gmail.com";
export function ContactView({ contact, resume, unavailable }: { contact?: ContentData["contact"]; resume: boolean; unavailable: boolean }) {
  return <>
    <PageHeading eyebrow="Let’s connect" title={contact?.title || "Contact"} description={contact?.summary} />
    <section className="site-wrap public-section contact-layout">
      {contact ? <div className="contact-rail">
        <div className="panel"><Mail size={21} className="accent-icon" aria-hidden="true" /><div><h2>Email</h2><a href={"mailto:" + contact.email}>{contact.email}</a><CopyEmail email={contact.email} /></div></div>
        {contact.phone && <div className="panel"><Phone size={21} className="accent-icon" aria-hidden="true" /><div><h2>Phone</h2><a href={"tel:" + contact.phone}>{phoneDisplay(contact.phone)}</a></div></div>}
        {contact.location && <div className="panel"><MapPin size={21} className="accent-icon" aria-hidden="true" /><div><h2>Location</h2><p>{contact.location}</p></div></div>}
        {contact.availability && <p className="status-chip">{contact.availability}</p>}
        <div className="action-row"><SocialLinks contact={contact} />{resume && <ResumeLink />}</div>
      </div> : <div className="contact-rail">
        <ContentNotice unavailable={unavailable} entity="contact information" />
        {unavailable && <PressAnchor className="button" href={"mailto:" + fallbackEmail}><Mail size={17} aria-hidden="true" /> Open Email Composer</PressAnchor>}
      </div>}
      {(contact || unavailable) && <ContactForm email={contact?.email ?? fallbackEmail} unavailable={unavailable} />}
    </section>
  </>;
}
