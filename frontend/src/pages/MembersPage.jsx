import { useEffect, useMemo, useState } from 'react';
import { Lock, RotateCcw, Search, SlidersHorizontal, Users } from 'lucide-react';
import { apiRequest } from '../api/client';
import MemberCard from '../components/MemberCard';
import MemberModal from '../components/MemberModal';

export default function MembersPage() {
  const [members, setMembers] = useState([]);
  const [facets, setFacets] = useState({ teams: [], year_groups: [], courses: [], colleges: [], designations: [] });
  const [privacy, setPrivacy] = useState({ public_show_phone: false, public_show_email: false });
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);

  const [search, setSearch] = useState('');
  const [team, setTeam] = useState('');
  const [yearGroup, setYearGroup] = useState('');
  const [course, setCourse] = useState('');
  const [designation, setDesignation] = useState('');
  const [college, setCollege] = useState('');
  const [sort, setSort] = useState('name_asc');

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (team) params.set('team', team);
    if (yearGroup) params.set('academic_year_group', yearGroup);
    if (course) params.set('course', course);
    if (designation) params.set('designation', designation);
    if (college) params.set('college', college);
    if (sort) params.set('sort', sort);

    const timer = setTimeout(() => {
      apiRequest(`/api/members?${params.toString()}`)
        .then((res) => {
          setMembers(res.members || []);
          if (res.facets) setFacets(res.facets);
          if (res.privacy) setPrivacy(res.privacy);
        })
        .catch(() => setMembers([]))
        .finally(() => setLoading(false));
    }, 180);

    return () => clearTimeout(timer);
  }, [search, team, yearGroup, course, designation, college, sort]);

  const hasFilters = useMemo(
    () => Boolean(search || team || yearGroup || course || designation || college || sort !== 'name_asc'),
    [search, team, yearGroup, course, designation, college, sort]
  );

  const resetFilters = () => {
    setSearch('');
    setTeam('');
    setYearGroup('');
    setCourse('');
    setDesignation('');
    setCollege('');
    setSort('name_asc');
  };

  return (
    <div className="bg-ivory min-h-[80vh]">
      <section className="border-b border-tealDeep/10 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.2em] text-tealPrimary">
                <Users className="h-4 w-4" />
                Verified Forum Roster
              </span>
              <h1 className="mt-2 font-serif text-4xl font-bold text-tealDeep sm:text-5xl">
                Member Directory
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-charcoal/75">
                Official active membership directory imported from <code>Alankaar.xlsx</code> and
                maintained live through the forum administration system.
              </p>
            </div>

            {(!privacy.public_show_phone || !privacy.public_show_email) && (
              <div className="inline-flex items-center gap-2 rounded-xl border border-tealDeep/15 bg-tealLight/35 px-4 py-2.5 text-xs text-tealDeep">
                <Lock className="h-4 w-4 shrink-0 text-tealPrimary" />
                <span>
                  Private contact details are protected by administrator privacy policy.
                </span>
              </div>
            )}
          </div>

          {/* Search & Filters */}
          <div className="mt-8 rounded-2xl border border-tealDeep/12 bg-ivory/75 p-4 sm:p-5">
            <div className="grid gap-3 md:grid-cols-12">
              <div className="relative md:col-span-4">
                <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-charcoal/45" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search member by name, course, or team..."
                  aria-label="Search members by name"
                  className="w-full rounded-xl border border-charcoal/15 bg-white py-2.5 pl-10 pr-3 text-sm focus:border-tealPrimary focus:outline-none focus:ring-2 focus:ring-tealLight"
                />
              </div>

              <select
                value={team}
                onChange={(e) => setTeam(e.target.value)}
                aria-label="Filter by team"
                className="rounded-xl border border-charcoal/15 bg-white px-3 py-2.5 text-sm focus:border-tealPrimary focus:outline-none md:col-span-2"
              >
                <option value="">All Teams</option>
                {facets.teams.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>

              <select
                value={yearGroup}
                onChange={(e) => setYearGroup(e.target.value)}
                aria-label="Filter by academic year"
                className="rounded-xl border border-charcoal/15 bg-white px-3 py-2.5 text-sm focus:border-tealPrimary focus:outline-none md:col-span-2"
              >
                <option value="">All Years</option>
                {facets.year_groups.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>

              <select
                value={course}
                onChange={(e) => setCourse(e.target.value)}
                aria-label="Filter by course"
                className="rounded-xl border border-charcoal/15 bg-white px-3 py-2.5 text-sm focus:border-tealPrimary focus:outline-none md:col-span-2"
              >
                <option value="">All Courses</option>
                {facets.courses.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>

              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                aria-label="Sort members"
                className="rounded-xl border border-charcoal/15 bg-white px-3 py-2.5 text-sm focus:border-tealPrimary focus:outline-none md:col-span-2"
              >
                <option value="name_asc">Name (A → Z)</option>
                <option value="name_desc">Name (Z → A)</option>
                <option value="team">Group by Team</option>
              </select>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1 text-xs font-medium text-charcoal/60">
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  More filters:
                </span>
                <select
                  value={college}
                  onChange={(e) => setCollege(e.target.value)}
                  aria-label="Filter by college"
                  className="rounded-lg border border-charcoal/15 bg-white px-2.5 py-1.5 text-xs focus:border-tealPrimary focus:outline-none"
                >
                  <option value="">All Colleges</option>
                  {facets.colleges.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>

                <select
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                  aria-label="Filter by designation"
                  className="rounded-lg border border-charcoal/15 bg-white px-2.5 py-1.5 text-xs focus:border-tealPrimary focus:outline-none"
                >
                  <option value="">All Designations</option>
                  {facets.designations.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>

                {hasFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex items-center gap-1 rounded-lg bg-tealLight px-2.5 py-1.5 text-xs font-semibold text-tealDeep hover:bg-tealLight/70"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reset
                  </button>
                )}
              </div>

              <p className="text-xs font-semibold text-tealDeep">
                Showing {members.length} {members.length === 1 ? 'member' : 'members'}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {loading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-48 animate-pulse rounded-2xl border border-charcoal/10 bg-white" />
            ))}
          </div>
        ) : members.length === 0 ? (
          <div className="rounded-3xl border border-tealDeep/15 bg-white p-12 text-center shadow-card">
            <h2 className="font-serif text-2xl font-bold text-tealDeep">No matching members found</h2>
            <p className="mt-2 text-sm text-charcoal/70">
              Try clearing your search query or adjusting the active filters.
            </p>
            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-5 rounded-full bg-tealDeep px-5 py-2.5 text-xs font-semibold text-white hover:bg-tealPrimary"
              >
                Clear All Filters
              </button>
            )}
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {members.map((m) => (
              <MemberCard key={m.id} member={m} onSelect={setSelected} />
            ))}
          </div>
        )}
      </section>

      <MemberModal member={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
