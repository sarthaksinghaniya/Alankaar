import { useEffect, useState } from 'react';
import { Award, Calendar, FileSpreadsheet, History, LayoutDashboard, LogOut, Users } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import AdminOverviewTab from '../components/admin/AdminOverviewTab';
import AdminMembersTab from '../components/admin/AdminMembersTab';
import AdminCoreAndDuplicatesTab from '../components/admin/AdminCoreAndDuplicatesTab';
import AdminEventsGalleryTab from '../components/admin/AdminEventsGalleryTab';
import AdminExcelTab from '../components/admin/AdminExcelTab';
import AdminLogsInboxTab from '../components/admin/AdminLogsInboxTab';

const TABS = [
  { id: 'overview', label: 'Overview & Privacy', icon: LayoutDashboard },
  { id: 'members', label: 'Members Directory', icon: Users },
  { id: 'core', label: 'Core & Duplicates', icon: Award },
  { id: 'events', label: 'Events & Gallery', icon: Calendar },
  { id: 'excel', label: 'Excel Import / Export', icon: FileSpreadsheet },
  { id: 'logs', label: 'Logs & Inbox', icon: History },
];

export default function AdminDashboardPage() {
  const { admin, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [overview, setOverview] = useState(null);
  const [settings, setSettings] = useState(null);

  const loadHeaderData = () => {
    apiRequest('/api/admin/overview').then(setOverview).catch(() => {});
    apiRequest('/api/admin/settings').then(setSettings).catch(() => {});
  };

  useEffect(() => {
    loadHeaderData();
  }, []);

  return (
    <div className="min-h-[82vh] bg-ivory">
      <div className="border-b border-tealDeep/15 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-tealPrimary">
                Forum Administration System
              </span>
              <h1 className="font-serif text-3xl font-bold text-tealDeep">
                ALANKAAR Admin Dashboard
              </h1>
              <p className="text-xs text-charcoal/65">
                Signed in as <strong>{admin?.full_name}</strong> ({admin?.email})
              </p>
            </div>

            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-2 self-start rounded-full border border-charcoal/15 bg-ivory px-4 py-2 text-xs font-semibold text-charcoal hover:bg-red-50 hover:text-red-700"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            {TABS.map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
                    active
                      ? 'bg-tealDeep text-white shadow-sm'
                      : 'border border-tealDeep/15 bg-ivory text-tealDeep hover:bg-tealLight/60'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {activeTab === 'overview' && (
          <AdminOverviewTab overview={overview} settings={settings} onRefresh={loadHeaderData} />
        )}
        {activeTab === 'members' && <AdminMembersTab onDataChanged={loadHeaderData} />}
        {activeTab === 'core' && <AdminCoreAndDuplicatesTab onDataChanged={loadHeaderData} />}
        {activeTab === 'events' && <AdminEventsGalleryTab onDataChanged={loadHeaderData} />}
        {activeTab === 'excel' && <AdminExcelTab onDataChanged={loadHeaderData} />}
        {activeTab === 'logs' && <AdminLogsInboxTab />}
      </div>
    </div>
  );
}
