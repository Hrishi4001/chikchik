'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LayoutDashboard, ShoppingBag, Package, CreditCard, BarChart3, Users, ExternalLink, LogOut, Star, Palette, ShoppingCart, Layers } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { DateRangeFilter, DateRangeProvider } from '@/components/admin/DateRangeFilter';
import AdminPwa, { unregisterAdminPwa } from '@/components/admin/AdminPwa';
import styles from './admin.module.css';

const NAV = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/orders', label: 'Orders', icon: ShoppingBag },
  { href: '/admin/preorders', label: 'Pre-orders', icon: Layers },
  { href: '/admin/abandoned', label: 'Abandoned Carts', icon: ShoppingCart },
  { href: '/admin/products', label: 'Products', icon: Package },
  { href: '/admin/payments', label: 'Payments', icon: CreditCard },
  { href: '/admin/reviews', label: 'Reviews', icon: Star },
  { href: '/admin/custom-designs', label: 'Custom Designs', icon: Palette },
  { href: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
  { href: '/admin/visitors', label: 'Visitors', icon: Users }
];

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { orders, hydrated, syncAdminOrders } = useStore();
  const [customDesignsCount, setCustomDesignsCount] = useState(0);
  const isLogin = pathname === '/admin/login';

  // Orders & custom designs live on the server; refresh them whenever staff open or return to the admin
  useEffect(() => {
    if (!hydrated || isLogin) return;
    const syncCustomDesignsCount = () => {
      fetch('/api/admin/custom-designs', { cache: 'no-store' })
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { ideas?: unknown[] } | null) => {
          if (Array.isArray(data?.ideas)) setCustomDesignsCount(data.ideas.length);
        })
        .catch(() => {});
    };
    syncAdminOrders();
    syncCustomDesignsCount();
    const onFocus = () => {
      syncAdminOrders();
      syncCustomDesignsCount();
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, isLogin, pathname]);

  const toFulfil = orders.filter((o) => o.fulfillmentStatus === 'Processing' && (o.paymentStatus === 'Paid' || o.paymentMethod === 'COD')).length;

  if (isLogin) {
    return (
      <div className={`${styles.shell} ${styles.loginShell}`}>
        <AdminPwa />
        {children}
      </div>
    );
  }

  const logout = async () => {
    await unregisterAdminPwa();
    await fetch('/api/admin/logout', { method: 'POST' });
    router.replace('/admin/login');
    router.refresh();
  };

  const isActive = (href: string) => (href === '/admin' ? pathname === href : pathname.startsWith(href));

  const links = NAV.map(({ href, label, icon: Icon }) => (
    <Link key={href} href={href} className={`${styles.navLink} ${isActive(href) ? styles.navActive : ''}`} aria-current={isActive(href) ? 'page' : undefined}>
      <Icon size={15} strokeWidth={1.75} />
      <span>{label}</span>
      {href === '/admin/orders' && toFulfil > 0 && <span className={styles.navBadge}>{toFulfil}</span>}
      {href === '/admin/custom-designs' && customDesignsCount > 0 && <span className={styles.navBadge}>{customDesignsCount}</span>}
    </Link>
  ));

  const isDetailRoute =
    /^\/admin\/orders\/[^/]+/.test(pathname) ||
    /^\/admin\/products\/[^/]+/.test(pathname);

  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar}>
        <div className={styles.brand}>
          <span className={styles.brandMark} aria-hidden="true">C</span>
          <div>
            <strong>Chikchik</strong>
            <span>Admin</span>
          </div>
        </div>
        <nav aria-label="Admin">{links}</nav>
        <div className={styles.sidebarFooter}>
          <Link href="/" className={styles.navLink}>
            <ExternalLink size={15} strokeWidth={1.75} />
            <span>View storefront</span>
          </Link>
          <button type="button" onClick={logout} className={styles.navLink} style={{ width: '100%', background: 'none', border: 'none', cursor: 'pointer', font: 'inherit' }}>
            <LogOut size={15} strokeWidth={1.75} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>
      <header className={styles.mobileHeader}>
        <div className={styles.brand}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/admin-pwa/icon-192.png" alt="" className={styles.brandLogo} width={24} height={24} />
          <div>
            <strong>Chikchik</strong>
            <span>Admin</span>
          </div>
        </div>
        <div className={styles.mobileHeaderActions}>
          <Link href="/" className={styles.mobileIconBtn} aria-label="View storefront" title="View storefront">
            <ExternalLink size={16} strokeWidth={1.75} />
          </Link>
          <button type="button" onClick={logout} className={styles.mobileIconBtn} aria-label="Sign out" title="Sign out">
            <LogOut size={16} strokeWidth={1.75} />
          </button>
        </div>
      </header>
      <nav className={styles.mobileNav} aria-label="Admin">
        {links}
      </nav>
      <main className={styles.main}>
        {hydrated ? (
          <DateRangeProvider>
            <AdminPwa />
            {!isDetailRoute && (
              <div className={styles.globalFilterBar}>
                <span className={styles.globalFilterLabel}>Date range</span>
                <DateRangeFilter />
              </div>
            )}
            {children}
          </DateRangeProvider>
        ) : (
          <div className={styles.empty}>Loading…</div>
        )}
      </main>
    </div>
  );
}
