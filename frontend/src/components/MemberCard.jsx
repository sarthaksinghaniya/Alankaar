import { GraduationCap, Lock, Mail, Phone, Building2 } from 'lucide-react';

function getInitials(name = '') {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');
}

const TEAM_BADGE = {
  'Core Team': 'bg-tealDeep text-white',
  'Creative Team': 'bg-tealLight text-tealDeep',
  'Management Team': 'bg-emerald-50 text-tealDeep border border-tealDeep/15',
  'Technical Team': 'bg-cyan-50 text-tealDeep border border-cyan-200',
  'Media Team': 'bg-slate-100 text-charcoal border border-slate-200',
};

export default function MemberCard({ member, onSelect, formal = false }) {
  const badgeClass = TEAM_BADGE[member.team] || 'bg-tealLight text-tealDeep';

  return (
    <article
      onClick={() => onSelect?.(member)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect?.(member);
        }
      }}
      className={`group relative flex flex-col justify-between rounded-2xl border bg-white p-5 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-tealPrimary/40 hover:shadow-editorial cursor-pointer focus:outline-none focus:ring-2 focus:ring-tealPrimary ${
        formal ? 'border-tealDeep/25 bg-gradient-to-b from-white to-ivory/60' : 'border-charcoal/10'
      }`}
    >
      <div>
        <div className="flex items-start gap-3.5">
          {member.photo_url ? (
            <img
              src={member.photo_url}
              alt={member.full_name}
              className="h-14 w-14 shrink-0 rounded-xl border border-tealDeep/15 object-cover"
            />
          ) : (
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-tealDeep to-tealPrimary font-serif text-lg font-bold text-white shadow-sm">
              {getInitials(member.full_name)}
            </div>
          )}

          <div className="min-w-0 flex-1">
            <span className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badgeClass}`}>
              {member.team}
            </span>
            <h3 className="mt-1.5 font-serif text-xl font-bold leading-snug text-charcoal group-hover:text-tealDeep truncate">
              {member.full_name}
            </h3>
            {member.designation && (
              <p className="text-xs font-semibold uppercase tracking-wider text-tealPrimary">
                {member.designation}
              </p>
            )}
          </div>
        </div>

        <div className="mt-4 space-y-1.5 border-t border-charcoal/5 pt-3 text-xs text-charcoal/75">
          <div className="flex items-center gap-2">
            <GraduationCap className="h-3.5 w-3.5 shrink-0 text-tealPrimary" />
            <span className="truncate">
              {member.course || 'Course not specified'}
              {member.academic_year ? ` · ${member.academic_year}` : ''}
            </span>
          </div>
          {member.college && (
            <div className="flex items-center gap-2">
              <Building2 className="h-3.5 w-3.5 shrink-0 text-tealPrimary" />
              <span>{member.college}</span>
            </div>
          )}
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-charcoal/5 pt-3">
        <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
          {member.email_visible && member.email ? (
            <a
              href={`mailto:${member.email}`}
              className="inline-flex items-center gap-1 rounded-lg bg-tealLight/60 px-2.5 py-1 text-[11px] font-medium text-tealDeep hover:bg-tealLight"
              title={member.email}
            >
              <Mail className="h-3 w-3" />
              Email
            </a>
          ) : member.has_email ? (
            <span
              className="inline-flex items-center gap-1 rounded-lg bg-ivory px-2.5 py-1 text-[11px] text-charcoal/55"
              title="Email visibility restricted by forum administrator"
            >
              <Lock className="h-3 w-3" />
              Email Protected
            </span>
          ) : null}

          {member.phone_visible && member.phone ? (
            <a
              href={`tel:${member.phone}`}
              className="inline-flex items-center gap-1 rounded-lg bg-tealLight/60 px-2.5 py-1 text-[11px] font-medium text-tealDeep hover:bg-tealLight"
              title={member.phone}
            >
              <Phone className="h-3 w-3" />
              Call
            </a>
          ) : member.has_phone ? (
            <span
              className="inline-flex items-center gap-1 rounded-lg bg-ivory px-2.5 py-1 text-[11px] text-charcoal/55"
              title="Phone visibility restricted by forum administrator"
            >
              <Lock className="h-3 w-3" />
              Phone Protected
            </span>
          ) : null}
        </div>

        <span className="text-[11px] font-semibold text-tealPrimary group-hover:underline">
          View Profile →
        </span>
      </div>
    </article>
  );
}
