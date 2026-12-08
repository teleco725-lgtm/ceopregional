'use client';

import { useState } from 'react';
import { AppSidebar } from '@/components/app-sidebar';
import { AppHeader } from '@/components/app-header';
import { AppFooter } from '@/components/app-footer';
import { DashboardSection } from '@/components/sections/dashboard-section';
import { MapSection } from '@/components/sections/map-section';
import { AlertsSection } from '@/components/sections/alerts-section';
import { FibSection } from '@/components/sections/fib-section';
import { ComplianceSection } from '@/components/sections/compliance-section';
import { OjoAguilaSection } from '@/components/sections/ojo-aguila-section';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { Menu } from 'lucide-react';
import { Button } from '@/components/ui/button';

export type SectionKey =
  | 'panel'
  | 'mapa'
  | 'alertas'
  | 'fib'
  | 'cumplimiento'
  | 'ojo-aguila';

export function AppShell() {
  const [section, setSection] = useState<SectionKey>('panel');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col">
      {/* Header sticky arriba */}
      <AppHeader
        section={section}
        onMenu={() => setMobileNavOpen(true)}
        onGoTo={setSection}
      />

      <div className="flex flex-1">
        {/* Sidebar en desktop */}
        <aside className="hidden lg:block w-64 shrink-0">
          <AppSidebar
            section={section}
            onSection={setSection}
          />
        </aside>

        {/* Sidebar en mobile (sheet) */}
        <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
          <SheetContent side="left" className="w-72 p-0 border-0">
            <AppSidebar
              section={section}
              onSection={(s) => {
                setSection(s);
                setMobileNavOpen(false);
              }}
            />
          </SheetContent>
        </Sheet>

        {/* Contenido principal */}
        <main className="flex-1 min-w-0 px-4 py-5 sm:px-6 lg:px-8">
          {section === 'panel' && <DashboardSection onGoTo={setSection} />}
          {section === 'mapa' && <MapSection />}
          {section === 'alertas' && <AlertsSection />}
          {section === 'fib' && <FibSection />}
          {section === 'cumplimiento' && <ComplianceSection />}
          {section === 'ojo-aguila' && <OjoAguilaSection />}
        </main>
      </div>

      <AppFooter />
    </div>
  );
}

/** Botón de menú móvil reutilizable */
export function MobileMenuButton({ onClick }: { onClick: () => void }) {
  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={onClick}
      className="lg:hidden"
      aria-label="Abrir menú"
    >
      <Menu className="h-5 w-5" />
    </Button>
  );
}
