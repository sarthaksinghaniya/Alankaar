import { useEffect } from 'react';
import { Building2, GraduationCap, Lock, Mail, Phone, Shield, UserCheck, X } from 'lucide-react';

export default function MemberModal({ member, onClose }) {
  useEffect(() => {
    if (!member) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [member, onClose]);

  if (!member) return null;

  const initials = (member.full_name || '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/60 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Member profile: ${member.full_name}`}
    >
      <div
        className="relative w-full max-w-lg overflow-hidden rounded-3xl border border-tealDeep/20 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-gradient-to-r from-tealDeep to-tealPrimary px-6 py-6 text-white">
          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-4 rounded-full bg-white/15 p-1.5 text-white hover:bg-white/25"
            aria-label="Close member profile"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="flex items-center gap-4">
            {member.photo_url ? (
              <img
                src={member.photo_url}
                alt={member.full_name}
                className="h-20 w-20 rounded-2xl border-2 border-white/40 object-cover shadow-md"
              />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-2xl border-2 border-white/30 bg-white/15 font-serif text-2xl font-bold text-white">
                {initials}
              </div>
            )}
            <div>
              <span className="inline-block rounded-full bg-white/20 px-3 py-0.5 text-xs font-semibold tracking-wide text-tealLight">
                {member.team}
              </span>
              <h2 className="mt-1.5 font-serif text-2xl font-bold leading-tight">
                {member.full_name}
              </h2>
              {member.designation && (
                <p className="text-sm font-medium text-tealLight">{member.designation}</p>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-4 p-6">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl bg-ivory p-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-tealPrimary">
                <GraduationCap className="h-4 w-4" />
                Course
              </div>
              <p className="mt-1 text-sm font-semibold text-charcoal">
                {member.course || 'Not specified in source record'}
              </p>
            </div>

            <div className="rounded-xl bg-ivory p-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-tealPrimary">
                <UserCheck className="h-4 w-4" />
                Academic Year
              </div>
              <p className="mt-1 text-sm font-semibold text-charcoal">
                {member.academic_year || 'Not specified in source record'}
              </p>
            </div>

            <div className="rounded-xl bg-ivory p-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-tealPrimary">
                <Building2 className="h-4 w-4" />
                Institution / College
              </div>
              <p className="mt-1 text-sm font-semibold text-charcoal">
                {member.college || 'BBD Educational Group'}
              </p>
            </div>

            <div className="rounded-xl bg-ivory p-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-tealPrimary">
                <Shield className="h-4 w-4" />
                Membership Status
              </div>
              <p className="mt-1 text-sm font-semibold capitalize text-tealDeep">
                {member.membership_status}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-tealDeep/15 bg-tealLight/25 p-4">
            <h3 className="font-serif text-base font-bold text-tealDeep">Contact Details</h3>
            <div className="mt-2.5 space-y-2 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 text-charcoal/75">
                  <Mail className="h-4 w-4 text-tealPrimary" />
                  Email
                </span>
                {member.email_visible && member.email ? (
                  <a href={`mailto:${member.email}`} className="font-medium text-tealDeep hover:underline">
                    {member.email}
                  </a>
                ) : member.has_email ? (
                  <span className="inline-flex items-center gap-1.5 text-xs text-charcoal/65">
                    <Lock className="h-3.5 w-3.5" />
                    Protected by Admin Privacy Settings
                  </span>
                ) : (
                  <span className="text-xs text-charcoal/50">Not provided in source data</span>
                )}
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 text-charcoal/75">
                  <Phone className="h-4 w-4 text-tealPrimary" />
                  Phone
                </span>
                {member.phone_visible && member.phone ? (
                  <a href={`tel:${member.phone}`} className="font-medium text-tealDeep hover:underline">
                    {member.phone}
                  </a>
                ) : member.has_phone ? (
                  <span className="inline-flex items-center gap-1.5 text-xs text-charcoal/65">
                    <Lock className="h-3.5 w-3.5" />
                    Protected by Admin Privacy Settings
                  </span>
                ) : (
                  <span className="text-xs text-charcoal/50">Not provided in source data</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
