import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { PullToRefresh } from '../ui/PullToRefresh';

export function AdminLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const queryClient = useQueryClient();

  function handleMenuClick() {
    if (window.innerWidth >= 1024) {
      setCollapsed((c) => !c);
    } else {
      setMobileOpen(true);
    }
  }

  const handleRefresh = async () => {
    await queryClient.invalidateQueries();
    await new Promise((r) => setTimeout(r, 350));
  };

  return (
    <div className="flex h-dvh max-h-dvh overflow-hidden bg-app transition-theme">
      <Sidebar
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
      />

      <div className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <div className="z-30 shrink-0 border-b border-token bg-surface">
          <Topbar onMenuClick={handleMenuClick} />
        </div>

        <PullToRefresh onRefresh={handleRefresh} contentClassName="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </PullToRefresh>
      </div>
    </div>
  );
}
