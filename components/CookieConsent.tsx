import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { STORAGE_KEYS } from '../constants';
import { Translations } from '../translations';

interface CookieConsentProps {
  t: Translations;
}

const CookieConsent: React.FC<CookieConsentProps> = ({ t }) => {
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
    <div className="fixed bottom-0 left-0 right-0 z-[200] p-4 animate-in slide-in-from-bottom duration-500">
      <div className="max-w-4xl mx-auto bg-paper border border-line p-6 rounded-md flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-2 text-center md:text-left">
            <h3 className="text-lg font-semibold text-ink">{t.cookieTitle}</h3>
            <p className="text-muted text-sm">{t.cookieText}</p>
            <Link to="/privacy" className="text-accent text-xs hover:underline mt-1 inline-block">
                {t.privacyPolicy}
            </Link>
        </div>
        <div className="flex items-center gap-3 w-full md:w-auto">
            <button
                onClick={handleReject}
                className="flex-1 md:flex-none px-6 py-3 rounded-md bg-surface hover:bg-line text-ink font-semibold transition-all border border-line"
            >
                {t.cookieReject}
            </button>
            <button
                onClick={handleAccept}
                className="flex-1 md:flex-none px-6 py-3 rounded-md bg-accent hover:bg-accent-strong text-on-accent font-semibold transition-all"
            >
                {t.cookieAccept}
            </button>
        </div>
      </div>
    </div>
  );
};

export default CookieConsent;
