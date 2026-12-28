"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Copy, Mail, Send } from "lucide-react";
import { contactMessageSchema } from "@portfolio/shared";
import { isPagesExport } from "@/lib/public-paths";
import type { z } from "zod";
import { PressButton } from "./press-feedback";

export function CopyEmail({ email }: { email: string }) {
  const [status, setStatus] = useState("");
  return <span className="copy-email">
    <PressButton type="button" className="button button-small" onClick={async () => {
      try {
        await navigator.clipboard.writeText(email);
        setStatus("Email copied.");
      } catch {
        setStatus("Clipboard unavailable. Select the email address to copy it.");
      }
    }}><Copy size={14} aria-hidden="true" /> Copy email</PressButton>
    <span className="copy-status" role="status">{status}</span>
  </span>;
}

type ContactInput = z.input<typeof contactMessageSchema>;
const initial = { name: "", email: "", subject: "", message: "", website: "" };

export function ContactForm({ email, unavailable = false }: { email: string; unavailable?: boolean }) {
  const [success, setSuccess] = useState(false);
  const [fallback, setFallback] = useState(unavailable);
  const [failure, setFailure] = useState("");
  const { register, getValues, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<ContactInput>({
    resolver: zodResolver(contactMessageSchema), defaultValues: initial,
  });
  async function send(values: ContactInput) {
    setFailure("");
    setSuccess(false);
    if (isPagesExport) {
      composeEmail();
      return;
    }
    let response: Response;
    try {
      response = await fetch("/api/v1/public/contact", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values),
        signal: AbortSignal.timeout(12000),
      });
    } catch {
      setFallback(true);
      setFailure("The contact form could not connect. You can open an email draft below.");
      return;
    }
    if (!response.ok) {
      const payload = await response.json().catch(() => null) as { error?: { message?: string } } | null;
      setFallback(response.status >= 500);
      setFailure(payload?.error?.message ?? "Your message could not be saved. Try again.");
      return;
    }
    const result = await response.json().catch(() => null);
    if (response.status !== 201 || result?.received !== true) {
      setFallback(true);
      setFailure("Receipt could not be confirmed. You can open an email draft below.");
      return;
    }
    reset();
    setFallback(false);
    setSuccess(true);
  }

  function composeEmail() {
    const values = getValues();
    const subject = values.subject || "Portfolio enquiry";
    const body = [values.message, values.name, values.email].filter(Boolean).join("\n\n");
    const link = document.createElement("a");
    link.href = "mailto:" + email + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
    link.click();
  }
  return <form className="contact-form" noValidate onSubmit={handleSubmit(send)}>
    <div className="contact-field-grid">
      <div className="contact-field"><label htmlFor="contact-name">Name</label><input id="contact-name" placeholder="Your name" autoComplete="name" maxLength={100} required aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? "contact-name-error" : undefined} {...register("name")} />
        {errors.name && <span id="contact-name-error" className="field-error">{errors.name.message}</span>}</div>
      <div className="contact-field"><label htmlFor="contact-email">Email</label><input id="contact-email" type="email" placeholder="you@domain.com" autoComplete="email" maxLength={254} required aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? "contact-email-error" : undefined} {...register("email")} />
        {errors.email && <span id="contact-email-error" className="field-error">{errors.email.message}</span>}</div>
    </div>
    <div className="contact-field"><label htmlFor="contact-subject">Subject</label><input id="contact-subject" placeholder="What’s on your mind?" maxLength={140} required aria-invalid={Boolean(errors.subject)} aria-describedby={errors.subject ? "contact-subject-error" : undefined} {...register("subject")} />
      {errors.subject && <span id="contact-subject-error" className="field-error">{errors.subject.message}</span>}</div>
    <div className="contact-field"><label htmlFor="contact-message">Message</label><textarea id="contact-message" placeholder="Tell me a little about it…" rows={5} maxLength={3000} required aria-invalid={Boolean(errors.message)} aria-describedby={errors.message ? "contact-message-error" : undefined} {...register("message")} />
      {errors.message && <span id="contact-message-error" className="field-error">{errors.message.message}</span>}</div>
    <div className="honeypot" aria-hidden="true"><label>Website<input tabIndex={-1} autoComplete="off" {...register("website")} /></label></div>
    <div className="action-row">
      <PressButton className="button button-primary" type="submit" disabled={isSubmitting}>
        <Send size={16} aria-hidden="true" /> {isPagesExport ? "Open Email Composer" : isSubmitting ? "Sending…" : "Send Message"}
      </PressButton>
      {!isPagesExport && fallback && <PressButton type="button" className="button" onClick={composeEmail}><Mail size={16} aria-hidden="true" /> Open Email Composer</PressButton>}
    </div>
    {isPagesExport && <p className="muted">Review and send your message in your email app.</p>}
    {unavailable && !failure && !success && <p className="muted">The contact service is unavailable. The email composer opens a draft in your mail app.</p>}
    {failure && <p className="field-error" role="alert">{failure}</p>}
    {success && <p className="form-success" role="status">Message received. Thank you for reaching out.</p>}
  </form>;
}
