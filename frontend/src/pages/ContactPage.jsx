import { useEffect, useState } from 'react';
import { Building2, CheckCircle2, ExternalLink, Mail, Send } from 'lucide-react';
import { apiRequest } from '../api/client';

export default function ContactPage() {
  const [settings, setSettings] = useState(null);
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest('/api/settings/public').then(setSettings).catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (form.name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!form.email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (form.subject.trim().length < 2) {
      setError('Please enter a subject.');
      return;
    }
    if (form.message.trim().length < 5) {
      setError('Please enter a message of at least 5 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest('/api/contact', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setSuccess(res.message || 'Your message has been sent.');
      setForm({ name: '', email: '', subject: '', message: '' });
    } catch (err) {
      setError(err.message || 'Could not submit your message. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-ivory min-h-[80vh]">
      <section className="border-b border-tealDeep/10 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-tealPrimary">
            Institutional Correspondence
          </span>
          <h1 className="mt-2 font-serif text-4xl font-bold text-tealDeep sm:text-5xl">
            Contact ALANKAAR
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-charcoal/75 sm:text-base">
            Connect with the Fine Arts Forum of BBD Educational Group regarding student
            membership, cultural collaborations, event documentation, or official inquiries.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-3xl border border-tealDeep/15 bg-white p-7 shadow-card">
              <div className="flex items-center gap-4">
                <img
                  src="/uploads/brand/logo.jpeg"
                  alt="ALANKAAR Logo"
                  className="h-16 w-16 rounded-2xl border border-tealDeep/15 object-cover"
                />
                <div>
                  <h2 className="font-serif text-2xl font-bold text-tealDeep">ALANKAAR</h2>
                  <p className="text-xs font-semibold uppercase tracking-widest text-tealPrimary">
                    Fine Arts Forum · BBDEG
                  </p>
                </div>
              </div>

              <div className="mt-6 space-y-4 border-t border-charcoal/10 pt-5 text-sm">
                <div className="flex items-start gap-3">
                  <Building2 className="mt-0.5 h-5 w-5 text-tealPrimary shrink-0" />
                  <div>
                    <p className="font-semibold text-charcoal">BBD Educational Group</p>
                    <p className="text-xs text-charcoal/70">
                      Serving BBDU, BBDITM, and BBDNIIT student communities.
                    </p>
                  </div>
                </div>

                {settings?.official_email && (
                  <div className="flex items-start gap-3">
                    <Mail className="mt-0.5 h-5 w-5 text-tealPrimary shrink-0" />
                    <div>
                      <p className="font-semibold text-charcoal">Official Email</p>
                      <a
                        href={`mailto:${settings.official_email}`}
                        className="text-xs text-tealDeep hover:underline"
                      >
                        {settings.official_email}
                      </a>
                    </div>
                  </div>
                )}

                {(settings?.instagram_url || settings?.linkedin_url) && (
                  <div className="flex flex-wrap gap-2 pt-2">
                    {settings.instagram_url && (
                      <a
                        href={settings.instagram_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full border border-tealDeep/20 px-3.5 py-1.5 text-xs font-semibold text-tealDeep hover:bg-tealLight/50"
                      >
                        Instagram <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    {settings.linkedin_url && (
                      <a
                        href={settings.linkedin_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full border border-tealDeep/20 px-3.5 py-1.5 text-xs font-semibold text-tealDeep hover:bg-tealLight/50"
                      >
                        LinkedIn <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <form
              onSubmit={handleSubmit}
              className="rounded-3xl border border-tealDeep/15 bg-white p-7 sm:p-9 shadow-editorial"
            >
              <h2 className="font-serif text-3xl font-bold text-tealDeep">Send an Inquiry</h2>
              <p className="mt-1 text-xs text-charcoal/65">
                Messages are stored directly in the ALANKAAR administration inbox.
              </p>

              {success && (
                <div className="mt-5 flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-700" />
                  <span>{success}</span>
                </div>
              )}

              {error && (
                <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
                  {error}
                </div>
              )}

              <div className="mt-6 grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="contact-name" className="block text-xs font-semibold uppercase tracking-wider text-charcoal/75">
                    Your Name *
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Full Name"
                    className="mt-1.5 w-full rounded-xl border border-charcoal/15 bg-ivory/60 px-4 py-2.5 text-sm focus:border-tealPrimary focus:bg-white focus:outline-none focus:ring-2 focus:ring-tealLight"
                  />
                </div>

                <div>
                  <label htmlFor="contact-email" className="block text-xs font-semibold uppercase tracking-wider text-charcoal/75">
                    Email Address *
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="you@example.com"
                    className="mt-1.5 w-full rounded-xl border border-charcoal/15 bg-ivory/60 px-4 py-2.5 text-sm focus:border-tealPrimary focus:bg-white focus:outline-none focus:ring-2 focus:ring-tealLight"
                  />
                </div>
              </div>

              <div className="mt-5">
                <label htmlFor="contact-subject" className="block text-xs font-semibold uppercase tracking-wider text-charcoal/75">
                  Subject *
                </label>
                <input
                  id="contact-subject"
                  type="text"
                  required
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  placeholder="Membership, Event Collaboration, Documentation..."
                  className="mt-1.5 w-full rounded-xl border border-charcoal/15 bg-ivory/60 px-4 py-2.5 text-sm focus:border-tealPrimary focus:bg-white focus:outline-none focus:ring-2 focus:ring-tealLight"
                />
              </div>

              <div className="mt-5">
                <label htmlFor="contact-message" className="block text-xs font-semibold uppercase tracking-wider text-charcoal/75">
                  Message *
                </label>
                <textarea
                  id="contact-message"
                  rows={5}
                  required
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="Write your message for ALANKAAR..."
                  className="mt-1.5 w-full rounded-xl border border-charcoal/15 bg-ivory/60 px-4 py-3 text-sm focus:border-tealPrimary focus:bg-white focus:outline-none focus:ring-2 focus:ring-tealLight"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="mt-6 inline-flex items-center gap-2 rounded-full bg-tealDeep px-7 py-3 text-sm font-semibold text-white shadow transition hover:bg-tealPrimary disabled:opacity-60"
              >
                <Send className="h-4 w-4" />
                {submitting ? 'Sending...' : 'Submit Inquiry'}
              </button>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}
