import React, { useState, useEffect } from 'react';
import { adminService, AdminContentRecord } from '../../../services/adminService';
import {
  FileText,
  Search,
  Plus,
  FileDown,
  RefreshCw,
  Eye,
  Edit2,
  Trash2,
  CheckCircle2,
  AlertCircle,
  X,
  BookOpen,
  EyeIcon,
} from 'lucide-react';

const CONTENT_CATEGORIES = ['Workouts', 'Nutrition', 'Recovery', 'Exercise Science', 'Testimonials'];

export const ContentManagementPage: React.FC = () => {
  const [articles, setArticles] = useState<AdminContentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Modals state
  const [viewArticle, setViewArticle] = useState<AdminContentRecord | null>(null);
  const [editArticle, setEditArticle] = useState<AdminContentRecord | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [deleteArticleId, setDeleteArticleId] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    title: '',
    category: 'Workouts',
    author: 'Platform Editorial Team',
    role: '',
    focus: '',
    tag: '',
    readTimeMinutes: 5,
    description: '',
    body: '',
    featured: true,
    status: 'published',
  });
  const isTestimonialForm = formData.category === 'Testimonials';
  const isTestimonialEdit = editArticle?.metadata?.category === 'Testimonials';

  const fetchContent = () => adminService.getContent();

  const loadContent = async () => {
    try {
      const data = await fetchContent();
      setArticles(data);
    } catch {
      setToast({ type: 'error', message: 'Failed to retrieve article content CMS.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchContent()
      .then((data) => {
        if (active) setArticles(data);
      })
      .catch(() => {
        if (active) setToast({ type: 'error', message: 'Failed to retrieve article content CMS.' });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleRefresh = () => {
    setLoading(true);
    void loadContent();
  };

  const handleCreateArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    const isTestimonial = formData.category === 'Testimonials';
    if (!formData.title.trim()) {
      setToast({
        type: 'error',
        message: isTestimonial ? 'Testimonial author is required.' : 'Article title is required.',
      });
      return;
    }

    const slug = formData.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

    setActionLoading(true);
    try {
      await adminService.createContent({
        name: formData.title.trim(),
        title: isTestimonial ? formData.role.trim() : formData.title.trim(),
        description: formData.description.trim(),
        status: formData.status,
        metadata: isTestimonial
          ? {
              slug,
              category: 'Testimonials',
              author: formData.title.trim(),
              role: formData.role.trim(),
              focus: formData.focus.trim(),
              tag: formData.tag.trim() || 'Community Perspective',
              featured: formData.featured,
              viewsCount: 0,
              body: formData.body.trim() || formData.description.trim(),
              publishedAt: new Date().toISOString(),
            }
          : {
              slug,
              category: formData.category,
              author: formData.author,
              readTimeMinutes: Number(formData.readTimeMinutes),
              featured: formData.featured,
              viewsCount: 0,
              body: formData.body || formData.description,
              publishedAt: new Date().toISOString(),
            },
      });

      setToast({
        type: 'success',
        message: isTestimonial ? 'Testimonial published to platform CMS.' : 'Article published to platform CMS.',
      });
      setShowAddModal(false);
      setFormData({
        title: '',
        category: 'Workouts',
        author: 'Platform Editorial Team',
        role: '',
        focus: '',
        tag: '',
        readTimeMinutes: 5,
        description: '',
        body: '',
        featured: true,
        status: 'published',
      });
      setLoading(true);
      await loadContent();
    } catch {
      setToast({ type: 'error', message: 'Failed to save content.' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdateArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editArticle) return;

    setActionLoading(true);
    try {
      const isTestimonial = editArticle.metadata?.category === 'Testimonials';
      await adminService.updateContent(editArticle._id, {
        name: isTestimonial ? (editArticle.name || '') : (editArticle.name || editArticle.title || ''),
        title: isTestimonial ? (editArticle.title || '') : (editArticle.title || editArticle.name || ''),
        description: editArticle.description,
        status: editArticle.status,
        metadata: {
          ...editArticle.metadata,
        },
      });
      setToast({ type: 'success', message: isTestimonial ? 'Testimonial updated successfully.' : 'Article updated successfully.' });
      setEditArticle(null);
      setLoading(true);
      await loadContent();
    } catch {
      setToast({ type: 'error', message: 'Failed to update article.' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteArticle = async () => {
    if (!deleteArticleId) return;
    setActionLoading(true);
    try {
      await adminService.deleteContent(deleteArticleId);
      setArticles((prev) => prev.filter((a) => a._id !== deleteArticleId));
      setToast({ type: 'success', message: 'Article removed from CMS.' });
      setDeleteArticleId(null);
    } catch {
      setToast({ type: 'error', message: 'Failed to delete article.' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleExportCSV = () => {
    const exportData = articles.map((a) => ({
      ID: a._id,
      Title: a.title || a.name,
      Category: a.metadata?.category || 'General',
      Author: a.metadata?.author || 'Editorial',
      Status: a.status,
      Views: a.metadata?.viewsCount || 0,
      ReadTime: `${a.metadata?.readTimeMinutes || 5} min`,
      Published: a.createdAt ? new Date(a.createdAt).toLocaleDateString() : 'N/A',
    }));
    adminService.exportToCSV('cms-articles-directory', exportData);
  };

  // Filter & Search
  const filteredArticles = articles.filter((a) => {
    const matchesSearch =
      (a.title || a.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (a.description || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory =
      categoryFilter === 'all' ||
      (a.metadata?.category || '').toLowerCase() === categoryFilter.toLowerCase();
    const matchesStatus = statusFilter === 'all' || a.status === statusFilter;
    return matchesSearch && matchesCategory && matchesStatus;
  });

  const totalCount = articles.length;
  const publishedCount = articles.filter((a) => a.status === 'published').length;
  const totalViews = articles.reduce((sum, a) => sum + (a.metadata?.viewsCount || 0), 0);

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Toast Alert */}
      {toast && (
        <div
          className={`p-4 rounded-xl text-sm font-medium flex items-center justify-between border ${
            toast.type === 'success'
              ? 'bg-[#EBF7F1] text-[#159B65] border-[#159B65]/30'
              : 'bg-[#EBF7F1] text-[#26332D] border-[#DDE7E2]'
          }`}
        >
          <div className="flex items-center gap-2">
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{toast.message}</span>
          </div>
          <button onClick={() => setToast(null)} className="p-1 hover:opacity-75">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#26332D]">Fitness Content & Testimonials CMS</h1>
          <p className="text-sm text-[#4A5B53] mt-1">
            Publish educational articles, training guides, nutrition write-ups, and community testimonials.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-[#DDE7E2] bg-white text-[#26332D] text-xs font-semibold hover:bg-[#F4F8F6] transition shadow-sm"
          >
            <FileDown className="w-4 h-4 text-[#4A5B53]" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#159B65] text-white text-xs font-semibold hover:bg-[#159B65] transition shadow-sm"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Publish Article</span>
          </button>
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-[#DDE7E2] shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center font-bold">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#4A5B53]">Total Articles</div>
            <div className="text-2xl font-bold text-[#26332D] mt-0.5">{totalCount}</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#DDE7E2] shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center font-bold">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#4A5B53]">Published Live</div>
            <div className="text-2xl font-bold text-[#159B65] mt-0.5">{publishedCount}</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#DDE7E2] shadow-sm flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#EBF7F1] text-[#159B65] flex items-center justify-center font-bold">
            <EyeIcon className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#4A5B53]">Total Reads / Views</div>
            <div className="text-2xl font-bold text-[#159B65] mt-0.5">{totalViews}</div>
          </div>
        </div>
      </div>

      {/* Filter and Search */}
      <div className="bg-white p-4 rounded-2xl border border-[#DDE7E2] shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 text-[#4A5B53] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search articles by title, keywords..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-xs rounded-xl border border-[#DDE7E2] focus:border-[#159B65] focus:outline-none placeholder:text-[#26332D]"
          />
        </div>

        <div className="flex items-center gap-2.5 w-full md:w-auto">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs font-medium text-[#26332D] focus:border-[#159B65] outline-none"
          >
            <option value="all">All Categories</option>
            {CONTENT_CATEGORIES.map((category) => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs font-medium text-[#26332D] focus:border-[#159B65] outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
          </select>

          <button
            onClick={handleRefresh}
            className="p-2 rounded-xl border border-[#DDE7E2] hover:bg-[#F4F8F6] text-[#4A5B53] transition"
            title="Reload content"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Articles Table */}
      <div className="bg-white rounded-2xl border border-[#DDE7E2] shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center">
            <RefreshCw className="w-8 h-8 text-[#159B65] animate-spin mx-auto mb-2" />
            <p className="text-xs text-[#4A5B53] font-medium">Loading CMS articles...</p>
          </div>
        ) : filteredArticles.length === 0 ? (
          <div className="p-12 text-center">
            <FileText className="w-12 h-12 text-[#26332D] mx-auto mb-3" />
            <h3 className="text-sm font-bold text-[#26332D]">No articles found</h3>
            <p className="text-xs text-[#4A5B53] mt-1 max-w-sm mx-auto">
              Draft your first fitness article or change your query.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#DDE7E2] bg-[#F4F8F6]/60">
                  <th className="py-3 px-4 text-xs font-bold text-[#4A5B53] uppercase tracking-wider">Article Title</th>
                  <th className="py-3 px-4 text-xs font-bold text-[#4A5B53] uppercase tracking-wider whitespace-nowrap">Category</th>
                  <th className="py-3 px-4 text-xs font-bold text-[#4A5B53] uppercase tracking-wider whitespace-nowrap">Author</th>
                  <th className="py-3 px-4 text-xs font-bold text-[#4A5B53] uppercase tracking-wider whitespace-nowrap">Read Time</th>
                  <th className="py-3 px-4 text-xs font-bold text-[#4A5B53] uppercase tracking-wider">Status</th>
                  <th className="py-3 px-4 text-xs font-bold text-[#4A5B53] uppercase tracking-wider text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDE7E2] text-xs">
                {filteredArticles.map((a) => (
                  <tr key={a._id} className="hover:bg-[#F4F8F6]/50 transition">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-[#26332D]">{a.title || a.name}</div>
                      <div className="text-[11px] text-[#4A5B53] line-clamp-1 max-w-md">
                        {a.description || 'Comprehensive educational guide.'}
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded-md bg-[#EBF7F1] text-[#159B65] font-semibold text-[11px] whitespace-nowrap">
                        {a.metadata?.category || 'General'}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-[#4A5B53]">
                      {a.metadata?.author || 'Editorial'}
                    </td>

                    <td className="py-3.5 px-4 text-[#4A5B53]">
                      {a.metadata?.readTimeMinutes || 5} min read
                    </td>

                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          a.status === 'published'
                            ? 'bg-[#EBF7F1] text-[#159B65]'
                            : 'bg-[#F4F8F6] text-[#26332D]'
                        }`}
                      >
                        {a.status}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setViewArticle(a)}
                          className="p-1.5 rounded-lg border border-[#DDE7E2] hover:bg-[#F4F8F6] text-[#4A5B53] transition"
                          title="Preview Article"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setEditArticle(a)}
                          className="p-1.5 rounded-lg border border-[#DDE7E2] hover:bg-[#F4F8F6] text-[#4A5B53] transition"
                          title="Edit Article"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setDeleteArticleId(a._id)}
                          className="p-1.5 rounded-lg border border-[#DDE7E2] text-[#26332D] hover:bg-[#EBF7F1] transition"
                          title="Delete Article"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal: View Article Preview */}
      {viewArticle && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DDE7E2] max-w-lg w-full p-6 shadow-xl animate-in fade-in duration-150 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2]">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#159B65]">
                  {viewArticle.metadata?.category || 'Article'}
                </span>
                <h3 className="text-base font-bold text-[#26332D] leading-tight mt-0.5">
                  {viewArticle.title || viewArticle.name}
                </h3>
              </div>
              <button onClick={() => setViewArticle(null)} className="p-1 text-[#26332D] hover:text-[#26332D]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-4 space-y-3.5 text-xs">
              <div className="flex items-center gap-3 text-[#4A5B53] text-[11px]">
                <span>By {viewArticle.metadata?.author || 'Editorial'}</span>
                <span>•</span>
                <span>{viewArticle.metadata?.readTimeMinutes || 5} min read</span>
                <span>•</span>
                <span className="capitalize">{viewArticle.status}</span>
              </div>

              <div className="p-3 rounded-xl bg-[#F4F8F6] border border-[#DDE7E2] font-medium text-[#26332D]">
                {viewArticle.description}
              </div>

              <div className="text-[#4A5B53] leading-relaxed whitespace-pre-wrap">
                {viewArticle.metadata?.body || viewArticle.description || 'Full article text body.'}
              </div>
            </div>

            <div className="pt-3 border-t border-[#DDE7E2] flex items-center justify-end">
              <button
                onClick={() => setViewArticle(null)}
                className="px-4 py-2 rounded-xl bg-[#159B65] text-white text-xs font-semibold hover:bg-[#159B65]"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Add Article */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DDE7E2] max-w-md w-full p-6 shadow-xl animate-in fade-in duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2]">
              <h3 className="text-sm font-bold text-[#26332D]">
                {isTestimonialForm ? 'Publish New Testimonial' : 'Draft New Article'}
              </h3>
              <button onClick={() => setShowAddModal(false)} className="p-1 text-[#26332D] hover:text-[#26332D]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateArticle} className="py-4 space-y-3.5 text-xs">
              <div>
                <label className="font-bold text-[#26332D] block mb-1">
                  {isTestimonialForm ? 'Author / Speaker Name *' : 'Article Title *'}
                </label>
                <input
                  type="text"
                  required
                  placeholder={isTestimonialForm ? 'e.g. Jordan Lee' : 'e.g. The Science of Progressive Overload'}
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                />
              </div>

              {isTestimonialForm && (
                <div className="space-y-3">
                  <div>
                    <label className="font-bold text-[#26332D] block mb-1">Role / Headline</label>
                    <input
                      type="text"
                      value={formData.role}
                      onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="font-bold text-[#26332D] block mb-1">Focus</label>
                      <input
                        type="text"
                        value={formData.focus}
                        onChange={(e) => setFormData({ ...formData, focus: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-[#26332D] block mb-1">Tag</label>
                      <input
                        type="text"
                        placeholder="Community Perspective"
                        value={formData.tag}
                        onChange={(e) => setFormData({ ...formData, tag: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-[#26332D] block mb-1">Category</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                  >
                    {CONTENT_CATEGORIES.map((category) => (
                      <option key={category} value={category}>{category}</option>
                    ))}
                  </select>
                </div>

                {!isTestimonialForm && (
                  <div>
                    <label className="font-bold text-[#26332D] block mb-1">Read Time (mins)</label>
                    <input
                      type="number"
                      min={1}
                      value={formData.readTimeMinutes}
                      onChange={(e) => setFormData({ ...formData, readTimeMinutes: Number(e.target.value) })}
                      className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="font-bold text-[#26332D] block mb-1">
                  {isTestimonialForm ? 'Testimonial Quote *' : 'Summary / Excerpt'}
                </label>
                <textarea
                  rows={2}
                  required={isTestimonialForm}
                  placeholder={isTestimonialForm ? 'Published quote shown on the home page...' : 'Brief synopsis for card previews...'}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-[#26332D] block mb-1">
                  {isTestimonialForm ? 'Full Quote / Body' : 'Full Article Body'}
                </label>
                <textarea
                  rows={4}
                  placeholder={isTestimonialForm ? 'Optional longer version of this testimonial...' : 'Full markdown formatted article body...'}
                  value={formData.body}
                  onChange={(e) => setFormData({ ...formData, body: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                />
              </div>

              <div className="pt-4 border-t border-[#DDE7E2] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs font-semibold text-[#4A5B53]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-4 py-2 rounded-xl bg-[#159B65] text-white text-xs font-semibold hover:bg-[#159B65] disabled:opacity-50"
                >
                  {actionLoading ? 'Publishing...' : 'Publish to CMS'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Article */}
      {editArticle && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DDE7E2] max-w-md w-full p-6 shadow-xl animate-in fade-in duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-[#DDE7E2]">
              <h3 className="text-sm font-bold text-[#26332D]">
                {isTestimonialEdit ? 'Edit Testimonial' : 'Edit Article'}
              </h3>
              <button onClick={() => setEditArticle(null)} className="p-1 text-[#26332D] hover:text-[#26332D]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateArticle} className="py-4 space-y-3.5 text-xs">
              <div>
                <label className="font-bold text-[#26332D] block mb-1">
                  {isTestimonialEdit ? 'Author / Speaker Name' : 'Title'}
                </label>
                <input
                  type="text"
                  required
                  value={isTestimonialEdit ? (editArticle.name || '') : (editArticle.title || editArticle.name || '')}
                  onChange={(e) => setEditArticle(
                    isTestimonialEdit
                      ? {
                          ...editArticle,
                          name: e.target.value,
                          metadata: { ...(editArticle.metadata || {}), author: e.target.value },
                        }
                      : { ...editArticle, title: e.target.value, name: e.target.value },
                  )}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                />
              </div>

              {isTestimonialEdit && (
                <div className="space-y-3">
                  <div>
                    <label className="font-bold text-[#26332D] block mb-1">Role / Headline</label>
                    <input
                      type="text"
                      value={editArticle.title || ''}
                      onChange={(e) => setEditArticle({
                        ...editArticle,
                        title: e.target.value,
                        metadata: { ...(editArticle.metadata || {}), role: e.target.value },
                      })}
                      className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="font-bold text-[#26332D] block mb-1">Focus</label>
                      <input
                        type="text"
                        value={editArticle.metadata?.focus || ''}
                        onChange={(e) => setEditArticle({
                          ...editArticle,
                          metadata: { ...(editArticle.metadata || {}), focus: e.target.value },
                        })}
                        className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-[#26332D] block mb-1">Tag</label>
                      <input
                        type="text"
                        value={editArticle.metadata?.tag || ''}
                        onChange={(e) => setEditArticle({
                          ...editArticle,
                          metadata: { ...(editArticle.metadata || {}), tag: e.target.value },
                        })}
                        className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div>
                <label className="font-bold text-[#26332D] block mb-1">Status</label>
                <select
                  value={editArticle.status}
                  onChange={(e) => setEditArticle({ ...editArticle, status: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                >
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-[#26332D] block mb-1">Category</label>
                  <select
                    value={editArticle.metadata?.category || 'Workouts'}
                    onChange={(e) => setEditArticle({
                      ...editArticle,
                      metadata: { ...(editArticle.metadata || {}), category: e.target.value },
                    })}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                  >
                    {CONTENT_CATEGORIES.map((category) => (
                      <option key={category} value={category}>{category}</option>
                    ))}
                  </select>
                </div>
                {!isTestimonialEdit && (
                  <div>
                    <label className="font-bold text-[#26332D] block mb-1">Author</label>
                    <input
                      type="text"
                      value={editArticle.metadata?.author || ''}
                      onChange={(e) => setEditArticle({
                        ...editArticle,
                        metadata: { ...(editArticle.metadata || {}), author: e.target.value },
                      })}
                      className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                    />
                  </div>
                )}
              </div>

              {!isTestimonialEdit && (
                <div>
                  <label className="font-bold text-[#26332D] block mb-1">Read Time (mins)</label>
                  <input
                    type="number"
                    min={1}
                    value={editArticle.metadata?.readTimeMinutes || 5}
                    onChange={(e) => setEditArticle({
                      ...editArticle,
                      metadata: { ...(editArticle.metadata || {}), readTimeMinutes: Number(e.target.value) },
                    })}
                    className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                  />
                </div>
              )}

              <div>
                <label className="font-bold text-[#26332D] block mb-1">
                  {isTestimonialEdit ? 'Testimonial Quote' : 'Excerpt'}
                </label>
                <textarea
                  rows={3}
                  value={editArticle.description || ''}
                  onChange={(e) => setEditArticle({ ...editArticle, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-[#26332D] block mb-1">
                  {isTestimonialEdit ? 'Full Quote / Body' : 'Full Article Body'}
                </label>
                <textarea
                  rows={5}
                  value={editArticle.metadata?.body || ''}
                  onChange={(e) => setEditArticle({
                    ...editArticle,
                    metadata: { ...(editArticle.metadata || {}), body: e.target.value },
                  })}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDE7E2] focus:border-[#159B65] outline-none leading-relaxed"
                />
              </div>

              <div className="pt-4 border-t border-[#DDE7E2] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditArticle(null)}
                  className="px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs font-semibold text-[#4A5B53]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-4 py-2 rounded-xl bg-[#159B65] text-white text-xs font-semibold hover:bg-[#159B65] disabled:opacity-50"
                >
                  {actionLoading ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Modal: Delete */}
      {deleteArticleId && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DDE7E2] max-w-sm w-full p-6 shadow-xl animate-in fade-in duration-150">
            <div className="w-10 h-10 rounded-full bg-[#EBF7F1] text-[#26332D] flex items-center justify-center mb-3">
              <AlertCircle className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-[#26332D]">Delete Article?</h3>
            <p className="text-xs text-[#4A5B53] mt-1 leading-relaxed">
              This will remove the publication from the athlete knowledge center.
            </p>

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                onClick={() => setDeleteArticleId(null)}
                className="px-3 py-2 rounded-xl border border-[#DDE7E2] text-xs font-semibold text-[#4A5B53]"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteArticle}
                disabled={actionLoading}
                className="px-4 py-2 rounded-xl bg-[#26332D] text-white text-xs font-semibold hover:bg-[#26332D] disabled:opacity-50"
              >
                {actionLoading ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ContentManagementPage;
