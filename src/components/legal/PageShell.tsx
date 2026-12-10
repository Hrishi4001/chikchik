import React from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { INFO_PAGES, LEGAL_PAGES } from '@/lib/legal';

const NAV_GROUPS = [
  { heading: 'Company', links: INFO_PAGES },
  { heading: 'Policies', links: LEGAL_PAGES },
];

/** Breadcrumb + sidebar layout shared by the company and policy pages. */
export default function PageShell({
  title,
  currentHref,
  children,
}: {
  title: string;
  currentHref: string;
  children: React.ReactNode;
}) {
  return (
    <div className="container page-container">
      <nav aria-label="Breadcrumb" className="page-breadcrumb">
        <Link href="/">Home</Link>
        <ChevronRight size={12} />
        <span aria-current="page">{title}</span>
      </nav>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '3rem', alignItems: 'flex-start' }}>
        <aside style={{ flex: '0 0 220px', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          {NAV_GROUPS.map((group) => (
            <div key={group.heading}>
              <h2 style={{ fontFamily: 'var(--font-heading-family)', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.9rem' }}>
                {group.heading}
              </h2>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                {group.links.map((p) => (
                  <li key={p.href}>
                    <Link
                      href={p.href}
                      aria-current={p.href === currentHref ? 'page' : undefined}
                      style={{
                        fontFamily: 'var(--font-body-family)',
                        fontSize: '0.9rem',
                        color: p.href === currentHref ? 'var(--color-orange)' : 'var(--text-primary)',
                        fontWeight: p.href === currentHref ? 600 : 400,
                        textDecoration: p.href === currentHref ? 'underline' : 'none',
                        textUnderlineOffset: '4px',
                      }}
                    >
                      {p.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </aside>

        <article style={{ flex: '1 1 320px', minWidth: 0, maxWidth: '760px', fontFamily: 'var(--font-body-family)', color: 'var(--text-primary)', lineHeight: 1.7, fontSize: '0.95rem' }}>
          <h1 className="page-title" style={{ marginBottom: '1.5rem' }}>
            {title}
          </h1>
          {children}
        </article>
      </div>
    </div>
  );
}
