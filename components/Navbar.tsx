import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Zap, History, Globe, LogOut, ShieldCheck, Menu, X, Box, Share2, Radar } from 'lucide-react';
import { Language, Translations } from '../translations';

interface NavbarProps {
    resetState: () => void;
    lang: Language;
    toggleLang: () => void;
    isLoggedIn: boolean;
    userApiKey?: string;
    handleLogout: () => void;
    setShowLogin: (show: boolean) => void;
    t: Translations;
    currentView: 'home' | 'history' | 'audit' | 'tags' | 'related-tags';
}

const Navbar: React.FC<NavbarProps> = ({
    resetState,
    lang,
    toggleLang,
    isLoggedIn,
    userApiKey,
    handleLogout,
    setShowLogin,
    t,
    currentView
}) => {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const navigate = useNavigate();

    const handleNavClick = (path: string) => {
        navigate(path);
        resetState();
        setIsMenuOpen(false);
    };

    return (
        <nav className="fixed top-0 left-0 right-0 z-[100] bg-canvas border-b border-line">
            <div className="max-w-6xl mx-auto px-5 sm:px-8">
                <div className="flex items-center justify-between h-20">
                    {/* Logo & Badge */}
                    <div className="flex items-center gap-4">
                        <button type="button" className="flex items-center gap-2.5 text-left" onClick={() => handleNavClick('/')} aria-label="Radar BOE">
                            <Radar className="text-accent" size={30} strokeWidth={1.5} aria-hidden="true" />
                            <div>
                                <span className="block font-editorial text-2xl text-ink leading-none">Radar <span className="text-accent">BOE</span></span>
                                <span className="hidden xl:block mt-1.5 text-xs text-muted">{lang === 'es' ? 'Observatorio ciudadano' : 'Civic observatory'}</span>
                            </div>
                        </button>
                    </div>

                    {/* Desktop Navigation */}
                    <div className="hidden lg:flex items-center gap-1">
                        <button
                            onClick={() => handleNavClick('/')}
                            className={`px-3 py-2 border-b-2 rounded-none text-sm font-medium transition-colors flex items-center gap-2 ${currentView === 'home' ? 'border-accent text-accent' : 'border-transparent text-muted hover:text-accent hover:border-line'}`}
                        >
                            <Zap size={16} />
                            {t.home}
                        </button>
                        <button
                            onClick={() => handleNavClick('/history')}
                            className={`px-3 py-2 border-b-2 rounded-none text-sm font-medium transition-colors flex items-center gap-2 ${currentView === 'history' ? 'border-accent text-accent' : 'border-transparent text-muted hover:text-accent hover:border-line'}`}
                        >
                            <History size={16} />
                            {t.historyMenu}
                        </button>

                        <button
                            onClick={() => handleNavClick('/related-tags')}
                            className={`px-3 py-2 border-b-2 rounded-none text-sm font-medium transition-colors flex items-center gap-2 ${currentView === 'related-tags' ? 'border-accent text-accent' : 'border-transparent text-muted hover:text-accent hover:border-line'}`}
                        >
                            <Share2 size={16} />
                            {t.networkMenu}
                        </button>

                        <button
                            onClick={() => handleNavClick('/privacy')}
                            className="px-3 py-2 border-b-2 border-transparent text-sm font-medium text-muted hover:text-accent hover:border-line transition-all flex items-center gap-2"
                        >
                            <ShieldCheck size={16} />
                            {t.privacyPolicy}
                        </button>
                    </div>

                    {/* Desktop Actions */}
                    <div className="hidden lg:flex items-center gap-3">
                        <button
                            onClick={toggleLang}
                            className="bg-paper border border-line w-10 h-10 rounded-md flex items-center justify-center hover:bg-surface transition-all text-accent"
                            title={lang.toUpperCase()}
                        >
                            <Globe size={18} />
                        </button>

                        {userApiKey && !isLoggedIn && (
                            <div className="bg-success/10 border border-success/30 px-3 py-2 rounded-md flex items-center gap-2 text-xs font-semibold text-success">
                                <Box size={14} />
                                <span>CUSTOM API KEY</span>
                            </div>
                        )}

                        {isLoggedIn || userApiKey ? (
                            <button
                                onClick={handleLogout}
                                className="bg-danger/10 border border-danger/30 px-4 py-2 rounded-md flex items-center gap-2 hover:bg-danger/10 transition-all text-sm font-semibold text-danger"
                            >
                                <LogOut size={16} />
                                <span className="hidden lg:inline">{t.logoutBtn}</span>
                            </button>
                        ) : (
                            <button
                                onClick={() => setShowLogin(true)}
                                className="border border-line hover:border-accent px-3 py-2 rounded-sm flex items-center gap-2 transition-colors text-sm font-medium text-ink"
                            >
                                <ShieldCheck size={16} />
                                {t.loginTitle}
                            </button>
                        )}
                    </div>

                    {/* Mobile menu button */}
                    <div className="lg:hidden flex items-center gap-2">
                        <button
                            onClick={toggleLang}
                            className="bg-paper border border-line w-10 h-10 rounded-md flex items-center justify-center text-accent"
                            aria-label={lang === 'es' ? 'Cambiar idioma' : 'Switch language'}
                        >
                            <span className="text-xs font-semibold">{lang.toUpperCase()}</span>
                        </button>
                        <button
                            onClick={() => setIsMenuOpen(!isMenuOpen)}
                            className="p-2 rounded-md text-muted hover:text-ink hover:bg-surface transition-colors"
                            aria-label={lang === 'es' ? 'Menú de navegación' : 'Navigation menu'}
                            aria-expanded={isMenuOpen}
                        >
                            {isMenuOpen ? <X size={28} /> : <Menu size={28} />}
                        </button>
                    </div>
                </div>
            </div>

            {/* Mobile Menu */}
            {isMenuOpen && (
                <div className="lg:hidden bg-canvas border-b border-line animate-in slide-in-from-top duration-300">
                    <div className="px-4 pt-2 pb-6 space-y-3">
                        <button
                            onClick={() => handleNavClick('/')}
                            className={`w-full p-4 rounded-md text-left font-semibold flex items-center gap-3 ${currentView === 'home' ? 'bg-accent/10 text-accent border border-accent/20' : 'text-muted'}`}
                        >
                            <Zap size={20} />
                            {t.home}
                        </button>
                        <button
                            onClick={() => handleNavClick('/history')}
                            className={`w-full p-4 rounded-md text-left font-semibold flex items-center gap-3 ${currentView === 'history' ? 'bg-accent/10 text-accent border border-accent/20' : 'text-muted'}`}
                        >
                            <History size={20} />
                            {t.historyMenu}
                        </button>

                        <button
                            onClick={() => handleNavClick('/related-tags')}
                            className={`w-full p-4 rounded-md text-left font-semibold flex items-center gap-3 ${currentView === 'related-tags' ? 'bg-accent/10 text-accent border border-accent/20' : 'text-muted'}`}
                        >
                            <Share2 size={20} />
                            {t.networkMenuMobile}
                        </button>

                        <button
                            onClick={() => handleNavClick('/privacy')}
                            className="w-full p-4 rounded-md text-left font-semibold flex items-center gap-3 text-muted"
                        >
                            <ShieldCheck size={20} />
                            {t.privacyPolicy}
                        </button>

                        <div className="pt-4 border-t border-line space-y-3">
                            {userApiKey && !isLoggedIn && (
                                <div className="w-full p-4 rounded-md text-left font-semibold flex items-center gap-3 text-success bg-success/10 border border-success/20">
                                    <Box size={20} />
                                    <span>CUSTOM API KEY ACTIVE</span>
                                </div>
                            )}

                            {isLoggedIn || userApiKey ? (
                                <button
                                    onClick={() => { handleLogout(); setIsMenuOpen(false); }}
                                    className="w-full p-4 rounded-md text-left font-semibold flex items-center gap-3 text-danger bg-danger/10"
                                >
                                    <LogOut size={20} />
                                    {t.logoutBtn}
                                </button>
                            ) : (
                                <button
                                    onClick={() => { setShowLogin(true); setIsMenuOpen(false); }}
                                    className="w-full p-4 rounded-md text-left font-semibold flex items-center gap-3 text-on-accent bg-accent"
                                >
                                    <ShieldCheck size={20} />
                                    {t.loginTitle}
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </nav>
    );
};

export default Navbar;
