import { useEffect, useState } from 'react';
import { Award, Shield } from 'lucide-react';
import { apiRequest } from '../api/client';
import MemberCard from '../components/MemberCard';
import MemberModal from '../components/MemberModal';

export default function CoreCommitteePage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    apiRequest('/api/core-committee')
      .then(setData)
      .catch(() => setData({ total: 0, tiers: {}, all_members: [] }))
      .finally(() => setLoading(false));
  }, []);

  const tierSections = [
    { key: 'chairperson', title: 'Chairperson / President', subtitle: 'Executive Head of the Forum' },
    { key: 'vice_president', title: 'Vice President', subtitle: 'Executive Leadership' },
    { key: 'secretary', title: 'Secretary / General Secretary', subtitle: 'Forum Administration & Records' },
    { key: 'other_designated', title: 'Designated Core Positions', subtitle: 'Official Core Appointments' },
    { key: 'members', title: 'Core Committee Members', subtitle: 'Verified Core Team Roster from Alankaar.xlsx' },
  ];

  return (
    <div className="bg-ivory min-h-[75vh]">
      <section className="border-b border-tealDeep/10 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.2em] text-tealPrimary">
                <Award className="h-4 w-4" />
                Official Governance Hierarchy
              </span>
              <h1 className="mt-2 font-serif text-4xl font-bold text-tealDeep sm:text-5xl">
                Core Committee
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-charcoal/75 sm:text-base">
                The Core Committee leads ALANKAAR's institutional direction, inter-team
                coordination, and official representation across BBD Educational Group.
                Designations are displayed strictly as verified in the forum database.
              </p>
            </div>
            {data && (
              <div className="inline-flex items-center gap-3 rounded-2xl border border-tealDeep/15 bg-ivory px-5 py-3">
                <Shield className="h-5 w-5 text-tealPrimary" />
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-charcoal/60">
                    Active Core Members
                  </p>
                  <p className="font-serif text-2xl font-bold text-tealDeep">{data.total}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        {loading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-48 animate-pulse rounded-2xl bg-white/80 border border-charcoal/10" />
            ))}
          </div>
        ) : data?.total === 0 ? (
          <div className="rounded-2xl border border-tealDeep/15 bg-white p-10 text-center">
            <p className="font-serif text-2xl text-tealDeep">No Core Committee records available.</p>
          </div>
        ) : (
          <div className="space-y-14">
            {tierSections.map((sec) => {
              const list = data?.tiers?.[sec.key] || [];
              if (list.length === 0) return null;
              return (
                <div key={sec.key}>
                  <div className="mb-6 border-l-4 border-tealPrimary pl-4">
                    <h2 className="font-serif text-2xl font-bold text-tealDeep sm:text-3xl">
                      {sec.title}
                    </h2>
                    <p className="text-xs uppercase tracking-wider text-charcoal/60">
                      {sec.subtitle} · {list.length} {list.length === 1 ? 'Member' : 'Members'}
                    </p>
                  </div>
                  <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {list.map((m) => (
                      <MemberCard key={m.id} member={m} onSelect={setSelected} formal />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <MemberModal member={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
