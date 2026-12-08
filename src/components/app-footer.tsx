'use client';

import { ShieldCheck, Scale, FileText, Database, Mail, Building2 } from 'lucide-react';
import { COMPLIANCE_COUNT } from '@/lib/compliance-catalog';

/**
 * Footer sticky - empujado al fondo por min-h-screen flex-col en AppShell.
 * Muestra el marco legal aplicable, el nombre del sistema y la firma de
 * Veltrix Integral como ecosistema digital responsable del desarrollo.
 */
export function AppFooter() {
  return (
    <footer className="mt-auto border-t border-teal-200/60 bg-gradient-to-r from-teal-50/80 to-amber-50/80 backdrop-blur-md dark:border-teal-800/40 dark:from-slate-900/80 dark:to-teal-950/40">
      <div className="px-4 sm:px-6 lg:px-8 py-3">
        {/* Fila 1: nombre del sistema + marco legal */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-teal-600" />
            <span className="font-semibold text-foreground">CEOP Regional</span>
            <span className="hidden sm:inline">·</span>
            <span className="hidden sm:inline">
              Centro de Operaciones de Emergencias · Región de Valparaíso
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="inline-flex items-center gap-1 font-medium text-foreground cursor-pointer">
              <Scale className="h-3 w-3" />
              {COMPLIANCE_COUNT} normas cumplidas
            </span>
            <span className="hidden sm:inline">·</span>
            <span className="hidden sm:inline-flex items-center gap-1">
              <ShieldCheck className="h-3 w-3" />
              Ley 21.663 Ciberseguridad
            </span>
            <span className="hidden sm:inline-flex items-center gap-1">
              <Database className="h-3 w-3" />
              Ley 19.628 Datos
            </span>
            <span className="hidden sm:inline-flex items-center gap-1">
              <FileText className="h-3 w-3" />
              DS 140 · Operativo
            </span>
          </div>
        </div>

        {/* Fila 2: firma de Veltrix */}
        <div className="mt-2 flex flex-col sm:flex-row items-center justify-between gap-1 border-t border-teal-200/40 pt-2 dark:border-teal-800/30">
          <div className="flex items-center gap-2 text-[11px]">
            <Building2 className="h-3.5 w-3.5 text-amber-600" />
            <span className="font-semibold text-foreground">
              Veltrix Integral · Ecosistema Digital 360
            </span>
            <span className="text-muted-foreground">— Desarrollo y soporte tecnológico</span>
          </div>
          <a
            href="mailto:veltrixintegra@gmail.com"
            className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-teal-700 dark:hover:text-teal-300 transition-colors"
          >
            <Mail className="h-3.5 w-3.5" />
            veltrixintegra@gmail.com
          </a>
        </div>
      </div>
    </footer>
  );
}
