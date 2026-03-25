import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import App from './App.tsx';
import './index.css';
import './lib/apiProxy';
import { Toaster } from "@/components/ui/toaster";
import React, { Suspense } from 'react';

// Lazy-load admin pages so they don't block the landing page
const MarketingPage = React.lazy(() => import('./pages/MarketingPage'));
const DesignPage = React.lazy(() => import('./pages/DesignPage'));

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<><App /><Toaster /></>} />
        <Route path="/marketing" element={
          <Suspense fallback={<div style={{background:'#0a0c14',color:'#fff',height:'100vh',display:'flex',alignItems:'center',justifyContent:'center',fontFamily:'Inter,sans-serif'}}>Cargando Marketing...</div>}>
            <MarketingPage />
          </Suspense>
        } />
        <Route path="/design" element={
          <Suspense fallback={<div style={{background:'#0a0c14',color:'#fff',height:'100vh',display:'flex',alignItems:'center',justifyContent:'center',fontFamily:'Inter,sans-serif'}}>Cargando Diseño...</div>}>
            <DesignPage />
          </Suspense>
        } />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
