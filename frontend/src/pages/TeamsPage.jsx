import { useEffect, useState } from 'react';
import { Briefcase, Camera, Cpu, Palette, Users } from 'lucide-react';
import { apiRequest } from '../api/client';
import MemberCard from '../components/MemberCard';
import MemberModal from '../components/MemberModal';

const TEAM_STYLES = {
  'Creative Team': {
    icon: Palette,
    banner: 'from-tealPrimary to-tealDeep',
    chip: 'bg-tealLight text-tealDeep',
  },
  'Management Team': {
    icon: Briefcase,
    banner: 'from-tealDeep to-[#054549]',
    chip: 'bg-emerald-50 text-tealDeep border border-tealDeep/15',
  },
  'Technical Team': {
    icon: Cpu,
    banner: 'from-[#0E7490] to-tealDeep',
    chip: 'bg-cyan-50 text-tealDeep border border-cyan-200',
  },
  'Media Team': {
    icon: Camera,
    banner: 'from-charcoal to-tealDeep',
    chip: 'bg-slate-100 text-charcoal border border-slate-200',
  },
};

export default function TeamsPage() {
  const [teams, setTeams] = useState([]);
  const [activeTab, setActiveTab] = useState('Creative Team');
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    apiRequest('/api/teams')
      .then((d) => setTeams(d.teams || []))
      .catch(() => setTeams([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="bg-ivory min-h-[80vh]">
      <section className="border-b border-tealDeep/10 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-tealPrimary">
            Organizational Divisions
          </span>
          <h1 className="mt-2 font-serif text-4xl font-bold text-tealDeep sm:text-5xl">
            Four Pillars of ALANKAAR
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-charcoal/75 sm:text-base">
            Every initiative of ALANKAAR is executed through four specialized student teams—each
            contributing distinct creative, administrative, technical, and visual capabilities.
          </p>

          {/* Quick Jump Tabs */}
          <div className="mt-8 flex flex-wrap gap-2.5">
            {teams.map((t) => (
              <a
                key={t.key}
                href={`#${t.key.toLowerCase().replace(/\s+/g, '-')}`}
                onClick={() => setActiveTab(t.key)}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition ${
                  activeTab === t.key
                    ? 'bg-tealDeep text-white shadow-sm'
                    : 'border border-tealDeep/15 bg-ivory text-tealDeep hover:bg-tealLight/60'
                }`}
              >
                <span>{t.code}</span>
                <span>{t.title}</span>
                <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px]">
                  {t.member_count}
                </span>
              </a>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        {loading ? (
          <div className="space-y-8">
            {[1, 2].map((n) => (
              <div key={n} className="h-64 animate-pulse rounded-3xl bg-white border border-charcoal/10" />
            ))}
          </div>
        ) : (
          <div className="space-y-16">
            {teams.map((team) => {
              const style = TEAM_STYLES[team.key] || TEAM_STYLES['Creative Team'];
              const Icon = style.icon;
              return (
                <section
                  key={team.key}
                  id={team.key.toLowerCase().replace(/\s+/g, '-')}
                  className="scroll-mt-24 overflow-hidden rounded-3xl border border-tealDeep/15 bg-white shadow-card"
                >
                  <div className={`bg-gradient-to-r ${style.banner} px-6 py-8 text-white sm:px-8`}>
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-start gap-4">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-sm">
                          <Icon className="h-6 w-6 text-tealLight" />
                        </div>
                        <div>
                          <span className="text-xs font-bold uppercase tracking-[0.2em] text-tealLight">
                            {team.code} — {team.subtitle}
                          </span>
                          <h2 className="mt-1 font-serif text-3xl font-bold text-white">
                            {team.title}
                          </h2>
                          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/85">
                            {team.description}
                          </p>
                        </div>
                      </div>

                      <div className="shrink-0 rounded-2xl border border-white/20 bg-white/10 px-5 py-3 text-center backdrop-blur-sm">
                        <Users className="mx-auto h-4 w-4 text-tealLight" />
                        <p className="mt-1 font-serif text-3xl font-bold">{team.member_count}</p>
                        <p className="text-[10px] uppercase tracking-wider text-tealLight">
                          Active Members
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="p-6 sm:p-8">
                    {team.leads?.length > 0 && (
                      <div className="mb-8">
                        <h3 className="font-serif text-xl font-bold text-tealDeep mb-4">
                          Team Leadership
                        </h3>
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                          {team.leads.map((m) => (
                            <MemberCard key={m.id} member={m} onSelect={setSelected} formal />
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-serif text-xl font-bold text-tealDeep">
                        Team Members ({team.member_count})
                      </h3>
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold ${style.chip}`}>
                        Verified Roster
                      </span>
                    </div>

                    {team.members.length === 0 ? (
                      <p className="text-sm text-charcoal/60">No active members in this team yet.</p>
                    ) : (
                      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {team.members.map((m) => (
                          <MemberCard key={m.id} member={m} onSelect={setSelected} />
                        ))}
                      </div>
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </section>

      <MemberModal member={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
