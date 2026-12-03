import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, Camera, Compass, Layers, Sparkles, Users } from 'lucide-react';
import { apiRequest } from '../api/client';
import MemberCard from '../components/MemberCard';
import MemberModal from '../components/MemberModal';
import Lightbox from '../components/Lightbox';

export default function HomePage() {
  const [stats, setStats] = useState(null);
  const [corePreview, setCorePreview] = useState([]);
  const [events, setEvents] = useState([]);
  const [gallery, setGallery] = useState([]);
  const [selectedMember, setSelectedMember] = useState(null);
  const [lightboxIdx, setLightboxIdx] = useState(null);

  useEffect(() => {
    apiRequest('/api/stats').then(setStats).catch(() => {});
    apiRequest('/api/core-committee')
      .then((d) => setCorePreview((d.all_members || []).slice(0, 4)))
      .catch(() => {});
    apiRequest('/api/events')
      .then((d) => setEvents((d.events || []).slice(0, 4)))
      .catch(() => {});
    apiRequest('/api/gallery')
      .then((d) => setGallery((d.items || []).slice(0, 6)))
      .catch(() => {});
  }, []);

  return (
    <div>
      {/* Hero Section featuring ALANKAAR logo and supplied group photograph */}
      <section className="relative overflow-hidden bg-tealDeep text-white">
        <div className="absolute inset-0">
          <img
            src="/uploads/gallery/alankaar_family.jpg"
            alt="ALANKAAR Members at BBD Educational Group"
            className="h-full w-full object-cover object-center opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-tealDeep via-tealDeep/88 to-tealDeep/60" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-3 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-tealLight backdrop-blur-sm">
                <img
                  src="/uploads/brand/logo.jpeg"
                  alt="ALANKAAR Emblem"
                  className="h-6 w-6 rounded-full object-cover"
                />
                <span>BBD Educational Group · Fine Arts Forum</span>
              </div>

              <h1 className="mt-6 font-serif text-4xl font-bold leading-[1.1] tracking-tight text-white sm:text-5xl lg:text-6xl">
                Where Creativity Finds Its Expression.
              </h1>

              <p className="mt-5 max-w-2xl text-base leading-relaxed text-white/85 sm:text-lg">
                Welcome to <strong>ALANKAAR</strong>, the official Fine Arts Forum of{' '}
                <strong>BBD Educational Group</strong> — a student-led institutional collective
                uniting fine arts, visual storytelling, design direction, technical craft, and
                disciplined event execution.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  to="/members"
                  className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3.5 text-sm font-semibold text-tealDeep shadow-lg transition hover:bg-tealLight"
                >
                  <Users className="h-4 w-4" />
                  Explore Our Members
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/events"
                  className="inline-flex items-center gap-2 rounded-full border border-white/35 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20"
                >
                  <Calendar className="h-4 w-4" />
                  Discover Our Events
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-3xl border border-white/20 bg-white/95 p-3 shadow-2xl">
                <img
                  src="/uploads/gallery/alankaar_family.jpg"
                  alt="ALANKAAR Family Group Photograph"
                  className="aspect-[4/3] w-full rounded-2xl object-cover"
                />
                <div className="flex items-center justify-between px-3 py-3 text-charcoal">
                  <div className="flex items-center gap-2.5">
                    <img
                      src="/uploads/brand/logo.jpeg"
                      alt="ALANKAAR Logo"
                      className="h-9 w-9 rounded-lg border border-tealDeep/15 object-cover"
                    />
                    <div>
                      <p className="font-serif text-base font-bold text-tealDeep leading-none">
                        ALANKAAR Family
                      </p>
                      <p className="mt-0.5 text-[11px] text-charcoal/65">
                        BBD Educational Group Campus
                      </p>
                    </div>
                  </div>
                  <Link
                    to="/gallery"
                    className="text-xs font-semibold text-tealPrimary hover:underline"
                  >
                    View Gallery →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Dynamic Forum Statistics (calculated from live SQLite records) */}
      <section className="relative z-10 mx-auto -mt-8 max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-4 rounded-3xl border border-tealDeep/10 bg-white p-6 shadow-editorial lg:grid-cols-4 lg:gap-6">
          {[
            {
              label: 'Total Members',
              value: stats ? stats.total_members : '—',
              icon: Users,
              note: 'Verified active roster',
            },
            {
              label: 'Core Committee',
              value: stats ? stats.core_committee_members : '—',
              icon: Sparkles,
              note: 'Forum leadership body',
            },
            {
              label: 'Active Teams',
              value: stats ? stats.active_teams : '—',
              icon: Layers,
              note: 'Creative · Mgmt · Tech · Media',
            },
            {
              label: 'Events Documented',
              value: stats ? stats.events_documented : '—',
              icon: Camera,
              note: 'Institutional archive',
            },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl bg-ivory/80 p-4 border border-tealDeep/5"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-tealPrimary">
                  {stat.label}
                </span>
                <stat.icon className="h-4 w-4 text-tealDeep/65" />
              </div>
              <p className="mt-2 font-serif text-3xl font-bold text-tealDeep sm:text-4xl">
                {stat.value}
              </p>
              <p className="mt-0.5 text-[11px] text-charcoal/60">{stat.note}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Short Introduction, Vision & Mission */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-5">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-tealPrimary">
              Institutional Identity
            </span>
            <h2 className="mt-2 font-serif text-3xl font-bold text-tealDeep sm:text-4xl">
              An Official Collective of Artistry, Discipline & Campus Culture
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-charcoal/80 sm:text-base">
              ALANKAAR serves as the official Fine Arts Forum of BBD Educational Group,
              bringing together students from engineering, management, architecture,
              commerce, and design disciplines to cultivate creative expression alongside
              structured institutional organization.
            </p>
            <Link
              to="/about"
              className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-tealPrimary hover:text-tealDeep"
            >
              Read Full Institutional Introduction
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:col-span-7">
            <div className="rounded-3xl border border-tealDeep/12 bg-white p-7 shadow-card">
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-tealLight text-tealDeep">
                <Compass className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-serif text-2xl font-bold text-tealDeep">Our Vision</h3>
              <p className="mt-2.5 text-sm leading-relaxed text-charcoal/75">
                To foster an enduring culture of artistic sensibility, thoughtful visual
                storytelling, and collaborative creativity across BBD Educational Group,
                where student talent flourishes with institutional dignity.
              </p>
            </div>

            <div className="rounded-3xl border border-tealDeep/12 bg-white p-7 shadow-card">
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-tealLight text-tealDeep">
                <Sparkles className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-serif text-2xl font-bold text-tealDeep">Our Mission</h3>
              <p className="mt-2.5 text-sm leading-relaxed text-charcoal/75">
                To organize meaningful cultural, fine arts, media, and digital initiatives
                supported by dedicated Creative, Management, Technical, and Media teams—preserving
                every milestone in an authentic archival record.
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="editorial-divider mx-auto max-w-5xl" />

      {/* Core Committee Preview */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-tealPrimary">
              Governance & Leadership
            </span>
            <h2 className="mt-2 font-serif text-3xl font-bold text-tealDeep sm:text-4xl">
              Core Committee
            </h2>
            <p className="mt-2 max-w-xl text-sm text-charcoal/75">
              Guiding ALANKAAR's artistic standards, cross-team coordination, and campus initiatives.
            </p>
          </div>
          <Link
            to="/core-committee"
            className="inline-flex items-center gap-2 rounded-full border border-tealDeep/20 bg-white px-5 py-2.5 text-xs font-semibold text-tealDeep transition hover:bg-tealLight/50"
          >
            View Complete Core Committee
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {corePreview.map((m) => (
            <MemberCard key={m.id} member={m} onSelect={setSelectedMember} formal />
          ))}
        </div>
      </section>

      {/* Featured Events */}
      <section className="bg-white py-20 border-y border-tealDeep/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-tealPrimary">
                Documented Archive
              </span>
              <h2 className="mt-2 font-serif text-3xl font-bold text-tealDeep sm:text-4xl">
                Featured Events & Activities
              </h2>
              <p className="mt-2 max-w-xl text-sm text-charcoal/75">
                A curated chronicle of ALANKAAR's photography, frontend development, institutional
                media coverage, and cultural competitions.
              </p>
            </div>
            <Link
              to="/events"
              className="inline-flex items-center gap-2 rounded-full bg-tealDeep px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-tealPrimary"
            >
              Explore All Events
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {events.map((ev, index) => (
              <Link
                key={ev.id}
                to={`/events/${ev.slug}`}
                className="group flex flex-col overflow-hidden rounded-2xl border border-tealDeep/12 bg-ivory/60 shadow-card transition hover:-translate-y-1 hover:shadow-editorial"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-tealLight/50">
                  {ev.cover_image_url ? (
                    <img
                      src={ev.cover_image_url}
                      alt={ev.title}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-tealDeep to-tealPrimary p-6 text-center text-white">
                      <Camera className="h-8 w-8 text-tealLight" />
                      <span className="mt-2 font-serif text-lg font-semibold">{ev.title}</span>
                      <span className="mt-1 text-[11px] uppercase tracking-widest text-tealLight/90">
                        {ev.category}
                      </span>
                    </div>
                  )}
                </div>
                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-tealPrimary">
                      0{index + 1} · {ev.category}
                    </span>
                    <h3 className="mt-1 font-serif text-xl font-bold text-tealDeep group-hover:text-tealPrimary">
                      {ev.title}
                    </h3>
                    <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-charcoal/75">
                      {ev.description}
                    </p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-tealDeep">
                    View Event Record <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Visual Gallery Preview */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-tealPrimary">
              Visual History
            </span>
            <h2 className="mt-2 font-serif text-3xl font-bold text-tealDeep sm:text-4xl">
              Gallery Preview
            </h2>
          </div>
          <Link
            to="/gallery"
            className="inline-flex items-center gap-2 text-sm font-semibold text-tealPrimary hover:text-tealDeep"
          >
            Open Full Media Gallery <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {gallery.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setLightboxIdx(idx)}
              className="group relative overflow-hidden rounded-2xl border border-tealDeep/10 bg-white text-left shadow-card"
            >
              <img
                src={item.image_url}
                alt={item.title}
                className="aspect-[4/3] w-full object-cover transition duration-500 group-hover:scale-105"
              />
              <div className="p-4">
                <span className="text-[10px] font-bold uppercase tracking-widest text-tealPrimary">
                  {item.album}
                </span>
                <h3 className="mt-0.5 font-serif text-lg font-bold text-charcoal">
                  {item.title}
                </h3>
                {item.caption && (
                  <p className="mt-1 line-clamp-2 text-xs text-charcoal/70">{item.caption}</p>
                )}
              </div>
            </button>
          ))}
        </div>
      </section>

      <MemberModal member={selectedMember} onClose={() => setSelectedMember(null)} />
      <Lightbox
        items={gallery}
        currentIndex={lightboxIdx}
        onClose={() => setLightboxIdx(null)}
        onNavigate={setLightboxIdx}
      />
    </div>
  );
}
