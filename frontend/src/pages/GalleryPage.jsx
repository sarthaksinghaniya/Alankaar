import { useEffect, useState } from 'react';
import { Camera, Filter } from 'lucide-react';
import { apiRequest } from '../api/client';
import Lightbox from '../components/Lightbox';

export default function GalleryPage() {
  const [items, setItems] = useState([]);
  const [albums, setAlbums] = useState([]);
  const [events, setEvents] = useState([]);
  const [selectedAlbum, setSelectedAlbum] = useState('All');
  const [selectedEvent, setSelectedEvent] = useState('All');
  const [loading, setLoading] = useState(true);
  const [lightboxIdx, setLightboxIdx] = useState(null);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (selectedAlbum !== 'All') params.set('album', selectedAlbum);
    if (selectedEvent !== 'All') params.set('event_slug', selectedEvent);

    apiRequest(`/api/gallery?${params.toString()}`)
      .then((res) => {
        setItems(res.items || []);
        setAlbums(res.albums || []);
        setEvents(res.events || []);
      })
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, [selectedAlbum, selectedEvent]);

  return (
    <div className="bg-ivory min-h-[80vh]">
      <section className="border-b border-tealDeep/10 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.2em] text-tealPrimary">
            <Camera className="h-4 w-4" />
            Visual Archive
          </span>
          <h1 className="mt-2 font-serif text-4xl font-bold text-tealDeep sm:text-5xl">
            Media Gallery
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-charcoal/75 sm:text-base">
            Preserving ALANKAAR's visual history across event albums, campus group photographs,
            student artworks, and behind-the-scenes forum moments.
          </p>

          <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-2">
              {['All', ...albums].map((alb) => (
                <button
                  key={alb}
                  type="button"
                  onClick={() => setSelectedAlbum(alb)}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                    selectedAlbum === alb
                      ? 'bg-tealDeep text-white shadow-sm'
                      : 'border border-tealDeep/15 bg-ivory text-tealDeep hover:bg-tealLight/60'
                  }`}
                >
                  {alb}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-tealPrimary" />
              <select
                value={selectedEvent}
                onChange={(e) => setSelectedEvent(e.target.value)}
                aria-label="Filter gallery by event"
                className="rounded-xl border border-charcoal/15 bg-white px-3 py-2 text-xs font-medium focus:border-tealPrimary focus:outline-none"
              >
                <option value="All">All Events</option>
                {events.map((ev) => (
                  <option key={ev.slug} value={ev.slug}>{ev.title}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {loading ? (
          <div className="columns-1 gap-5 sm:columns-2 lg:columns-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="mb-5 h-64 animate-pulse rounded-2xl bg-white border border-charcoal/10" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-3xl border border-tealDeep/15 bg-white p-12 text-center">
            <h2 className="font-serif text-2xl font-bold text-tealDeep">No photographs match this filter</h2>
            <button
              type="button"
              onClick={() => {
                setSelectedAlbum('All');
                setSelectedEvent('All');
              }}
              className="mt-4 rounded-full bg-tealDeep px-5 py-2 text-xs font-semibold text-white"
            >
              Show All Photographs
            </button>
          </div>
        ) : (
          <div className="columns-1 gap-5 sm:columns-2 lg:columns-3 space-y-5">
            {items.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setLightboxIdx(idx)}
                className="group break-inside-avoid block w-full overflow-hidden rounded-2xl border border-tealDeep/12 bg-white text-left shadow-card transition hover:-translate-y-0.5 hover:shadow-editorial"
              >
                <div className="overflow-hidden bg-ivory">
                  <img
                    src={item.image_url}
                    alt={item.title}
                    className="w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-tealLight/65 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-tealDeep">
                      {item.album}
                    </span>
                    {item.event_title && (
                      <span className="text-[11px] font-medium text-tealPrimary truncate">
                        {item.event_title}
                      </span>
                    )}
                  </div>
                  <h2 className="mt-2 font-serif text-xl font-bold text-charcoal group-hover:text-tealDeep">
                    {item.title}
                  </h2>
                  {item.caption && (
                    <p className="mt-1 text-xs leading-relaxed text-charcoal/70">{item.caption}</p>
                  )}
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      <Lightbox
        items={items}
        currentIndex={lightboxIdx}
        onClose={() => setLightboxIdx(null)}
        onNavigate={setLightboxIdx}
      />
    </div>
  );
}
