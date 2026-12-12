'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  Heart, 
  Search, 
  Menu, 
  X, 
  ChevronRight,
  MessageCircle
} from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { LEGAL } from '@/lib/legal';
import FlameIcon from '@/components/ui/FlameIcon';

export default function Header() {
  const { 
    cart, 
    setIsCartOpen, 
    wishlist, 
    setIsSearchOpen,
    setIsJackpotOpen,
    products,
  } = useStore();

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [openSection, setOpenSection] = useState<'product' | null>(null);

  const pathname = usePathname();
  const [isScrolled, setIsScrolled] = useState(false);

  // Homepage: transparent over the landing hero, then solid white once scrolled past it
  const isTransparent = pathname === '/' && !isScrolled;

  useEffect(() => {
    const HEADER_HEIGHT = 65;
    const onScroll = () => {
      if (pathname !== '/') {
        setIsScrolled(true);
        return;
      }
      const hero = document.querySelector<HTMLElement>('.matchbox-hero');
      if (hero) {
        setIsScrolled(hero.getBoundingClientRect().bottom <= HEADER_HEIGHT);
      } else {
        setIsScrolled(window.scrollY >= window.innerHeight - HEADER_HEIGHT);
      }
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [pathname]);
  // Transparent over hero: white logo text & icons; scrolled white header: dark ink
  const headerTextColor = isTransparent ? '#FFFFFF' : '#111111';
  const badgeBgColor = isTransparent ? '#FFFFFF' : 'var(--color-accent)';
  const badgeTextColor = '#111111';

  const cartItemCount = cart.reduce((total, item) => total + item.quantity, 0);


  // While the drawer is open: lock page scroll and close on Escape
  useEffect(() => {
    if (!isMenuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setIsMenuOpen(false);
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [isMenuOpen]);

  const toggleSection = (section: 'product') =>
    setOpenSection((current) => (current === section ? null : section));


  return (
    <>
      {/* 2. Main Navigation Header (65px height) */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 900,
          height: '65px',
          marginBottom: pathname === '/' ? '-65px' : 0,
          backgroundColor: isTransparent ? 'transparent' : 'rgba(255, 255, 255, 0.96)',
          backdropFilter: isTransparent ? 'none' : 'blur(10px)',
          borderBottom: isTransparent ? '1px solid transparent' : '1px solid var(--border-subtle)',
          boxShadow: 'none',
          transition: 'background-color 0.3s cubic-bezier(0.16, 1, 0.3, 1), color 0.3s cubic-bezier(0.16, 1, 0.3, 1), border-color 0.3s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
          color: headerTextColor
        }}
      >
        <div
          className="container"
          style={{
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            position: 'relative'
          }}
        >
          {/* Left: menu button opens the side drawer + Jackpot slot machine trigger */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', height: '100%', flex: 1 }}>
            <button
              onClick={() => {
                setOpenSection(null);
                setIsMenuOpen(true);
              }}
              style={{ color: headerTextColor }}
              className="menu-btn header-icon-btn"
              aria-label="Open menu"
              aria-expanded={isMenuOpen}
              aria-controls="nav-drawer"
            >
              <Menu size={22} color={headerTextColor} />
            </button>

            <button
              type="button"
              onClick={() => setIsJackpotOpen(true)}
              className={`header-jackpot-btn ${isTransparent ? 'is-transparent' : ''}`}
              aria-label="Open 777 Slot Machine"
            >
              <span className="header-jackpot-label">777</span>
            </button>
          </div>

          {/* Center: Brand Logo */}
          <div
            style={{
              position: 'absolute',
              left: '50%',
              transform: 'translateX(-50%)',
              textAlign: 'center'
            }}
          >
            <Link 
              href="/" 
              style={{ 
                display: 'inline-block',
                textDecoration: 'none'
              }}
            >
              <img
                src={isTransparent ? '/images/logo-white.png' : '/images/logo.png'}
                alt="Chikchik"
                className="header-logo-img"
                width={1214}
                height={483}
                style={{ display: 'block', height: '54px', width: 'auto' }}
              />
            </Link>
          </div>

          {/* Right: Search, Wishlist, Cart */}
          <div className="header-icons" style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
            <button
              onClick={() => setIsSearchOpen(true)}
              className="header-icon-btn"
              style={{ color: headerTextColor }}
              aria-label="Search Catalog"
            >
              <Search size={19} strokeWidth={1.7} />
            </button>

            <Link
              href="/wishlist"
              className="header-icon-desktop header-icon-btn"
              style={{ color: headerTextColor }}
              aria-label="Wishlist"
            >
              <Heart size={19} strokeWidth={1.7} />
              {wishlist.length > 0 && (
                <span
                  style={{
                    position: 'absolute',
                    top: '2px',
                    right: '2px',
                    minWidth: '16px',
                    height: '16px',
                    padding: '0 4px',
                    borderRadius: 'var(--radius-full)',
                    backgroundColor: badgeBgColor,
                    color: badgeTextColor,
                    fontSize: '0.65rem',
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: 'var(--font-heading-family)'
                  }}
                >
                  {wishlist.length}
                </span>
              )}
            </Link>

            {/* Cart Button with Flame icon and Badge */}
            <button
              onClick={() => setIsCartOpen(true)}
              className="header-icon-btn"
              style={{ color: headerTextColor }}
              aria-label="Shopping Cart"
            >
              <FlameIcon count={cartItemCount} size={20} strokeWidth={1.7} color={isTransparent ? '#FFFFFF' : undefined} />
              {cartItemCount > 0 && (
                <span
                  style={{
                    position: 'absolute',
                    top: '2px',
                    right: '2px',
                    minWidth: '16px',
                    height: '16px',
                    padding: '0 4px',
                    borderRadius: 'var(--radius-full)',
                    backgroundColor: badgeBgColor,
                    color: badgeTextColor,
                    fontSize: '0.65rem',
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: 'var(--font-heading-family)'
                  }}
                >
                  {cartItemCount}
                </span>
              )}
            </button>
          </div>
        </div>

      </header>

      {/* Side Navigation Drawer */}
      {isMenuOpen && (
        <>
          <div className="nav-drawer-backdrop" onClick={() => setIsMenuOpen(false)} />
          {/* Following any link closes the drawer */}
          <nav
            id="nav-drawer"
            className="nav-drawer"
            aria-label="Main menu"
            onClick={(e) => (e.target as HTMLElement).closest('a') && setIsMenuOpen(false)}
          >
            <button className="nav-drawer-close" onClick={() => setIsMenuOpen(false)} aria-label="Close menu">
              <X size={22} />
            </button>

            <Link href="/shop" className="nav-drawer-row">Everything on the Table</Link>

            <button className="nav-drawer-row" aria-expanded={openSection === 'product'} onClick={() => toggleSection('product')}>
              Pick by Lighter <ChevronRight size={20} />
            </button>
            {openSection === 'product' && (
              <div className="nav-drawer-sub">
                {products.map((p) => (
                  <Link key={p.id} href={`/product/${p.slug}`}>
                    {p.images[0] && <img src={p.images[0]} alt="" width={40} height={40} loading="lazy" />}
                    {p.title}
                  </Link>
                ))}
              </div>
            )}

            <Link href="/wishlist" className="nav-drawer-row">
              Saved Picks{wishlist.length > 0 ? ` (${wishlist.length})` : ''}
            </Link>

            <button
              type="button"
              className="nav-drawer-row nav-drawer-jackpot"
              onClick={() => {
                setIsMenuOpen(false);
                setIsJackpotOpen(true);
              }}
            >
              <span>777</span>
              <span className="nav-drawer-jackpot-pill">Spin &amp; Win</span>
            </button>

            <Link href="/pages/about-us" className="nav-drawer-row">Who&apos;s Behind the Stall?</Link>

            <a href={`https://wa.me/${LEGAL.whatsapp.replace(/\D/g, '')}`} className="nav-drawer-whatsapp">
              <MessageCircle size={18} strokeWidth={1.7} /> Ping Me on WhatsApp
            </a>
          </nav>
        </>
      )}
    </>
  );
}
