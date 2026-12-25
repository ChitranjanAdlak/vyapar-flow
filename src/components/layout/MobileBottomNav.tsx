import React from 'react';
import { NavLink } from 'react-router-dom';
import { Car, LayoutDashboard, Menu, Truck, Users } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

interface MobileBottomNavProps {
  onOpenMoreMenu: () => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({ onOpenMoreMenu }) => {
  const { t } = useLanguage();

  const items = [
    { to: '/', label: t.nav.dashboard, icon: LayoutDashboard, end: true },
    { to: '/customers', label: t.nav.customers, icon: Users },
    { to: '/deliveries', label: t.nav.deliveries, icon: Truck },
    { to: '/drivers', label: t.nav.drivers, icon: Car },
  ];

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="no-print lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-5 h-16">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-1 px-1 text-[10px] font-semibold transition-colors ${
                  isActive
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`
              }
            >
              <Icon className="h-5 w-5 shrink-0" />
              <span className="truncate max-w-[68px]">{item.label}</span>
            </NavLink>
          );
        })}

        <button
          type="button"
          onClick={onOpenMoreMenu}
          className="flex flex-col items-center justify-center gap-1 px-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
        >
          <Menu className="h-5 w-5 shrink-0" />
          <span className="truncate max-w-[68px]">{t.nav.more}</span>
        </button>
      </div>
    </nav>
  );
};
