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
      <div className={editorial ? "home-shell home-consent-layout" : "max-w-4xl mx-auto bg-slate-900/90 backdrop-blur-xl border border-slate-700 p-6 rounded-2xl shadow-2xl flex flex-col md:flex-row items-center justify-between gap-6"}>
        <div className={editorial ? "home-consent-copy" : "space-y-2 text-center md:text-left"}>
            <h3 className={editorial ? undefined : "text-lg font-bold text-white"}>{t.cookieTitle}</h3>
            <p className={editorial ? undefined : "text-slate-400 text-sm"}>{t.cookieText}</p>
            <Link to="/privacy" className={editorial ? undefined : "text-blue-400 text-xs hover:underline mt-1 inline-block"}>
                {t.privacyPolicy}
            </Link>
        </div>
        <div className={editorial ? "home-consent-actions" : "flex items-center gap-3 w-full md:w-auto"}>
            <button
                onClick={handleReject}
                className={editorial ? "home-button" : "flex-1 md:flex-none px-6 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold transition-all border border-slate-700"}
            >
                {t.cookieReject}
            </button>
            <button
                onClick={handleAccept}
                className={editorial ? "home-button home-button-primary" : "flex-1 md:flex-none px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold transition-all shadow-lg shadow-blue-900/20"}
            >
                {t.cookieAccept}
            </button>
        </div>
      </div>
    </div>
  );
};

export default CookieConsent;
