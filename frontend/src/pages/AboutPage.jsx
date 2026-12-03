import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Compass, Layers, Sparkles, Users } from 'lucide-react';

export default function AboutPage() {
  const objectives = [
    {
      title: 'Cultivating Fine Arts & Aesthetic Sensibility',
      body: 'Provide an institutional platform on campus for visual arts, rangoli, illustration, photography, and creative craftsmanship.',
    },
    {
      title: 'Interdisciplinary Student Collaboration',
      body: 'Bring together students across B.Tech, BBA, BCA, B.Com, B.Arch, BID, MBA, and MCA programs into shared creative and operational teams.',
    },
    {
      title: 'Visual Documentation of Campus Life',
      body: 'Chronicle institutional milestones, inaugurations, and cultural gatherings with thoughtful photography and media storytelling.',
    },
    {
      title: 'Structured Execution & Leadership',
      body: 'Develop organizational discipline, teamwork, and responsibility through specialized Creative, Management, Technical, and Media divisions.',
    },
  ];

  return (
    <div className="bg-ivory">
      <section className="border-b border-tealDeep/10 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-tealPrimary">
                Official Institutional Profile
              </span>
              <h1 className="mt-3 font-serif text-4xl font-bold text-tealDeep sm:text-5xl">
                About ALANKAAR
              </h1>
              <p className="mt-4 text-base leading-relaxed text-charcoal/80">
                <strong>ALANKAAR</strong> is the official Fine Arts Forum of{' '}
                <strong>BBD Educational Group</strong>. Conceived as a dedicated student
                organization for artistic expression and cultural stewardship, the forum unites
                visual artists, photographers, organizers, and technical builders under one
                institutional banner.
              </p>
              <p className="mt-4 text-base leading-relaxed text-charcoal/80">
                Operating across constituent colleges including BBDU, BBDITM, and BBDNIIT,
                ALANKAAR bridges academic disciplines—encouraging students to balance technical
                and professional rigor with creative imagination.
              </p>
            </div>
            <div className="lg:col-span-5">
              <div className="rounded-3xl border border-tealDeep/15 bg-ivory p-5 shadow-editorial">
                <img
                  src="/uploads/brand/logo.jpeg"
                  alt="ALANKAAR Official Emblem"
                  className="mx-auto h-56 w-auto rounded-2xl object-contain"
                />
                <div className="mt-4 border-t border-tealDeep/10 pt-3 text-center">
                  <p className="font-serif text-lg font-bold text-tealDeep">
                    ALANKAAR · Fine Arts Forum
                  </p>
                  <p className="text-xs uppercase tracking-widest text-tealPrimary">
                    BBD Educational Group
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-2">
          <div className="rounded-3xl border border-tealDeep/15 bg-white p-8 shadow-card">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-tealLight text-tealDeep">
              <Compass className="h-6 w-6" />
            </div>
            <h2 className="mt-5 font-serif text-3xl font-bold text-tealDeep">Vision</h2>
            <p className="mt-3 text-sm leading-relaxed text-charcoal/80 sm:text-base">
              To establish a respected, enduring student fine arts collective within BBD
              Educational Group that champions artistic integrity, creative discipline, and
              meaningful cultural participation across the campus community.
            </p>
          </div>

          <div className="rounded-3xl border border-tealDeep/15 bg-white p-8 shadow-card">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-tealLight text-tealDeep">
              <Sparkles className="h-6 w-6" />
            </div>
            <h2 className="mt-5 font-serif text-3xl font-bold text-tealDeep">Mission</h2>
            <p className="mt-3 text-sm leading-relaxed text-charcoal/80 sm:text-base">
              To empower students to conceive, organize, and document artistic, cultural, and
              digital-creative events through collaborative teamwork—maintaining transparent
              membership governance and a living visual archive of campus culture.
            </p>
          </div>
        </div>
      </section>

      <section className="border-y border-tealDeep/10 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-tealPrimary">
              Purpose & Practice
            </span>
            <h2 className="mt-2 font-serif text-3xl font-bold text-tealDeep sm:text-4xl">
              Artistic & Cultural Objectives
            </h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {objectives.map((obj, idx) => (
              <div
                key={obj.title}
                className="rounded-2xl border border-charcoal/10 bg-ivory/70 p-6"
              >
                <span className="font-serif text-2xl font-bold text-tealPrimary">
                  0{idx + 1}
                </span>
                <h3 className="mt-2 font-serif text-xl font-bold text-tealDeep">
                  {obj.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-charcoal/75">{obj.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
          <div className="overflow-hidden rounded-3xl border border-tealDeep/15 bg-white shadow-editorial">
            <img
              src="/uploads/gallery/gallery.jpg"
              alt="ALANKAAR indoor campus session"
              className="aspect-[16/10] w-full object-cover"
            />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-tealPrimary">
              Campus Culture
            </span>
            <h2 className="mt-2 font-serif text-3xl font-bold text-tealDeep">
              Creativity, Collaboration & Student Engagement
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-charcoal/80 sm:text-base">
              Within an academic institution, creative engagement provides essential space for
              reflection, expression, and shared belonging. By pairing visual artists with
              student coordinators, media documentarians, and technical contributors, ALANKAAR
              transforms cultural participation into an organized, collaborative experience.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/teams"
                className="inline-flex items-center gap-2 rounded-full bg-tealDeep px-5 py-2.5 text-xs font-semibold text-white hover:bg-tealPrimary"
              >
                <Layers className="h-4 w-4" />
                Explore Our Four Teams
              </Link>
              <Link
                to="/members"
                className="inline-flex items-center gap-2 rounded-full border border-tealDeep/25 bg-white px-5 py-2.5 text-xs font-semibold text-tealDeep hover:bg-tealLight/50"
              >
                <Users className="h-4 w-4" />
                Browse Member Directory
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
