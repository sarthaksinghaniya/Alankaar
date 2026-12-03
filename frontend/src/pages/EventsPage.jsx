import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, Camera, Code2, Landmark, MapPin, Palette } from 'lucide-react';
import { apiRequest } from '../api/client';

const DIRECTION_ICON = {
  photography: Camera,
  digital: Code2,
  institutional: Landmark,
  'fine-arts': Palette,
};

export default function EventsPage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest('/api/events')
      .then((d) => setEvents(d.events || []))
      .catch(() => setEvents([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="bg-ivory min-h-[80vh]">
      <section className="border-b border-tealDeep/10 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-tealPrimary">
            Activities Archive
          </span>
          <h1 className="mt-2 font-serif text-4xl font-bold text-tealDeep sm:text-5xl">
            Events & Institutional Chronicles
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-charcoal/75 sm:text-base">
            Documenting ALANKAAR's photography initiatives, frontend development showcases,
            institutional inaugurations, and cultural competitions across BBD Educational Group.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        {loading ? (
          <div className="grid gap-8 md:grid-cols-2">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-96 animate-pulse rounded-3xl bg-white border border-charcoal/10" />
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="rounded-3xl border border-tealDeep/15 bg-white p-12 text-center">
            <h2 className="font-serif text-2xl font-bold text-tealDeep">No published events yet</h2>
          </div>
        ) : (
          <div className="grid gap-8 md:grid-cols-2">
            {events.map((ev, idx) => {
              const Icon = DIRECTION_ICON[ev.visual_direction] || Camera;
              return (
                <article
                  key={ev.id}
                  className="group flex flex-col overflow-hidden rounded-3xl border border-tealDeep/15 bg-white shadow-card transition hover:-translate-y-1 hover:shadow-editorial"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-tealDeep">
                    {ev.cover_image_url ? (
                      <img
                        src={ev.cover_image_url}
                        alt={ev.title}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-tealDeep via-tealPrimary to-tealDeep p-8 text-center text-white">
                        <Icon className="h-12 w-12 text-tealLight" />
                        <p className="mt-3 font-serif text-2xl font-bold">{ev.title}</p>
                        <p className="mt-1 text-xs uppercase tracking-widest text-tealLight">
                          {ev.category}
                        </p>
                      </div>
                    )}
                    <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-tealDeep shadow">
                      Event 0{idx + 1}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-7">
                    <div>
                      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-tealPrimary">
                        <Icon className="h-4 w-4" />
                        <span>{ev.category}</span>
                      </div>
                      <h2 className="mt-2 font-serif text-3xl font-bold text-tealDeep">
                        {ev.title}
                      </h2>
                      <p className="mt-3 text-sm leading-relaxed text-charcoal/80">
                        {ev.description}
                      </p>

                      <div className="mt-4 flex flex-wrap gap-3 text-xs text-charcoal/70">
                        {ev.event_date && (
                          <span className="inline-flex items-center gap-1.5 rounded-lg bg-ivory px-3 py-1.5">
                            <Calendar className="h-3.5 w-3.5 text-tealPrimary" />
                            {ev.event_date}
                          </span>
                        )}
                        {ev.venue && (
                          <span className="inline-flex items-center gap-1.5 rounded-lg bg-ivory px-3 py-1.5">
                            <MapPin className="h-3.5 w-3.5 text-tealPrimary" />
                            {ev.venue}
                          </span>
                        )}
                      </div>

                      {ev.participating_teams?.length > 0 && (
                        <div className="mt-4 flex flex-wrap gap-1.5">
                          {ev.participating_teams.map((t) => (
                            <span
                              key={t}
                              className="rounded-full bg-tealLight/65 px-2.5 py-0.5 text-[11px] font-semibold text-tealDeep"
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="mt-6 flex items-center justify-between border-t border-charcoal/10 pt-4">
                      <span className="text-xs text-charcoal/60">
                        {ev.photos?.length || 0} documented {ev.photos?.length === 1 ? 'photograph' : 'photographs'}
                      </span>
                      <Link
                        to={`/events/${ev.slug}`}
                        className="inline-flex items-center gap-1.5 rounded-full bg-tealDeep px-4 py-2 text-xs font-semibold text-white transition hover:bg-tealPrimary"
                      >
                        Open Event Page
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
