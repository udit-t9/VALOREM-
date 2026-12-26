import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Upload,
  FileText,
  DollarSign,
  Percent,
  Building2,
  Palette,
  Car,
  Receipt,
  CheckCircle2,
  XCircle,
  Clock,
  ExternalLink,
  Image as ImageIcon,
  Trash2,
} from 'lucide-react';
import clsx from 'clsx';
import toast from 'react-hot-toast';
import {
  submitProperty,
  getMySubmissions,
  getAdminPendingProperties,
  approveProperty,
  rejectProperty,
} from '../services/api';

type AssetType = 'real-estate' | 'fine-art' | 'automotive' | 'invoices';

const ASSET_TYPES: { value: AssetType; label: string; apiCategory: string; icon: typeof Building2 }[] = [
  { value: 'real-estate', label: 'Real Estate', apiCategory: 'Real Estate', icon: Building2 },
  { value: 'fine-art', label: 'Fine Art', apiCategory: 'Fine Art', icon: Palette },
  { value: 'automotive', label: 'Automotive', apiCategory: 'Luxury Automobiles', icon: Car },
  { value: 'invoices', label: 'Collectibles', apiCategory: 'Luxury Collectibles', icon: Receipt },
];

interface AssetDoc {
  id: number;
  originalFileName: string;
  documentType: 'IMAGE' | 'SUPPORTING_DOCUMENT';
  fileUrl: string;
}

interface Submission {
  id: number;
  category: string;
  title: string;
  subtitle: string;
  totalValue: number;
  totalTokens: number;
  proposedPricePerToken: number;
  yield: number;
  approvalStatus: 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED';
  listingStatus: 'UNPUBLISHED' | 'PUBLISHED' | 'ARCHIVED';
  image: string | null;
  issuer: string;
  rejectionReason: string | null;
  documents: AssetDoc[];
}

