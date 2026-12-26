import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import clsx from 'clsx';
import { AreaChart, Area, ResponsiveContainer, Tooltip, YAxis } from 'recharts';
import { useCurrency } from '../contexts/CurrencyContext';
import { getAssets } from '../services/api';
import { generatePriceHistory, type Asset, type View } from '../data';
import ValoremLogo from './ValoremLogo';

interface MarketplaceProps {
  setView: (v: View) => void;
  setSelectedAsset: (a: Asset) => void;
}

const CATEGORIES = [
  { key: 'all', label: 'All' },
  { key: 'real-estate', label: 'Real Estate' },
  { key: 'fine-art', label: 'Fine Art' },
  { key: 'automotive', label: 'Luxury Autos' },
  { key: 'collectibles', label: 'Collectibles' },
];

const normalizeCategory = (cat?: string) =>
  (cat || '').toLowerCase().replace(/\s+/g, '-');

export default function Marketplace({ setView, setSelectedAsset }: MarketplaceProps) {
  const { formatPrice } = useCurrency();
  const [assets, setAssets] = useState<Asset[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [focusedAsset, setFocusedAsset] = useState<Asset | null>(null);

  useEffect(() => {
    getAssets()
      .then((res) => {
        const list: Asset[] = res.data || [];
        setAssets(list);
        if (list.length > 0) setFocusedAsset(list[0]);
      })
      .catch((err) => console.error(err));
  }, []);

  const filteredAssets = useMemo(() => {
    const list =
      selectedCategory === 'all'
        ? assets
        : assets.filter((a) => normalizeCategory(a.category) === selectedCategory);
    return [...list].sort((a, b) => (b.change ?? 0) - (a.change ?? 0));
  }, [assets, selectedCategory]);

  const activeAsset = focusedAsset || filteredAssets[0] || assets[0] || null;

  const categoryStats = useMemo(() => {
    const groups = new Map<string, { total: number; count: number }>();
    assets.forEach((a) => {
      const key = normalizeCategory(a.category) || 'other';
      const prev = groups.get(key) || { total: 0, count: 0 };
      groups.set(key, {
        total: prev.total + (a.change ?? 0),
        count: prev.count + 1,
      });
    });
    return Array.from(groups.entries()).map(([key, val]) => ({
      key,
      label: key.replace(/-/g, ' ').toUpperCase(),
      avgChange: val.count ? val.total / val.count : 0,
      count: val.count,
    }));
  }, [assets]);

  const chartData = useMemo(() => {
    if (!activeAsset) return [];
    const base =
      activeAsset.totalValue && activeAsset.totalTokens
        ? activeAsset.totalValue / activeAsset.totalTokens
        : activeAsset.priceEth || 10;
    return generatePriceHistory(base);
  }, [activeAsset]);

  const openAssetTrade = (asset: Asset) => {
    setSelectedAsset(asset);
    setView('asset_details');
  };

  return (
    <div
      className="min-h-[calc(100vh-4rem)] px-6 md:px-8 py-6 bg-[#05080b]"
      style={{
        backgroundImage:
          'linear-gradient(rgba(16,185,129,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(16,185,129,0.045) 1px, transparent 1px)',
        backgroundSize: '40px 40px',
      }}
    >
      <div className="max-w-[1600px] mx-auto rounded-2xl border border-zinc-800/90 bg-[#080c10]/95 backdrop-blur-xl overflow-hidden shadow-2xl">
        {/* Terminal Header */}
        <div className="px-6 py-4 border-b border-zinc-800/80 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <ValoremLogo size={24} showWordmark />
            <span className="hidden sm:inline text-xs font-mono text-zinc-500 border-l border-zinc-800 pl-3 tracking-widest">
              TRADE TERMINAL // RWA MARKETPLACE
            </span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.key}
                onClick={() => setSelectedCategory(cat.key)}
                className={clsx(
                  'px-3.5 py-1.5 rounded-full text-xs font-medium transition-all border',
                  selectedCategory === cat.key
                    ? 'bg-emerald-500 text-black border-emerald-400 shadow-[0_0_16px_rgba(16,185,129,0.35)]'
                    : 'bg-zinc-900/70 text-zinc-400 border-zinc-800 hover:text-white hover:border-zinc-700'
                )}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-4 text-xs font-mono">
            <span className="text-zinc-400 hidden xl:inline">
              ASSETS: <span className="text-white">{assets.length}</span>
            </span>
            <div className="flex items-center gap-2 text-emerald-400">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Live</span>
            </div>
          </div>
        </div>

        {/* Terminal Body */}
        <div className="p-5 grid grid-cols-1 xl:grid-cols-12 gap-5 relative">
          {/* Left Column: Category Strength + Trade Focus Card */}
          <div className="xl:col-span-4 flex flex-col gap-5">
            {/* Category Strength Panel */}
            <div className="rounded-xl bg-[#0c1117] border border-zinc-800/80 p-4 space-y-3">
              <p className="text-[11px] font-mono text-zinc-500 uppercase tracking-widest">
                Sector Flow & Momentum
              </p>
              {categoryStats.length === 0 ? (
                <p className="text-xs text-zinc-500 font-mono">Loading market feed...</p>
              ) : (
                categoryStats.map((stat) => {
                  const pos = stat.avgChange >= 0;
                  const barWidth = Math.min(100, Math.max(12, Math.abs(stat.avgChange) * 10));
                  return (
                    <button
                      key={stat.key}
                      onClick={() => setSelectedCategory(stat.key)}
                      className="w-full text-left group"
                    >
                      <div className="flex justify-between text-[11px] font-mono mb-1">
                        <span className="text-zinc-300 group-hover:text-white">
                          {stat.label}
                        </span>
                        <span className={pos ? 'text-emerald-400' : 'text-rose-400'}>
                          {pos ? '+' : ''}
                          {stat.avgChange.toFixed(1)}%
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                        <div
                          className={clsx(
                            'h-full rounded-full transition-all duration-500',
                            pos ? 'bg-emerald-500' : 'bg-rose-500'
                          )}
                          style={{ width: `${barWidth}%` }}
                        />
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* Active Trade Preview Card */}
            {activeAsset && (
              <div className="rounded-2xl bg-[#0a0f14] border border-emerald-500/35 p-5 shadow-[0_0_40px_-15px_rgba(16,185,129,0.35)] flex flex-col justify-between gap-4 flex-1">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={activeAsset.image}
                      alt={activeAsset.title}
                      className="w-12 h-12 rounded-xl object-cover border border-emerald-500/30 shrink-0"
                    />
                    <div className="min-w-0">
                      <h2 className="text-white font-semibold text-sm truncate uppercase tracking-wide">
                        {activeAsset.title}
                      </h2>
                      <p className="text-[11px] text-zinc-400 truncate">
                        {activeAsset.subtitle} · {activeAsset.category}
                      </p>
                    </div>
                  </div>
                  <span
                    className={clsx(
                      'text-xs font-mono font-semibold shrink-0',
                      (activeAsset.change ?? 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    )}
                  >
                    {(activeAsset.change ?? 0) >= 0 ? '+' : ''}
                    {activeAsset.change ?? 0}%
                  </span>
                </div>

                {/* Metrics Strip */}
                <div className="grid grid-cols-3 gap-2 font-mono">
                  <div className="bg-zinc-900/80 border border-zinc-800 rounded-lg p-2.5">
                    <p className="text-[10px] text-zinc-500">TOKEN PRICE</p>
                    <p className="text-xs text-white mt-0.5 truncate">
                      {formatPrice(activeAsset.priceEth ?? 0)}
                    </p>
                  </div>
                  <div className="bg-zinc-900/80 border border-zinc-800 rounded-lg p-2.5">
                    <p className="text-[10px] text-zinc-500">EST. APY</p>
                    <p className="text-xs text-emerald-400 mt-0.5">
                      {activeAsset.yield ?? 0}%
                    </p>
                  </div>
                  <div className="bg-zinc-900/80 border border-zinc-800 rounded-lg p-2.5">
                    <p className="text-[10px] text-zinc-500">AVAILABLE</p>
                    <p className="text-xs text-white mt-0.5 truncate">
                      {(activeAsset as any).availableTokens ?? '—'}
                    </p>
                  </div>
                </div>

                {/* Mini Price Chart */}
                <div className="h-[140px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData}>
                      <defs>
                        <linearGradient id="terminalGreen" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#10b981" stopOpacity={0.35} />
                          <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <YAxis hide domain={['auto', 'auto']} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#090d12',
                          border: '1px solid #27272a',
                          borderRadius: '8px',
                          fontSize: '11px',
                          fontFamily: 'monospace',
                        }}
                        formatter={(v: any) => [formatPrice(Number(v)), 'Price']}
                      />
                      <Area
                        type="monotone"
                        dataKey="price"
                        stroke="#10b981"
                        strokeWidth={2}
                        fill="url(#terminalGreen)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>

                {/* Actions */}
                <div className="flex gap-2.5">
                  <button
                    onClick={() => openAssetTrade(activeAsset)}
                    className="flex-1 bg-emerald-500 hover:bg-emerald-400 text-black font-semibold py-2.5 rounded-lg text-xs transition-colors"
                  >
                    Buy Tokens
                  </button>
                  <button
                    onClick={() => openAssetTrade(activeAsset)}
                    className="px-5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-white font-medium py-2.5 rounded-lg text-xs transition-colors"
                  >
                    Sell
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Center Liquidity Connector (desktop) */}
          <div className="hidden xl:flex xl:col-span-1 items-center justify-center relative">
            <div className="w-1.5 h-4/5 rounded-full bg-gradient-to-b from-emerald-500/80 via-emerald-500/20 to-rose-500/70 blur-[0.5px]" />
            <svg
              viewBox="0 0 80 400"
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full pointer-events-none opacity-65"
            >
              <path d="M40,60 C60,60 60,40 80,40" stroke="#10b981" strokeWidth="1.2" fill="none" />
              <path d="M40,120 C60,120 60,120 80,120" stroke="#10b981" strokeWidth="1.2" fill="none" />
              <path d="M40,180 C60,180 60,200 80,200" stroke="#10b981" strokeWidth="1.2" fill="none" />
              <path d="M40,260 C60,260 60,280 80,280" stroke="#f43f5e" strokeWidth="1.2" fill="none" />
              <path d="M40,320 C60,320 60,350 80,350" stroke="#f43f5e" strokeWidth="1.2" fill="none" />
            </svg>
          </div>

          {/* Right Column: Property Photo Heatmap Grid */}
          <div className="xl:col-span-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 content-start">
            {filteredAssets.map((asset) => {
              const positive = (asset.change ?? 0) >= 0;
              const isSelected = activeAsset?.id === asset.id;
              const dots = Math.min(5, Math.max(1, Math.round(Math.abs(asset.yield ?? 6) / 3)));

              return (
                <motion.div
                  key={asset.id}
                  whileHover={{ scale: 1.02 }}
                  onMouseEnter={() => setFocusedAsset(asset)}
                  onClick={() => openAssetTrade(asset)}
                  className={clsx(
                    'relative h-[168px] rounded-xl overflow-hidden cursor-pointer border transition-all group',
                    positive
                      ? isSelected
                        ? 'border-emerald-400 shadow-[0_0_24px_-6px_rgba(16,185,129,0.55)]'
                        : 'border-emerald-500/35 hover:border-emerald-400'
                      : isSelected
                      ? 'border-rose-400 shadow-[0_0_24px_-6px_rgba(244,63,94,0.5)]'
                      : 'border-rose-500/35 hover:border-rose-400'
                  )}
                >
                  {/* Real Property Image */}
                  <img
                    src={asset.image}
                    alt={asset.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />

                  {/* Translucent Emerald / Crimson Heatmap Overlay */}
                  <div
                    className={clsx(
                      'absolute inset-0',
                      positive
                        ? 'bg-gradient-to-t from-[#032419]/95 via-[#063626]/65 to-black/65'
                        : 'bg-gradient-to-t from-[#2a0710]/95 via-[#3d0a16]/65 to-black/65'
                    )}
                  />

                  {/* Content Overlay */}
                  <div className="absolute inset-0 p-3.5 flex flex-col justify-between">
                    <div>
                      <h3 className="text-xs font-semibold text-white uppercase tracking-wide truncate">
                        {asset.title}
                      </h3>
                      <p
                        className={clsx(
                          'text-xs font-mono font-medium mt-0.5',
                          positive ? 'text-emerald-400' : 'text-rose-400'
                        )}
                      >
                        {positive ? '+' : ''}
                        {asset.change ?? 0}%
                      </p>
                      {/* Signal dots */}
                      <div className="flex gap-1 mt-1.5">
                        {[1, 2, 3, 4, 5].map((d) => (
                          <span
                            key={d}
                            className={clsx(
                              'w-1.5 h-1.5 rounded-full',
                              d <= dots
                                ? positive
                                  ? 'bg-emerald-400'
                                  : 'bg-rose-400'
                                : 'bg-white/15'
                            )}
                          />
                        ))}
                      </div>
                    </div>

                    {/* Depth bars + Bottom Metric */}
                    <div className="space-y-1.5">
                      <div className="space-y-1 opacity-75">
                        <div className="h-1 w-3/5 rounded-full bg-current" style={{ color: positive ? '#10b981' : '#f43f5e' }} />
                        <div className="h-1 w-4/5 rounded-full bg-current opacity-60" style={{ color: positive ? '#10b981' : '#f43f5e' }} />
                      </div>
                      <div className="flex items-center justify-between text-[11px] font-mono pt-1 border-t border-white/10">
                        <span className="text-zinc-300 truncate max-w-[90px]">
                          {asset.subtitle}
                        </span>
                        <span className="text-white font-medium">
                          {formatPrice(asset.priceEth ?? 0)}
                        </span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}