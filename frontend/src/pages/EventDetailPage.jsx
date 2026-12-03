import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Camera, CheckCircle2, Code2, Landmark, MapPin, Palette, Users } from 'lucide-react';
import { apiRequest } from '../api/client';
import Lightbox from '../components/Lightbox';

const HEADER_THEME = {
  photography: {
    bg: 'from-charcoal via-tealDeep to-charcoal',
    icon: Camera,
    badge: 'Editorial Photography Showcase',
  },
  digital: {
    bg: 'from-[#073B4C] via-tealDeep to-tealPrimary',
    icon: Code2,
    badge: 'Frontend & Digital Creativity',
  },
  institutional: {
    bg: 'from-tealDeep via-[#054549] to-tealDeep',
    icon: Landmark,
    badge: 'Institutional Chronicle',
  },
  'fine-arts': {
    bg: 'from-tealDeep via-tealPrimary to-tealDeep',
    icon: Palette,
    badge: 'Fine Arts & Cultural Expression',
  },
};

export default function EventDetailPage() {
  const { slug } = useParams();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lightboxIdx, setLightboxIdx] = useState(null);

  useEffect(() => {
    setLoading(true);
    setError('');
    apiRequest(`/api/events/${slug}`)
      .then(setEvent)
      .catch((err) => setError(err.message || 'Event not found'))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-20">
        <div className="h-72 animate-pulse rounded-3xl bg-white border border-charcoal/10" />
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center">
        <h1 className="font-serif text-3xl font-bold text-tealDeep">Event Record Not Found</h1>
        <p className="mt-2 text-sm text-charcoal/70">{error}</p>
        <Link
          to="/events"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-tealDeep px-5 py-2.5 text-xs font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Events Archive
        </Link>
      </div>
    );
  }

  const theme = HEADER_THEME[event.visual_direction] || HEADER_THEME.institutional;
  const Icon = theme.icon;
  const lightboxItems = (event.photos || []).map((p) => ({
    ...p,
    title: event.title,
    album: event.category,
  }));

  return (
    <div className="bg-ivory min-h-[80vh]">
      <section className={`bg-gradient-to-br ${theme.bg} text-white`}>
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <Link
            to="/events"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-tealLight hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            All Events & Activities
          </Link>

          <div className="mt-6 grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-tealLight">
                <Icon className="h-3.5 w-3.5" />
                <span>{event.category}</span>
              </div>
              <h1 className="mt-4 font-serif text-4xl font-bold leading-tight sm:text-5xl">
                {event.title}
              </h1>
              <p className="mt-4 text-base leading-relaxed text-white/85">
                {event.description}
              </p>

              <div className="mt-6 flex flex-wrap gap-3 text-xs">
                <span className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3.5 py-2 text-tealLight">
                  <Calendar className="h-4 w-4" />
                  {event.event_date || 'Date: Archival record (not specified)'}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3.5 py-2 text-tealLight">
                  <MapPin className="h-4 w-4" />
                  {event.venue || 'BBD Educational Group'}
                </span>
              </div>
            </div>

            <div className="lg:col-span-5">
              {event.cover_image_url ? (
                <div className="overflow-hidden rounded-3xl border border-white/20 bg-white p-2 shadow-2xl">
                  <img
                    src={event.cover_image_url}
                    alt={event.title}
                    className="aspect-[4/3] w-full rounded-2xl object-cover"
                  />
                </div>
              ) : (
                <div className="flex aspect-[4/3] flex-col items-center justify-center rounded-3xl border border-white/20 bg-white/10 p-8 text-center backdrop-blur-sm">
                  <Icon className="h-14 w-14 text-tealLight" />
                  <p className="mt-3 font-serif text-2xl font-bold">{theme.badge}</p>
                  <p className="mt-1 text-xs text-white/75">
                    Verified photographic records can be attached via the Admin Event Manager.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4 space-y-6">
            {event.highlights?.length > 0 && (
              <div className="rounded-3xl border border-tealDeep/15 bg-white p-6 shadow-card">
                <h2 className="font-serif text-2xl font-bold text-tealDeep">Event Highlights</h2>
                <ul className="mt-4 space-y-3">
                  {event.highlights.map((h, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-sm text-charcoal/80">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-tealPrimary" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {event.participating_teams?.length > 0 && (
              <div className="rounded-3xl border border-tealDeep/15 bg-white p-6 shadow-card">
                <div className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-tealPrimary" />
                  <h2 className="font-serif text-2xl font-bold text-tealDeep">Participating Teams</h2>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {event.participating_teams.map((t) => (
                    <Link
                      key={t}
                      to={`/teams#${t.toLowerCase().replace(/\s+/g, '-')}`}
                      className="rounded-full bg-tealLight px-3.5 py-1.5 text-xs font-semibold text-tealDeep hover:bg-tealPrimary hover:text-white transition"
                    >
                      {t}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-8">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="font-serif text-3xl font-bold text-tealDeep">Event Gallery</h2>
                <p className="text-xs text-charcoal/65">
                  Click any photograph to open full-screen editorial viewing.
                </p>
              </div>
              <span className="rounded-full bg-white px-3.5 py-1 text-xs font-semibold text-tealDeep border border-tealDeep/15">
                {lightboxItems.length} {lightboxItems.length === 1 ? 'Photo' : 'Photos'}
              </span>
            </div>

            {lightboxItems.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-tealDeep/25 bg-white p-12 text-center">
                <Camera className="mx-auto h-10 w-10 text-tealPrimary/70" />
                <h3 className="mt-3 font-serif text-2xl font-bold text-tealDeep">
                  Archival Photography Pending Upload
                </h3>
                <p className="mx-auto mt-2 max-w-md text-sm text-charcoal/70">
                  No verified event photographs have been uploaded to this record yet.
                  Authorized administrators can upload event photography through the Admin Dashboard.
                </p>
              </div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2">
                {lightboxItems.map((photo, idx) => (
                  <button
                    key={photo.id}
                    type="button"
                    onClick={() => setLightboxIdx(idx)}
                    className="group overflow-hidden rounded-2xl border border-tealDeep/12 bg-white text-left shadow-card transition hover:shadow-editorial"
                  >
                    <div className="aspect-[4/3] overflow-hidden bg-ivory">
                      <img
                        src={photo.image_url}
                        alt={photo.caption || event.title}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    </div>
                    {photo.caption && (
                      <p className="p-4 text-xs leading-relaxed text-charcoal/80">
                        {photo.caption}
                      </p>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      <Lightbox
        items={lightboxItems}
        currentIndex={lightboxIdx}
        onClose={() => setLightboxIdx(null)}
        onNavigate={setLightboxIdx}
      />
    </div>
  );
}
