import React from 'react';
import { Shield, Lock, Eye, Database, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Translations } from '../translations';
import SEO from './SEO';

interface PrivacyPolicyProps {
  t: Translations;
}

const PrivacyPolicy: React.FC<PrivacyPolicyProps> = ({ t }) => {
  const navigate = useNavigate();

  return (
    <div className="max-w-4xl mx-auto py-12 px-4 animate-in fade-in duration-500">
      <SEO
        title={t.privacyTitle}
        description="Política de privacidad, cookies y tratamiento de datos de Radar BOE."
        canonicalPath="/privacy"
      />
      <button
        onClick={() => navigate(-1)}
        className="mb-8 flex items-center gap-2 text-muted hover:text-ink transition-colors group"
      >
        <ArrowLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
        {t.backToHome}
      </button>

      <div className="bg-paper border border-line rounded-md p-8 md:p-12">
        <div className="flex items-center gap-4 mb-8">
          <div className="w-16 h-16 bg-accent/10 rounded-md border border-accent/20 flex items-center justify-center text-accent">
            <Shield size={32} />
          </div>
          <h1 className="text-3xl md:text-4xl font-semibold text-ink">{t.privacyTitle}</h1>
        </div>

        <p className="text-muted text-lg mb-12 leading-relaxed">
          {t.privacyIntro}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="space-y-4 p-6 rounded-md bg-canvas border border-line">
            <div className="flex items-center gap-3 text-accent mb-2">
              <Eye size={24} />
              <h2 className="text-xl font-semibold">{t.cookieTitle}</h2>
            </div>
            <p className="text-muted text-sm leading-relaxed">
              {t.privacyCookies}
            </p>
          </div>

          <div className="space-y-4 p-6 rounded-md bg-canvas border border-line">
            <div className="flex items-center gap-3 text-success mb-2">
              <Database size={24} />
              <h2 className="text-xl font-semibold">{t.privacyPersonalDataTitle}</h2>
            </div>
            <p className="text-muted text-sm leading-relaxed">
              {t.privacyData}
            </p>
          </div>

          <div className="space-y-4 p-6 rounded-md bg-canvas border border-line md:col-span-2">
            <div className="flex items-center gap-3 text-accent mb-2">
              <Lock size={24} />
              <h2 className="text-xl font-semibold">{t.privacyRightsTitle}</h2>
            </div>
            <p className="text-muted text-sm leading-relaxed">
              {t.privacyRights}
            </p>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-line text-muted text-xs text-center">
          {t.privacyLastUpdated}
        </div>
      </div>
    </div>
  );
};

export default PrivacyPolicy;
