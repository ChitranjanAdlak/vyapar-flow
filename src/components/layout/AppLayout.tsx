import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from '@/components/sidebar/Sidebar';
import { Header } from '@/components/header/Header';
import { MobileBottomNav } from '@/components/layout/MobileBottomNav';
import { CustomerFormModal } from '@/components/forms/CustomerFormModal';
import { DeliveryFormModal } from '@/components/forms/DeliveryFormModal';
import { PaymentFormModal } from '@/components/forms/PaymentFormModal';
import { DriverTripFormModal } from '@/components/forms/DriverTripFormModal';
import { DriverPaymentFormModal } from '@/components/forms/DriverPaymentFormModal';
import { AiAssistantWidget } from '@/components/assistant/AiAssistantWidget';

export const AppLayout: React.FC = () => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [quickCustomerOpen, setQuickCustomerOpen] = useState(false);
  const [quickDeliveryOpen, setQuickDeliveryOpen] = useState(false);
  const [quickPaymentOpen, setQuickPaymentOpen] = useState(false);
  const [quickDriverTripOpen, setQuickDriverTripOpen] = useState(false);
  const [quickPayDriverOpen, setQuickPayDriverOpen] = useState(false);

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 overflow-x-hidden">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Header
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onQuickAddCustomer={() => setQuickCustomerOpen(true)}
          onQuickAddDelivery={() => setQuickDeliveryOpen(true)}
          onQuickReceivePayment={() => setQuickPaymentOpen(true)}
          onQuickAddDriverTrip={() => setQuickDriverTripOpen(true)}
          onQuickPayDriver={() => setQuickPayDriverOpen(true)}
        />

        <main className="flex-1 p-3.5 sm:p-6 lg:p-7 pb-24 lg:pb-7 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>

      <MobileBottomNav onOpenMoreMenu={() => setMobileMenuOpen(true)} />
      <AiAssistantWidget />

      <CustomerFormModal
        open={quickCustomerOpen}
        onClose={() => setQuickCustomerOpen(false)}
      />
      <DeliveryFormModal
        open={quickDeliveryOpen}
        onClose={() => setQuickDeliveryOpen(false)}
      />
      <PaymentFormModal
        open={quickPaymentOpen}
        onClose={() => setQuickPaymentOpen(false)}
      />
      <DriverTripFormModal
        open={quickDriverTripOpen}
        onClose={() => setQuickDriverTripOpen(false)}
      />
      <DriverPaymentFormModal
        open={quickPayDriverOpen}
        onClose={() => setQuickPayDriverOpen(false)}
      />
    </div>
  );
};