export default function IssuerPortal() {
  const [assetType, setAssetType] = useState<AssetType>('real-estate');
  const [formData, setFormData] = useState({
    assetName: '',
    subtitle: '',
    assetValue: '',
    totalTokens: '1000',
    expectedYield: '',
    lockupPeriod: '12 months',
    description: '',
  });
  const [isDragging, setIsDragging] = useState(false);
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [documentFiles, setDocumentFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const [mySubmissions, setMySubmissions] = useState<Submission[]>([]);
  const [pendingAdmin, setPendingAdmin] = useState<Submission[]>([]);
  const [rejectReasons, setRejectReasons] = useState<Record<number, string>>({});
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const savedUser = (() => {
    try {
      const raw = localStorage.getItem('valorem_user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  })();
  const isLoggedIn = Boolean(localStorage.getItem('valorem_token'));
  const isAdmin = savedUser?.role === 'ADMIN';

  const loadData = () => {
    if (!isLoggedIn) return;
    getMySubmissions()
      .then((res) => setMySubmissions(res.data || []))
      .catch(() => {});

    if (isAdmin) {
      getAdminPendingProperties()
        .then((res) => setPendingAdmin(res.data || []))
        .catch(() => {});
    }
  };

  useEffect(() => {
    loadData();
  }, [isLoggedIn, isAdmin]);

  const handleChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const addFiles = (files: FileList | File[]) => {
    const incoming = Array.from(files);
    const nextImages: File[] = [];
    const nextDocs: File[] = [];

    incoming.forEach((f) => {
      if (f.type.startsWith('image/')) {
        nextImages.push(f);
      } else if (f.type === 'application/pdf') {
        nextDocs.push(f);
      } else {
        toast.error(`Unsupported file type: ${f.name}`);
      }
    });

    if (nextImages.length) setImageFiles((prev) => [...prev, ...nextImages]);
    if (nextDocs.length) setDocumentFiles((prev) => [...prev, ...nextDocs]);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files?.length) {
      addFiles(e.dataTransfer.files);
    }
  };

  const previewPricePerToken = (() => {
    const val = parseFloat(formData.assetValue);
    const tokens = parseInt(formData.totalTokens, 10);
    if (!val || !tokens || val <= 0 || tokens <= 0) return null;
    return val / tokens;
  })();

  const handleSubmit = async () => {
    if (!isLoggedIn) {
      toast.error('Please sign in first using Connect');
      return;
    }
    if (!formData.assetName.trim()) {
      toast.error('Enter an asset name');
      return;
    }
    if (!formData.assetValue || Number(formData.assetValue) <= 0) {
      toast.error('Enter a valid property valuation');
      return;
    }
    if (!formData.totalTokens || Number(formData.totalTokens) <= 0) {
      toast.error('Enter a valid token supply');
      return;
    }
    if (imageFiles.length === 0) {
      toast.error('Upload at least one property image (JPG, PNG, or WEBP)');
      return;
    }

    const selectedType = ASSET_TYPES.find((t) => t.value === assetType);
    const payload = new FormData();
    payload.append('category', selectedType?.apiCategory || 'Real Estate');
    payload.append('title', formData.assetName.trim());
    payload.append('subtitle', formData.subtitle.trim());
    payload.append('totalValue', formData.assetValue);
    payload.append('totalTokens', formData.totalTokens);
    payload.append('yield', formData.expectedYield || '0');
    payload.append('lockupPeriod', formData.lockupPeriod || '12 months');
    payload.append('description', formData.description.trim());

    imageFiles.forEach((img) => payload.append('images', img));
    documentFiles.forEach((doc) => payload.append('documents', doc));

    setSubmitting(true);
    try {
      await submitProperty(payload);
      toast.success('Property submitted for admin approval');
      setFormData({
        assetName: '',
        subtitle: '',
        assetValue: '',
        totalTokens: '1000',
        expectedYield: '',
        lockupPeriod: '12 months',
        description: '',
      });
      setImageFiles([]);
      setDocumentFiles([]);
      loadData();
    } catch (err: any) {
      const msg =
        err.response?.data?.error ||
        err.response?.data ||
        'Submission failed';
      toast.error(typeof msg === 'string' ? msg : 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleApprove = async (id: number) => {
    setActionLoadingId(id);
    try {
      await approveProperty(id);
      toast.success('Property approved and published to Marketplace');
      loadData();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Approval failed');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleReject = async (id: number) => {
    const reason = (rejectReasons[id] || '').trim();
    if (!reason) {
      toast.error('Enter a rejection reason first');
      return;
    }
    setActionLoadingId(id);
    try {
      await rejectProperty(id, reason);
      toast.success('Property rejected');
      setRejectReasons((prev) => ({ ...prev, [id]: '' }));
      loadData();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Rejection failed');
    } finally {
      setActionLoadingId(null);
    }
  };

  const statusBadge = (status: Submission['approvalStatus']) => {
    if (status === 'APPROVED') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-mono bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
          <CheckCircle2 size={12} /> APPROVED
        </span>
      );
    }
    if (status === 'REJECTED') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-mono bg-rose-500/15 text-rose-400 border border-rose-500/30">
          <XCircle size={12} /> REJECTED
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-mono bg-amber-500/15 text-amber-400 border border-amber-500/30">
        <Clock size={12} /> PENDING APPROVAL
      </span>
    );
  };

  return (
    <div className="max-w-3xl mx-auto px-8 py-12 space-y-10">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
        {/* Header */}
        <div className="text-center space-y-3">
          <h1 className="text-4xl font-light text-white tracking-tight">List Your Property</h1>
          <p className="text-slate-400 text-lg max-w-xl mx-auto">
            Submit your real-world asset for tokenization. Once approved by an admin, it goes live directly in the Marketplace.
          </p>
        </div>

        {/* Form Container */}
        <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-8 space-y-8">
          {/* Asset Type Selection */}
          <div>
            <label className="text-xs text-slate-400 font-medium uppercase tracking-wider mb-3 block">
              Asset Category
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {ASSET_TYPES.map((type) => (
                <button
                  key={type.value}
                  type="button"
                  onClick={() => setAssetType(type.value)}
                  className={clsx(
                    'flex flex-col items-center gap-2 py-4 px-3 rounded-xl border transition-all',
                    assetType === type.value
                      ? 'bg-white text-black border-white'
                      : 'bg-zinc-800/50 text-zinc-400 border-zinc-700 hover:border-zinc-600 hover:text-white'
                  )}
                >
                  <type.icon size={22} />
                  <span className="text-xs font-medium">{type.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Valuation & Details */}
          <div className="space-y-4">
            <label className="text-xs text-slate-400 font-medium uppercase tracking-wider block">
              Valuation & Details
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-[11px] text-zinc-500 uppercase tracking-wider mb-1 block">
                  Asset Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Goa Oceanfront Villa"
                  value={formData.assetName}
                  onChange={(e) => handleChange('assetName', e.target.value)}
                  className="w-full bg-zinc-800/50 border border-zinc-700 rounded-lg px-4 py-3 text-white placeholder:text-zinc-600 text-sm focus:outline-none focus:ring-1 focus:ring-white/20"
                />
              </div>
              <div>
                <label className="text-[11px] text-zinc-500 uppercase tracking-wider mb-1 block">
                  Location / Subtitle
                </label>
                <input
                  type="text"
                  placeholder="e.g. Goa, India"
                  value={formData.subtitle}
                  onChange={(e) => handleChange('subtitle', e.target.value)}
                  className="w-full bg-zinc-800/50 border border-zinc-700 rounded-lg px-4 py-3 text-white placeholder:text-zinc-600 text-sm focus:outline-none focus:ring-1 focus:ring-white/20"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="text-[11px] text-zinc-500 uppercase tracking-wider mb-1 flex items-center gap-1 block">
                  <DollarSign size={10} /> Asset Valuation
                </label>
                <input
                  type="number"
                  min="1"
                  placeholder="1000000"
                  value={formData.assetValue}
                  onChange={(e) => handleChange('assetValue', e.target.value)}
                  className="w-full bg-zinc-800/50 border border-zinc-700 rounded-lg px-4 py-3 text-white placeholder:text-zinc-600 text-sm focus:outline-none focus:ring-1 focus:ring-white/20"
                />
              </div>
              <div>
                <label className="text-[11px] text-zinc-500 uppercase tracking-wider mb-1 block">
                  Proposed Token Supply
                </label>
                <input
                  type="number"
                  min="1"
                  placeholder="1000"
                  value={formData.totalTokens}
                  onChange={(e) => handleChange('totalTokens', e.target.value)}
                  className="w-full bg-zinc-800/50 border border-zinc-700 rounded-lg px-4 py-3 text-white placeholder:text-zinc-600 text-sm focus:outline-none focus:ring-1 focus:ring-white/20"
                />
              </div>
              <div>
                <label className="text-[11px] text-zinc-500 uppercase tracking-wider mb-1 flex items-center gap-1 block">
                  <Percent size={10} /> Expected Yield (%)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.1"
                  placeholder="12.5"
                  value={formData.expectedYield}
                  onChange={(e) => handleChange('expectedYield', e.target.value)}
                  className="w-full bg-zinc-800/50 border border-zinc-700 rounded-lg px-4 py-3 text-white placeholder:text-zinc-600 text-sm focus:outline-none focus:ring-1 focus:ring-white/20"
                />
              </div>
            </div>

            {previewPricePerToken !== null && (
              <div className="bg-zinc-800/50 border border-zinc-700/80 rounded-lg px-4 py-2.5 flex items-center justify-between text-xs font-mono">
                <span className="text-zinc-400">Est. Price Per Token (recalculated by backend)</span>
                <span className="text-emerald-400 font-semibold">
                  {previewPricePerToken.toLocaleString('en-US', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </span>
              </div>
            )}

            <div>
              <label className="text-[11px] text-zinc-500 uppercase tracking-wider mb-1 block">
                Description
              </label>
              <textarea
                placeholder="Provide details about the asset, location, condition, and ownership structure..."
                rows={3}
                value={formData.description}
                onChange={(e) => handleChange('description', e.target.value)}
                className="w-full bg-zinc-800/50 border border-zinc-700 rounded-lg px-4 py-3 text-white placeholder:text-zinc-600 text-sm focus:outline-none focus:ring-1 focus:ring-white/20 resize-none"
              />
            </div>
          </div>

          {/* Document & Image Upload */}
          <div>
            <label className="text-xs text-slate-400 font-medium uppercase tracking-wider mb-3 block">
              Property Images & Supporting Documents
            </label>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,application/pdf"
              className="hidden"
              onChange={(e) => {
                if (e.target.files) addFiles(e.target.files);
                e.target.value = '';
              }}
            />
            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={clsx(
                'border-2 border-dashed rounded-xl py-10 px-6 text-center transition-colors cursor-pointer',
                isDragging
                  ? 'border-emerald-400 bg-emerald-400/5'
                  : 'border-zinc-700 hover:border-zinc-600'
              )}
            >
              <Upload
                size={32}
                className={clsx('mx-auto mb-3', isDragging ? 'text-emerald-400' : 'text-zinc-500')}
              />
              <p className="text-sm text-slate-400 mb-1">Drag & drop files or click to browse</p>
              <p className="text-[11px] text-zinc-600">
                At least 1 image required (JPG, PNG, WEBP) · Optional PDFs for title/appraisal
              </p>
            </div>

            {(imageFiles.length > 0 || documentFiles.length > 0) && (
              <div className="mt-3 space-y-2">
                {imageFiles.map((file, i) => (
                  <div
                    key={`img-${i}`}
                    className="flex items-center justify-between bg-zinc-800/50 rounded-lg px-3 py-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <ImageIcon size={14} className="text-emerald-400 shrink-0" />
                      <span className="text-xs text-slate-300 truncate">{file.name}</span>
                      <span className="text-[10px] font-mono text-zinc-500">IMAGE</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setImageFiles((prev) => prev.filter((_, idx) => idx !== i))}
                      className="text-zinc-500 hover:text-rose-400"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
                {documentFiles.map((file, i) => (
                  <div
                    key={`doc-${i}`}
                    className="flex items-center justify-between bg-zinc-800/50 rounded-lg px-3 py-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <FileText size={14} className="text-sky-400 shrink-0" />
                      <span className="text-xs text-slate-300 truncate">{file.name}</span>
                      <span className="text-[10px] font-mono text-zinc-500">DOC</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDocumentFiles((prev) => prev.filter((_, idx) => idx !== i))}
                      className="text-zinc-500 hover:text-rose-400"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Submit Button */}
          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting}
            className="w-full bg-white text-black py-4 rounded-xl font-medium text-sm hover:bg-zinc-200 transition-colors disabled:opacity-50"
          >
            {submitting ? 'Submitting...' : 'Submit Asset for Review'}
          </button>

          <p className="text-[10px] text-zinc-600 text-center">
            {isLoggedIn
              ? 'Submissions start as PENDING_APPROVAL and appear in the Marketplace once approved.'
              : 'Sign in with Connect to submit a property.'}
          </p>
        </div>

        {/* My Submissions */}
        {isLoggedIn && mySubmissions.length > 0 && (
          <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-6 space-y-4">
            <h2 className="text-sm font-mono uppercase tracking-wider text-zinc-400">
              My Submissions ({mySubmissions.length})
            </h2>
            <div className="space-y-3">
              {mySubmissions.map((sub) => (
                <div
                  key={sub.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-zinc-800/40 border border-zinc-700/60"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {sub.image && (
                      <img
                        src={sub.image}
                        alt={sub.title}
                        className="w-12 h-12 rounded-lg object-cover shrink-0"
                      />
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-white truncate">{sub.title}</p>
                      <p className="text-xs font-mono text-zinc-400">
                        {sub.totalTokens} tokens · {sub.proposedPricePerToken?.toFixed(2)} / token
                      </p>
                      {sub.rejectionReason && (
                        <p className="text-xs text-rose-400 mt-1">
                          Reason: {sub.rejectionReason}
                        </p>
                      )}
                    </div>
                  </div>
                  {statusBadge(sub.approvalStatus)}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Admin Review Queue (ADMIN only) */}
        {isAdmin && (
          <div className="bg-zinc-900/50 border border-emerald-500/30 rounded-2xl p-6 space-y-4">
            <h2 className="text-sm font-mono uppercase tracking-wider text-emerald-400">
              Admin Review Queue ({pendingAdmin.length} pending)
            </h2>
            {pendingAdmin.length === 0 ? (
              <p className="text-xs text-zinc-500 font-mono">No submissions awaiting review.</p>
            ) : (
              <div className="space-y-4">
                {pendingAdmin.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 rounded-xl bg-zinc-950/70 border border-zinc-800 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {item.image && (
                          <img
                            src={item.image}
                            alt={item.title}
                            className="w-14 h-14 rounded-lg object-cover shrink-0"
                          />
                        )}
                        <div className="min-w-0">
                          <p className="text-white font-medium text-sm">{item.title}</p>
                          <p className="text-xs text-zinc-400">
                            {item.category} · Submitted by {item.issuer}
                          </p>
                          <p className="text-xs font-mono text-zinc-300 mt-0.5">
                            Valuation: {item.totalValue} · {item.totalTokens} tokens ·{' '}
                            {item.proposedPricePerToken?.toFixed(2)}/token
                          </p>
                        </div>
                      </div>
                      {statusBadge(item.approvalStatus)}
                    </div>

                    {item.documents?.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {item.documents.map((doc) => (
                          <a
                            key={doc.id}
                            href={doc.fileUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 text-[11px] font-mono px-2.5 py-1 rounded-md bg-zinc-800 text-zinc-300 hover:text-white border border-zinc-700"
                          >
                            {doc.documentType === 'IMAGE' ? (
                              <ImageIcon size={12} />
                            ) : (
                              <FileText size={12} />
                            )}
                            {doc.originalFileName}
                            <ExternalLink size={10} />
                          </a>
                        ))}
                      </div>
                    )}

                    <div className="flex flex-col sm:flex-row gap-2 pt-1">
                      <button
                        type="button"
                        disabled={actionLoadingId === item.id}
                        onClick={() => handleApprove(item.id)}
                        className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-semibold disabled:opacity-50"
                      >
                        Approve & Publish
                      </button>
                      <input
                        type="text"
                        placeholder="Rejection reason..."
                        value={rejectReasons[item.id] || ''}
                        onChange={(e) =>
                          setRejectReasons((prev) => ({ ...prev, [item.id]: e.target.value }))
                        }
                        className="flex-1 bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white placeholder:text-zinc-500"
                      />
                      <button
                        type="button"
                        disabled={actionLoadingId === item.id}
                        onClick={() => handleReject(item.id)}
                        className="px-4 py-2 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-300 text-xs font-semibold disabled:opacity-50"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </motion.div>
    </div>
  );
}
