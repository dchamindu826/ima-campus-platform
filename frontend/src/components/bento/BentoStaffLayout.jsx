import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import BentoSidebar from './BentoSidebar';
import BentoHeader from './BentoHeader';

export default function BentoStaffLayout({ loggedInUser, handleLogout }) {
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', background: 'var(--bg, #050607)' }}>
      <div className={`layout ${collapsed ? 'collapsed' : ''} ${drawerOpen ? 'drawer-open' : ''}`} id="layout">
        <div className="scrim" id="scrim" onClick={() => setDrawerOpen(false)} />
        <BentoSidebar
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed(!collapsed)}
          loggedInUser={loggedInUser}
          handleLogout={handleLogout}
          onCloseMobileDrawer={() => setDrawerOpen(false)}
        />
        <main className="content">
          <BentoHeader />
          <Outlet />
        </main>
      </div>
    </div>
  );
}
