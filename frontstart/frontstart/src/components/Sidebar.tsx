import { useState } from 'react';
import { Grid, Building2, PieChart, Plus } from 'lucide-react';
import clsx from 'clsx';
import ValoremLogo from './ValoremLogo';
import type { View } from '../data';

interface SidebarProps {
  view: View;
  setView: (v: View) => void;
}

const navItems: { icon: typeof Grid; label: string; view: View }[] = [
  { icon: Grid, label: 'Home', view: 'home' },
  { icon: Building2, label: 'Marketplace', view: 'marketplace' },
  { icon: PieChart, label: 'Portfolio', view: 'portfolio' },
  { icon: Plus, label: 'List Property', view: 'issuer_portal' },
];

export default function Sidebar({ view, setView }: SidebarProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <aside
      onMouseEnter={() => setIsExpanded(true)}
      onMouseLeave={() => setIsExpanded(false)}
      className={clsx(
        'fixed left-0 top-0 h-screen bg-[#07090d] border-r border-zinc-800/80 flex flex-col py-6 z-50 transition-all duration-300',
        isExpanded ? 'w-56' : 'w-20'
      )}
    >
      {/* Brand Logo */}
      <div
        className="px-5 mb-8 cursor-pointer flex items-center gap-3 overflow-hidden"
        onClick={() => setView('home')}
      >
        <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0">
          <ValoremLogo size={26} />
        </div>
        {isExpanded && (
          <span className="font-bold tracking-[0.18em] text-white text-sm whitespace-nowrap">
            VALOREM
          </span>
        )}
      </div>

      {/* Nav Items */}
      <nav className="flex-1 px-3 space-y-1">
        {navItems.map((item) => {
          const isActive =
            view === item.view || (item.view === 'home' && view === 'asset_details');
          return (
            <button
              key={item.view}
              onClick={() => setView(item.view)}
              className={clsx(
                'w-full flex items-center gap-3 px-3 py-3 rounded-lg transition-colors',
                isActive
                  ? 'text-emerald-400 bg-emerald-500/10 border border-emerald-500/20'
                  : 'text-zinc-400 hover:text-white hover:bg-white/5 border border-transparent'
              )}
            >
              <item.icon size={20} strokeWidth={1.5} className="shrink-0" />
              {isExpanded && (
                <span className="text-sm font-medium whitespace-nowrap">
                  {item.label}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </aside>
  );
}