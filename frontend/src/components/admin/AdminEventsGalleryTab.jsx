import { useEffect, useState } from 'react';
import { Archive, Calendar, Edit3, Eye, EyeOff, ImagePlus, Plus, Trash2, Upload, X } from 'lucide-react';
import { apiRequest } from '../../api/client';

const ALBUMS = [
  'Event Albums',
  'Group Photographs',
  'Campus Photographs',
  'Artistic Work',
  'Behind the Scenes',
  'Media Documentation',
];

export default function AdminEventsGalleryTab({ onDataChanged }) {
  const [events, setEvents] = useState([]);
  const [gallery, setGallery] = useState([]);
  const [showEventForm, setShowEventForm] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [evForm, setEvForm] = useState({
    title: '',
    category: '',
    description: '',
    event_date: '',
    venue: '',
    highlights: '',
    participating_teams: '',
    visual_direction: 'editorial',
    display_order: 10,
    is_published: true,
  });

  const [galForm, setGalForm] = useState({
    title: '',
    album: 'Event Albums',
    caption: '',
    event_id: '',
    is_featured: false,
  });
  const [galFile, setGalFile] = useState(null);
  const [uploadingGal, setUploadingGal] = useState(false);

  const [editingGalleryItem, setEditingGalleryItem] = useState(null);
  const [galEditForm, setGalEditForm] = useState({
    title: '',
    album: 'Event Albums',
    caption: '',
    event_id: '',
    is_featured: false,
    is_published: true,
  });

  const loadAll = () => {
    apiRequest('/api/admin/events').then(setEvents).catch(() => {});
    apiRequest('/api/admin/gallery').then(setGallery).catch(() => {});
  };

  useEffect(() => {
    loadAll();
  }, []);

  const openCreateEvent = () => {
    setEditingEvent(null);
    setEvForm({
      title: '',
      category: '',
      description: '',
      event_date: '',
      venue: '',
      highlights: '',
      participating_teams: '',
      visual_direction: 'editorial',
      display_order: 10,
      is_published: true,
    });
    setShowEventForm(true);
  };

  const openEditEvent = (ev) => {
    setEditingEvent(ev);
    setEvForm({
      title: ev.title,
      category: ev.category,
      description: ev.description,
      event_date: ev.event_date || '',
      venue: ev.venue || '',
      highlights: (ev.highlights || []).join('\n'),
      participating_teams: (ev.participating_teams || []).join(', '),
      visual_direction: ev.visual_direction || 'editorial',
      display_order: ev.display_order ?? 10,
      is_published: ev.is_published,
    });
    setShowEventForm(true);
  };

  const saveEvent = async (e) => {
    e.preventDefault();
    const payload = {
      title: evForm.title,
      category: evForm.category,
      description: evForm.description,
      event_date: evForm.event_date || null,
      venue: evForm.venue || null,
      highlights: evForm.highlights.split('\n').map((s) => s.trim()).filter(Boolean),
      participating_teams: evForm.participating_teams.split(',').map((s) => s.trim()).filter(Boolean),
      visual_direction: evForm.visual_direction,
      display_order: Number(evForm.display_order) || 10,
      is_published: evForm.is_published,
    };
    if (editingEvent) {
      await apiRequest(`/api/admin/events/${editingEvent.id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
    } else {
      await apiRequest('/api/admin/events', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    }
    setShowEventForm(false);
    loadAll();
    onDataChanged?.();
  };

  const togglePublishEvent = async (ev) => {
    await apiRequest(`/api/admin/events/${ev.id}`, {
      method: 'PUT',
      body: JSON.stringify({ is_published: !ev.is_published }),
    });
    loadAll();
    onDataChanged?.();
  };

  const toggleArchiveEvent = async (ev) => {
    await apiRequest(`/api/admin/events/${ev.id}`, {
      method: 'PUT',
      body: JSON.stringify({ is_archived: !ev.is_archived }),
    });
    loadAll();
    onDataChanged?.();
  };

  const uploadEventPhotos = async (eventId, fileList) => {
    if (!fileList || fileList.length === 0) return;
    const fd = new FormData();
    Array.from(fileList).forEach((f) => fd.append('files', f));
    await apiRequest(`/api/admin/events/${eventId}/photos`, { method: 'POST', body: fd });
    loadAll();
    onDataChanged?.();
  };

  const deleteEventPhoto = async (eventId, photoId) => {
    await apiRequest(`/api/admin/events/${eventId}/photos/${photoId}`, { method: 'DELETE' });
    loadAll();
    onDataChanged?.();
  };

  const uploadGalleryItem = async (e) => {
    e.preventDefault();
    if (!galFile) return;
    setUploadingGal(true);
    try {
      const fd = new FormData();
      fd.append('file', galFile);
      fd.append('title', galForm.title);
      fd.append('album', galForm.album);
      if (galForm.caption) fd.append('caption', galForm.caption);
      if (galForm.event_id) fd.append('event_id', galForm.event_id);
      fd.append('is_featured', String(galForm.is_featured));
      await apiRequest('/api/admin/gallery', { method: 'POST', body: fd });
      setGalForm({ title: '', album: 'Event Albums', caption: '', event_id: '', is_featured: false });
      setGalFile(null);
      loadAll();
      onDataChanged?.();
    } finally {
      setUploadingGal(false);
    }
  };

  const openEditGallery = (g) => {
    setEditingGalleryItem(g);
    setGalEditForm({
      title: g.title || '',
      album: g.album || 'Event Albums',
      caption: g.caption || '',
      event_id: g.event_id ? String(g.event_id) : '',
      is_featured: Boolean(g.is_featured),
      is_published: Boolean(g.is_published),
    });
  };

  const saveEditGallery = async (e) => {
    e.preventDefault();
    if (!editingGalleryItem) return;
    await apiRequest(`/api/admin/gallery/${editingGalleryItem.id}`, {
      method: 'PUT',
      body: JSON.stringify({
        title: galEditForm.title,
        album: galEditForm.album,
        caption: galEditForm.caption || null,
        event_id: galEditForm.event_id ? Number(galEditForm.event_id) : null,
        is_featured: galEditForm.is_featured,
        is_published: galEditForm.is_published,
      }),
    });
    setEditingGalleryItem(null);
    loadAll();
    onDataChanged?.();
  };

  const deleteGalleryItem = async (id) => {
    await apiRequest(`/api/admin/gallery/${id}`, { method: 'DELETE' });
    loadAll();
    onDataChanged?.();
  };

  return (
    <div className="space-y-8">
      {/* Events Management */}
      <div className="rounded-2xl border border-tealDeep/12 bg-white p-6 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-tealPrimary" />
            <h2 className="font-serif text-2xl font-bold text-tealDeep">Event Management</h2>
          </div>
          <button
            type="button"
            onClick={openCreateEvent}
            className="inline-flex items-center gap-1.5 rounded-full bg-tealDeep px-4 py-2 text-xs font-semibold text-white hover:bg-tealPrimary"
          >
            <Plus className="h-4 w-4" /> Create New Event
          </button>
        </div>

        {showEventForm && (
          <form onSubmit={saveEvent} className="mt-5 rounded-2xl border border-tealDeep/15 bg-ivory p-5 space-y-3 text-xs">
            <h3 className="font-serif text-xl font-bold text-tealDeep">
              {editingEvent ? `Edit Event: ${editingEvent.title}` : 'Create Event'}
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                required
                placeholder="Event Title *"
                value={evForm.title}
                onChange={(e) => setEvForm({ ...evForm, title: e.target.value })}
                className="rounded-xl border border-charcoal/15 bg-white px-3 py-2"
              />
              <input
                required
                placeholder="Category (e.g., Fine Arts / Cultural Activity) *"
                value={evForm.category}
                onChange={(e) => setEvForm({ ...evForm, category: e.target.value })}
                className="rounded-xl border border-charcoal/15 bg-white px-3 py-2"
              />
              <input
                placeholder="Event Date (optional — leave blank if unverified)"
                value={evForm.event_date}
                onChange={(e) => setEvForm({ ...evForm, event_date: e.target.value })}
                className="rounded-xl border border-charcoal/15 bg-white px-3 py-2"
              />
              <input
                placeholder="Venue (optional)"
                value={evForm.venue}
                onChange={(e) => setEvForm({ ...evForm, venue: e.target.value })}
                className="rounded-xl border border-charcoal/15 bg-white px-3 py-2"
              />
              <select
                value={evForm.visual_direction}
                onChange={(e) => setEvForm({ ...evForm, visual_direction: e.target.value })}
                className="rounded-xl border border-charcoal/15 bg-white px-3 py-2"
              >
                <option value="editorial">Visual Theme: Editorial</option>
                <option value="photography">Visual Theme: Photography</option>
                <option value="digital">Visual Theme: Digital / Frontend</option>
                <option value="institutional">Visual Theme: Institutional</option>
                <option value="fine-arts">Visual Theme: Fine Arts</option>
              </select>
              <input
                type="number"
                placeholder="Display Order"
                value={evForm.display_order}
                onChange={(e) => setEvForm({ ...evForm, display_order: e.target.value })}
                className="rounded-xl border border-charcoal/15 bg-white px-3 py-2"
              />
            </div>
            <textarea
              required
              rows={3}
              placeholder="Event Description *"
              value={evForm.description}
              onChange={(e) => setEvForm({ ...evForm, description: e.target.value })}
              className="w-full rounded-xl border border-charcoal/15 bg-white px-3 py-2"
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <textarea
                rows={2}
                placeholder="Highlights (one per line)"
                value={evForm.highlights}
                onChange={(e) => setEvForm({ ...evForm, highlights: e.target.value })}
                className="rounded-xl border border-charcoal/15 bg-white px-3 py-2"
              />
              <input
                placeholder="Participating Teams (comma-separated)"
                value={evForm.participating_teams}
                onChange={(e) => setEvForm({ ...evForm, participating_teams: e.target.value })}
                className="rounded-xl border border-charcoal/15 bg-white px-3 py-2"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowEventForm(false)}
                className="rounded-full border border-charcoal/15 bg-white px-4 py-2 font-semibold"
              >
                Cancel
              </button>
              <button type="submit" className="rounded-full bg-tealDeep px-5 py-2 font-semibold text-white">
                {editingEvent ? 'Update Event' : 'Create Event'}
              </button>
            </div>
          </form>
        )}

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {events.map((ev) => (
            <div key={ev.id} className="rounded-2xl border border-charcoal/10 bg-ivory/60 p-4 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-bold uppercase tracking-wider text-tealPrimary">{ev.category}</span>
                  <h3 className="font-serif text-xl font-bold text-tealDeep">{ev.title}</h3>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => togglePublishEvent(ev)}
                    className="rounded-lg border border-charcoal/15 bg-white p-1.5"
                    title={ev.is_published ? 'Hide from public' : 'Publish to public'}
                  >
                    {ev.is_published ? <Eye className="h-3.5 w-3.5 text-emerald-700" /> : <EyeOff className="h-3.5 w-3.5 text-charcoal/50" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleArchiveEvent(ev)}
                    className="rounded-lg border border-charcoal/15 bg-white p-1.5"
                    title={ev.is_archived ? 'Restore event' : 'Archive event'}
                  >
                    <Archive className={`h-3.5 w-3.5 ${ev.is_archived ? 'text-amber-600' : 'text-charcoal/60'}`} />
                  </button>
                </div>
              </div>
              <p className="mt-2 line-clamp-2 text-charcoal/75">{ev.description}</p>

              {ev.photos?.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {ev.photos.map((p) => (
                    <div key={p.id} className="relative group">
                      <img src={p.image_url} alt={p.caption || ev.title} className="h-12 w-16 rounded-lg object-cover border border-charcoal/10" />
                      <button
                        type="button"
                        onClick={() => deleteEventPhoto(ev.id, p.id)}
                        className="absolute -right-1 -top-1 hidden group-hover:flex h-4 w-4 items-center justify-center rounded-full bg-red-600 text-white text-[10px]"
                        title="Remove photo from event"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-charcoal/10 pt-3">
                <span className="text-charcoal/60">
                  {ev.photos?.length || 0} photos · {ev.is_archived ? 'Archived' : ev.is_published ? 'Published' : 'Hidden'}
                </span>
                <div className="flex items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-tealDeep/25 bg-white px-3 py-1 font-semibold text-tealDeep hover:bg-tealLight/50">
                    <ImagePlus className="h-3.5 w-3.5" />
                    Add Photos
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => uploadEventPhotos(ev.id, e.target.files)}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => openEditEvent(ev)}
                    className="rounded-full bg-tealDeep px-3 py-1 font-semibold text-white"
                  >
                    Edit Event
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Gallery Management */}
      <div className="rounded-2xl border border-tealDeep/12 bg-white p-6 shadow-card">
        <h2 className="font-serif text-2xl font-bold text-tealDeep">Media Gallery Manager</h2>

        <form onSubmit={uploadGalleryItem} className="mt-4 grid gap-3 rounded-2xl bg-ivory p-4 text-xs sm:grid-cols-12">
          <input
            required
            placeholder="Photo Title *"
            value={galForm.title}
            onChange={(e) => setGalForm({ ...galForm, title: e.target.value })}
            className="rounded-xl border border-charcoal/15 bg-white px-3 py-2 sm:col-span-3"
          />
          <select
            value={galForm.album}
            onChange={(e) => setGalForm({ ...galForm, album: e.target.value })}
            className="rounded-xl border border-charcoal/15 bg-white px-3 py-2 sm:col-span-2"
          >
            {ALBUMS.map((a) => (
              <option key={a} value={a}>{a}</option>
            ))}
          </select>
          <select
            value={galForm.event_id}
            onChange={(e) => setGalForm({ ...galForm, event_id: e.target.value })}
            className="rounded-xl border border-charcoal/15 bg-white px-3 py-2 sm:col-span-2"
          >
            <option value="">No Linked Event</option>
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>{ev.title}</option>
            ))}
          </select>
          <input
            placeholder="Caption (optional)"
            value={galForm.caption}
            onChange={(e) => setGalForm({ ...galForm, caption: e.target.value })}
            className="rounded-xl border border-charcoal/15 bg-white px-3 py-2 sm:col-span-3"
          />
          <label className="flex cursor-pointer items-center justify-center gap-1 rounded-xl border border-dashed border-tealDeep/35 bg-white px-3 py-2 font-semibold text-tealDeep sm:col-span-2">
            <Upload className="h-3.5 w-3.5" />
            <span className="truncate">{galFile ? galFile.name : 'Choose Photo *'}</span>
            <input
              type="file"
              required
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => setGalFile(e.target.files?.[0] || null)}
            />
          </label>
          <div className="sm:col-span-12 flex justify-end">
            <button
              type="submit"
              disabled={uploadingGal}
              className="rounded-full bg-tealDeep px-5 py-2 font-semibold text-white hover:bg-tealPrimary disabled:opacity-60"
            >
              {uploadingGal ? 'Uploading...' : 'Upload to Gallery'}
            </button>
          </div>
        </form>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {gallery.map((g) => (
            <div key={g.id} className="overflow-hidden rounded-2xl border border-charcoal/10 bg-ivory/50 text-xs">
              <img src={g.image_url} alt={g.title} className="aspect-[4/3] w-full object-cover" />
              <div className="p-3">
                <p className="text-[10px] font-bold uppercase text-tealPrimary">{g.album}</p>
                <p className="mt-0.5 font-semibold text-charcoal truncate">{g.title}</p>
                <div className="mt-2 flex justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEditGallery(g)}
                    className="inline-flex items-center gap-1 rounded-lg border border-tealDeep/20 bg-white px-2 py-1 text-[11px] font-semibold text-tealDeep hover:bg-tealLight/50"
                  >
                    <Edit3 className="h-3 w-3" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteGalleryItem(g.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-3 w-3" /> Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Edit Gallery Item Modal */}
      {editingGalleryItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl text-xs">
            <div className="flex items-center justify-between border-b border-charcoal/10 pb-3">
              <h3 className="font-serif text-2xl font-bold text-tealDeep">Edit Gallery Photo</h3>
              <button type="button" onClick={() => setEditingGalleryItem(null)} className="rounded-full p-1 hover:bg-ivory">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={saveEditGallery} className="mt-4 space-y-3">
              <div>
                <label className="font-semibold text-charcoal/75">Title *</label>
                <input
                  required
                  value={galEditForm.title}
                  onChange={(e) => setGalEditForm({ ...galEditForm, title: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-charcoal/15 px-3 py-2"
                />
              </div>
              <div>
                <label className="font-semibold text-charcoal/75">Album</label>
                <select
                  value={galEditForm.album}
                  onChange={(e) => setGalEditForm({ ...galEditForm, album: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-charcoal/15 px-3 py-2"
                >
                  {ALBUMS.map((a) => (
                    <option key={a} value={a}>{a}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-semibold text-charcoal/75">Linked Event</label>
                <select
                  value={galEditForm.event_id}
                  onChange={(e) => setGalEditForm({ ...galEditForm, event_id: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-charcoal/15 px-3 py-2"
                >
                  <option value="">No Linked Event</option>
                  {events.map((ev) => (
                    <option key={ev.id} value={ev.id}>{ev.title}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-semibold text-charcoal/75">Caption</label>
                <textarea
                  rows={2}
                  value={galEditForm.caption}
                  onChange={(e) => setGalEditForm({ ...galEditForm, caption: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-charcoal/15 px-3 py-2"
                />
              </div>
              <div className="flex gap-4 pt-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={galEditForm.is_featured}
                    onChange={(e) => setGalEditForm({ ...galEditForm, is_featured: e.target.checked })}
                    className="accent-tealDeep"
                  />
                  <span>Featured</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={galEditForm.is_published}
                    onChange={(e) => setGalEditForm({ ...galEditForm, is_published: e.target.checked })}
                    className="accent-tealDeep"
                  />
                  <span>Published</span>
                </label>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingGalleryItem(null)}
                  className="rounded-full border border-charcoal/15 px-4 py-2 font-semibold"
                >
                  Cancel
                </button>
                <button type="submit" className="rounded-full bg-tealDeep px-5 py-2 font-semibold text-white">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
