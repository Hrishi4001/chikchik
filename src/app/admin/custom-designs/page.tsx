'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, ExternalLink, Mail, MessageCircle, Phone, RefreshCw, Search, Trash2, X } from 'lucide-react';
import { PageHeader } from '@/components/admin/ui';
import { useAdminDateRange } from '@/components/admin/DateRangeFilter';
import { inDateRange } from '@/lib/admin';
import { useStore } from '@/context/StoreContext';
import type { CustomDesignIdea } from '@/lib/customDesigns.server';
import styles from '../admin.module.css';

function fmtSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function fmtDate(iso: string) {
  try {
    return new Date(iso).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

function whatsappHref(phone: string) {
  const digits = phone.replace(/[^\d]/g, '');
  return `https://wa.me/${digits}`;
}

export default function AdminCustomDesignsPage() {
  const { showToast } = useStore();
  const { range } = useAdminDateRange();
  const [ideas, setIdeas] = useState<CustomDesignIdea[] | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState('');
  const [preview, setPreview] = useState<CustomDesignIdea | null>(null);

  const fetchIdeas = useCallback(async () => {
    const res = await fetch('/api/admin/custom-designs', { cache: 'no-store' });
    if (!res.ok) throw new Error('Failed to load');
    const data = (await res.json()) as { ideas: CustomDesignIdea[] };
    return data.ideas;
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchIdeas()
      .then((list) => {
        if (!cancelled) setIdeas(list);
      })
      .catch(() => {
        if (!cancelled) {
          setIdeas([]);
          showToast('Could not load custom lighter designs', 'error');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [fetchIdeas, showToast]);

  const handleRefresh = async () => {
    setLoading(true);
    try {
      const list = await fetchIdeas();
      setIdeas(list);
    } catch {
      showToast('Could not load custom lighter designs', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!preview) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPreview(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [preview]);

  const scopedIdeas = useMemo(() => {
    if (!ideas) return [];
    return ideas.filter((item) => inDateRange(new Date(item.createdAt).getTime(), range.start, range.end));
  }, [ideas, range.start, range.end]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return scopedIdeas;
    return scopedIdeas.filter((item) =>
      [item.phone, item.email, item.idea ?? '', item.originalFileName].some((val) =>
        val.toLowerCase().includes(q)
      )
    );
  }, [scopedIdeas, query]);

  const remove = async (id: string) => {
    if (!confirm('Delete this custom lighter design and its uploaded image?')) return;
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/custom-designs/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        showToast('Could not delete submission', 'error');
        return;
      }
      setIdeas((prev) => prev?.filter((x) => x.id !== id) ?? null);
      if (preview?.id === id) setPreview(null);
      showToast('Custom design deleted', 'info');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <PageHeader
        title="Custom Lighter Designs"
        subtitle={
          ideas
            ? `${scopedIdeas.length} uploaded design${scopedIdeas.length === 1 ? '' : 's'} · ${range.label}`
            : 'Loading…'
        }
        actions={
          <button type="button" className={styles.btn} onClick={handleRefresh} disabled={loading}>
            <RefreshCw size={14} className={loading ? styles.spin : undefined} /> Refresh
          </button>
        }
      />

      {ideas && ideas.length > 0 && (
        <div className={styles.toolbar}>
          <div className={styles.search}>
            <Search size={15} />
            <input
              placeholder="Search phone, email, note, or file name"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search custom designs"
            />
          </div>
        </div>
      )}

      <section className={styles.card}>
        {!ideas ? (
          <div className={styles.empty}>Loading custom lighter designs…</div>
        ) : ideas.length === 0 ? (
          <div className={styles.empty}>
            No custom lighter designs yet. Uploads from the homepage custom design form will appear here with the full image preview, phone number, email, and note.
          </div>
        ) : filtered.length === 0 ? (
          <div className={styles.empty}>No custom lighter designs match &ldquo;{query}&rdquo;.</div>
        ) : (
          <div className={styles.designGrid}>
            {filtered.map((item) => (
              <article key={item.id} className={styles.designCard}>
                <button
                  type="button"
                  className={styles.designPreviewBtn}
                  onClick={() => setPreview(item)}
                  title="Click to inspect full custom lighter design"
                >
                  <img src={item.imageUrl} alt={item.originalFileName} />
                </button>
                <div className={styles.designBody}>
                  <div className={styles.designMeta}>
                    <a href={`tel:${item.phone.replace(/\s/g, '')}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontWeight: 600 }}>
                      <Phone size={13} /> {item.phone}
                    </a>
                    <a href={`mailto:${item.email}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                      <Mail size={13} /> {item.email}
                    </a>
                  </div>

                  {item.idea && <p className={styles.designNote}>{item.idea}</p>}

                  <div className={styles.muted}>
                    {item.originalFileName} · {fmtSize(item.originalSize)} → {fmtSize(item.compressedSize)} WebP
                  </div>

                  <div className={styles.designFooter}>
                    <span className={styles.muted}>{fmtDate(item.createdAt)}</span>
                    <div className={styles.designActions}>
                      <a
                        href={whatsappHref(item.phone)}
                        target="_blank"
                        rel="noreferrer"
                        className={styles.iconBtn}
                        title="Message on WhatsApp"
                        aria-label={`Message ${item.phone} on WhatsApp`}
                      >
                        <MessageCircle size={15} />
                      </a>
                      <a
                        href={item.imageUrl}
                        download={`${item.imageKey}.webp`}
                        className={styles.iconBtn}
                        title="Download design image"
                        aria-label={`Download ${item.originalFileName}`}
                      >
                        <Download size={15} />
                      </a>
                      <a
                        href={item.imageUrl}
                        target="_blank"
                        rel="noreferrer"
                        className={styles.iconBtn}
                        title="Open full image in new tab"
                        aria-label={`Open ${item.originalFileName}`}
                      >
                        <ExternalLink size={15} />
                      </a>
                      <button
                        type="button"
                        className={styles.iconBtn}
                        disabled={busyId === item.id}
                        onClick={() => remove(item.id)}
                        title="Delete"
                        aria-label={`Delete ${item.originalFileName}`}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {preview && (
        <div
          className={styles.lightboxBackdrop}
          onClick={() => setPreview(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Custom lighter design preview"
        >
          <div className={styles.lightboxPanel} onClick={(e) => e.stopPropagation()}>
            <div className={styles.lightboxHeader}>
              <div>
                <strong>{preview.originalFileName}</strong>
                <div className={styles.muted}>
                  {preview.phone} · {preview.email} · {fmtDate(preview.createdAt)}
                </div>
              </div>
              <button
                type="button"
                className={styles.iconBtn}
                onClick={() => setPreview(null)}
                aria-label="Close preview"
              >
                <X size={18} />
              </button>
            </div>
            <div className={styles.lightboxImageWrap}>
              <img src={preview.imageUrl} alt={preview.originalFileName} />
            </div>
            <div className={styles.lightboxDetails}>
              <div>
                {preview.idea ? preview.idea : <span className={styles.muted}>No note added</span>}
                <div className={styles.muted}>
                  {fmtSize(preview.originalSize)} → {fmtSize(preview.compressedSize)} WebP
                </div>
              </div>
              <div className={styles.designActions}>
                <a
                  href={whatsappHref(preview.phone)}
                  target="_blank"
                  rel="noreferrer"
                  className={styles.btn}
                >
                  <MessageCircle size={14} /> WhatsApp
                </a>
                <a
                  href={preview.imageUrl}
                  download={`${preview.imageKey}.webp`}
                  className={styles.btn}
                >
                  <Download size={14} /> Download
                </a>
                <a
                  href={preview.imageUrl}
                  target="_blank"
                  rel="noreferrer"
                  className={styles.btn}
                >
                  <ExternalLink size={14} /> Open
                </a>
                <button
                  type="button"
                  className={styles.btnDanger}
                  disabled={busyId === preview.id}
                  onClick={() => remove(preview.id)}
                >
                  <Trash2 size={14} /> Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
