'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ImagePlus, Loader2, X } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { trackBehavior } from '@/lib/behavior';

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function CustomDesignSection() {
  const { showToast } = useStore();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);

  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [idea, setIdea] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const previewUrl = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);

  useEffect(() => {
    if (!previewUrl) return;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  const pickFile = (candidate: File | null | undefined) => {
    setError(null);
    if (!candidate) return;
    if (!candidate.type.startsWith('image/')) {
      setError('Send me an image file, boss (JPG, PNG, or WebP).');
      return;
    }
    if (candidate.size > MAX_BYTES) {
      setError(`That file's ${formatBytes(candidate.size)} — keep it under 5 MB for me.`);
      return;
    }
    setFile(candidate);
  };

  const clearFile = () => {
    setFile(null);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const resetForm = () => {
    clearFile();
    setPhone('');
    setEmail('');
    setIdea('');
    setSubmitted(false);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!file) {
      setError('Drop a reference picture first so I know what you want made.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setError('Keep the image under 5 MB, please.');
      return;
    }
    if (!phone.trim()) {
      setError('Give me your phone number so I can reach you.');
      return;
    }
    if (!email.trim()) {
      setError('Drop your email address too.');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('image', file);
      formData.append('phone', phone.trim());
      formData.append('email', email.trim());
      if (idea.trim()) formData.append('idea', idea.trim());

      const res = await fetch('/api/custom-designs', {
        method: 'POST',
        body: formData,
      });
      const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;

      if (!res.ok || !data?.ok) {
        setError(data?.error || 'Ah, couldn’t send that right now. Give it another shot.');
        return;
      }

      setSubmitted(true);
      trackBehavior('custom_design_submit', { label: file.name.slice(0, 80) });
      showToast('Got your idea! I’ll take a look.', 'success');
    } catch {
      setError('Line dropped — try sending that again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="custom-design" className="home-custom">
      <div className="container">
        <div className="home-custom-card">
          <div className="home-custom-copy">
            <span className="home-custom-kicker">
              Made to Order
            </span>
            <h2 className="title-with-meme">
              <span>Dimag mein koi idea hai? Show me.</span>
              <img src="/images/memes/dimag-idea.jpg" alt="" aria-hidden="true" className="title-meme" />
            </h2>
            <p>
              Got an old label, a sketch, a meme, or artwork you want printed on solid metal?
              Hand me the picture below with your number—it goes straight to my workshop inbox and I&rsquo;ll reach out if we can bring it to life.
            </p>
            <ul className="home-custom-perks">
              <li>Any JPG, PNG or WebP up to 5 MB</li>
              <li>Sent straight to my workshop inbox</li>
              <li>I&rsquo;ll ping you on WhatsApp or email if we print it</li>
            </ul>
          </div>

          <div className="home-custom-form-wrap">
            {submitted ? (
              <div className="home-custom-success" role="status" aria-live="polite">
                <div className="home-custom-success-icon">
                  <Check size={24} />
                </div>
                <h3>Pakka, locked in!</h3>
                <p>
                  I&rsquo;ve got your picture along with your phone and email. I&rsquo;ll take a look and get in touch soon.
                </p>
                <button type="button" className="home-custom-secondary-btn" onClick={resetForm}>
                  Send me another idea
                </button>
              </div>
            ) : (
              <form className="home-custom-form" onSubmit={handleSubmit} noValidate>
                <div
                  className={`home-custom-dropzone${dragging ? ' is-dragging' : ''}${previewUrl ? ' has-file' : ''}`}
                  onClick={() => !previewUrl && fileInputRef.current?.click()}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragging(true);
                  }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragging(false);
                    pickFile(e.dataTransfer.files?.[0]);
                  }}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/heic,image/heif,image/*"
                    className="home-custom-file-input"
                    onChange={(e) => pickFile(e.target.files?.[0])}
                    aria-label="Upload custom design image (max 5 MB)"
                  />

                  {previewUrl && file ? (
                    <div className="home-custom-preview">
                      <img src={previewUrl} alt="Selected design preview" />
                      <div className="home-custom-preview-meta">
                        <strong title={file.name}>{file.name}</strong>
                        <span>{formatBytes(file.size)} · Ready to email</span>
                        <button
                          type="button"
                          className="home-custom-change"
                          onClick={(e) => {
                            e.stopPropagation();
                            fileInputRef.current?.click();
                          }}
                        >
                          Change image
                        </button>
                      </div>
                      <button
                        type="button"
                        className="home-custom-remove"
                        onClick={(e) => {
                          e.stopPropagation();
                          clearFile();
                        }}
                        aria-label="Remove image"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ) : (
                    <div className="home-custom-drop-prompt">
                      <span className="home-custom-drop-icon">
                        <ImagePlus size={22} />
                      </span>
                      <strong>Drop your picture here, or tap to pick one</strong>
                      <span>JPG, PNG or WebP · Max 5 MB</span>
                    </div>
                  )}
                </div>

                <div className="home-custom-row">
                  <label className="home-custom-field">
                    <span>Your phone number *</span>
                    <input
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      placeholder="10-digit mobile number"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      required
                    />
                  </label>
                  <label className="home-custom-field">
                    <span>Your email *</span>
                    <input
                      type="email"
                      autoComplete="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </label>
                </div>

                <label className="home-custom-field">
                  <span>Tell me the vibe (optional)</span>
                  <input
                    type="text"
                    maxLength={500}
                    placeholder="e.g. Flip-top chrome, old Mumbai kaali-peeli vibe..."
                    value={idea}
                    onChange={(e) => setIdea(e.target.value)}
                  />
                </label>

                {error && (
                  <p className="home-custom-error" role="alert">
                    {error}
                  </p>
                )}

                <button type="submit" className="home-custom-submit" disabled={submitting}>
                  {submitting ? (
                    <>
                      <Loader2 size={16} className="home-custom-spin" />
                      Sending it over…
                    </>
                  ) : (
                    'Show Me Your Idea'
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
