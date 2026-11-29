import React, { useEffect, useRef, useState } from "react";
import { ChevronDown, Copy, Link2, Linkedin, Mail, MessageCircle, Send, Share2 } from "lucide-react";
import { copyText, shortenText } from "../services/sharing";
import { translations, type Language } from "../translations";

interface Props {
  label: string;
  title: string;
  text: string;
  url: string;
  lang: Language;
  xText?: string;
  editorial?: boolean;
}

export default function SharePanel({ label, title, text, url, lang, xText, editorial = false }: Props) {
  const t = translations[lang];
  const actionClass = editorial ? "home-button" : "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-800/70 px-3 py-2 text-sm font-semibold text-slate-100 transition-colors hover:bg-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-400";
  const [feedback, setFeedback] = useState<{ url: string; message: string; manual?: string }>();
  const manualField = useRef<HTMLTextAreaElement>(null);
  const currentFeedback = feedback?.url === url ? feedback : undefined;
  const manual = currentFeedback?.manual;
  const message = `${text}\n\n${url}`;
  const encodedUrl = encodeURIComponent(url);
  const socialLinks = [
    { label: t.shareWhatsApp, icon: MessageCircle, href: `https://wa.me/?text=${encodeURIComponent(message)}` },
    { label: t.shareTelegram, icon: Send, href: `https://t.me/share/url?url=${encodedUrl}&text=${encodeURIComponent(text)}` },
    { label: t.shareLinkedIn, icon: Linkedin, href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}` },
    // Leave room for the link even when characters have double weight on X.
    { label: "X", href: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodeURIComponent(shortenText(xText?.trim() || text, 125))}` },
  ];

  useEffect(() => {
    if (manual) {
      manualField.current?.focus();
      manualField.current?.select();
    }
  }, [manual]);

  const handleCopy = async (value: string, confirmation: string) => {
    setFeedback(undefined);
    if (await copyText(value)) setFeedback({ url, message: confirmation });
    else setFeedback({ url, message: t.shareCopyManually, manual: value });
  };

  const handleNativeShare = async () => {
    setFeedback(undefined);
    try {
      await navigator.share({ title, text, url });
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError")) {
        setFeedback({ url, message: t.shareNativeError });
      }
    }
  };

  return (
    <details className={editorial ? "home-share group" : "group rounded-xl border border-slate-800 bg-slate-900/70 text-left"}>
      <summary className={editorial ? "home-text-action" : "flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-blue-300 hover:bg-slate-800/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-400 [&::-webkit-details-marker]:hidden"}>
        <Share2 size={16} aria-hidden="true" />
        {label}
        <ChevronDown size={16} className="ml-auto group-open:rotate-180" aria-hidden="true" />
      </summary>
      <div className={editorial ? "home-share-body space-y-3" : "space-y-3 border-t border-slate-800 px-4 py-4"}>
        <p className={editorial ? "whitespace-pre-line text-sm leading-relaxed" : "whitespace-pre-line text-sm leading-relaxed text-slate-300"}>{text}</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={actionClass} onClick={() => handleCopy(url, t.linkCopied)}>
            <Link2 size={16} aria-hidden="true" /> {t.copyDirectLink}
          </button>
          <button type="button" className={actionClass} onClick={() => handleCopy(message, t.shareMessageCopied)}>
            <Copy size={16} aria-hidden="true" /> {t.copyShareMessage}
          </button>
          {socialLinks.map(({ label, icon: Icon, href }) => (
            <a key={label} className={actionClass} href={href} target="_blank" rel="noopener noreferrer">
              {Icon && <Icon size={16} aria-hidden="true" />} {label}
            </a>
          ))}
          <a className={actionClass} href={`mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(message.replace(/\n/g, "\r\n"))}`}>
            <Mail size={16} aria-hidden="true" /> {t.shareEmail}
          </a>
          {typeof navigator.share === "function" && (
            <button type="button" className={actionClass} onClick={handleNativeShare}>
              <Share2 size={16} aria-hidden="true" /> {t.shareNative}
            </button>
          )}
        </div>
        <p role="status" className={currentFeedback ? (editorial ? "text-sm" : "text-sm text-slate-300") : "sr-only"}>{currentFeedback?.message}</p>
        {manual && (
          <textarea ref={manualField} readOnly value={manual} rows={3} aria-label={t.shareCopyManually}
            className={editorial ? "w-full text-sm" : "w-full rounded-lg border border-slate-700 bg-slate-950 p-2 text-sm text-white"} />
        )}
      </div>
    </details>
  );
}
