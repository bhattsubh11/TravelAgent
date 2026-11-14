import { useEffect, useState } from 'react';
import { ArrowUpRight, Heart, Menu, X } from 'lucide-react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { Button } from '@/shared/ui/button';
export function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  useEffect(() => {
    if (location.hash) {
      document.getElementById(location.hash.slice(1))?.scrollIntoView();
    } else {
      window.scrollTo(0, 0);
      document.getElementById('main-content')?.focus({ preventScroll: true });
    }
  }, [location.pathname, location.hash]);
  return (
    <>
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <header className="site-header">
        <Link to="/" aria-label="CoupleTravel AI home" className="brand">
          <span className="brand-symbol">
            <Heart size={23} strokeWidth={1.4} />
            <span />
          </span>
          <span>
            coupletravel<span className="brand-ai">AI</span>
          </span>
        </Link>
        <nav aria-label="Main navigation" className="desktop-nav">
          <Link to="/#destinations">Discover</Link>
          <Link to="/#how-it-works">How it works</Link>
          <a href="/#about">Our philosophy</a>
        </nav>
        <Button variant="outline" size="sm" asChild className="header-cta">
          <Link to="/#plan">
            Plan an escape <ArrowUpRight />
          </Link>
        </Button>
        <button
          className="mobile-menu-button"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? <X /> : <Menu />}
        </button>
        {menuOpen && (
          <nav id="mobile-navigation" aria-label="Mobile navigation" className="mobile-nav">
            <Link to="/#destinations" onClick={() => setMenuOpen(false)}>
              Discover
            </Link>
            <Link to="/#how-it-works" onClick={() => setMenuOpen(false)}>
              How it works
            </Link>
            <Link to="/#plan" onClick={() => setMenuOpen(false)}>
              Plan an escape
            </Link>
          </nav>
        )}
      </header>
      <main id="main-content" tabIndex={-1}>
        <Outlet />
      </main>
      <footer id="about" className="site-footer">
        <div>
          <Link to="/" className="brand">
            <Heart size={19} strokeWidth={1.4} />
            coupletravel<span className="brand-ai">AI</span>
          </Link>
          <p>Thoughtful escapes. Meaningful moments. Together.</p>
        </div>
        <div className="footer-note">
          <span>Made for your next chapter.</span>
          <p>Frontend preview · No live travel research</p>
          <p>Hero image supplied by the project owner.</p>
        </div>
      </footer>
    </>
  );
}
