import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { STORAGE_KEYS } from '../constants';
import { Translations } from '../translations';

interface CookieConsentProps {
  t: Translations;
  editorial?: boolean;
}

const CookieConsent: React.FC<CookieConsentProps> = ({ t, editorial = false }) => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const consent = localStorage.getItem(STORAGE_KEYS.COOKIE_CONSENT);
    if (consent === null) {
      setIsVisible(true);
    }
  }, []);

  const handleAccept = () => {
    localStorage.setItem(STORAGE_KEYS.COOKIE_CONSENT, 'true');
    setIsVisible(false);
  };

  const handleReject = () => {
    localStorage.setItem(STORAGE_KEYS.COOKIE_CONSENT, 'false');
    setIsVisible(false);
  };

  if (!isVisible) return null;

  return (
    <div className={editorial ? "home-consent" : "fixed bottom-0 left-0 right-0 z-[200] p-4 animate-in slide-in-from-bottom duration-500"}>
      <div className={editorial ? "home-shell home-consent-layout" : "max-w-4xl mx-auto bg-paper border border-line p-6 rounded-md flex flex-col md:flex-row items-center justify-between gap-6"}>
        <div className={editorial ? "home-consent-copy" : "space-y-2 text-center md:text-left"}>
            <h3 className={editorial ? undefined : "text-lg font-bold text-ink"}>{t.cookieTitle}</h3>
            <p className={editorial ? undefined : "text-muted text-sm"}>{t.cookieText}</p>
            <Link to="/privacy" className={editorial ? undefined : "text-accent text-xs hover:underline mt-1 inline-block"}>
                {t.privacyPolicy}
            </Link>
        </div>
        <div className={editorial ? "home-consent-actions" : "flex items-center gap-3 w-full md:w-auto"}>
            <button
                onClick={handleReject}
                className={editorial ? "home-button" : "flex-1 md:flex-none px-6 py-3 rounded-md bg-surface hover:bg-line text-ink font-bold transition-all border border-line"}
            >
                {t.cookieReject}
            </button>
            <button
                onClick={handleAccept}
                className={editorial ? "home-button home-button-primary" : "flex-1 md:flex-none px-6 py-3 rounded-md bg-accent hover:bg-accent-strong text-on-accent font-bold transition-all"}
            >
                {t.cookieAccept}
            </button>
        </div>
      </div>
    </div>
  );
};

export default CookieConsent;
