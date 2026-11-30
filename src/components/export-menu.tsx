'use client';

import { useState } from 'react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import {
  Download, FileSpreadsheet, FileText, Presentation, FileDown, Loader2, ChevronDown, BookMarked,
} from 'lucide-react';

type Fmt = 'excel' | 'word' | 'pptx' | 'pdf';

const FORMATS: { id: Fmt; label: string; desc: string; icon: typeof FileText; color: string }[] = [
  { id: 'excel', label: 'Excel (.xlsx)', desc: 'Datos tabulares por hoja', icon: FileSpreadsheet, color: 'text-emerald-600' },
  { id: 'word', label: 'Word (.docx)', desc: 'Informe ejecutivo', icon: FileText, color: 'text-teal-600' },
  { id: 'pptx', label: 'PowerPoint (.pptx)', desc: 'Presentación didáctica', icon: Presentation, color: 'text-amber-600' },
  { id: 'pdf', label: 'PDF (.pdf)', desc: 'Informe imprimible', icon: FileDown, color: 'text-rose-600' },
];

// La guía instructiva es un formato aparte (no datos, sino documento pedagógico)

const MANUAL = { id: 'manual-pdf' as const, label: 'Manual CEOP Regional (.pdf)', desc: 'Guía completa del sistema — VeltrixIntegra', icon: BookMarked, color: 'text-amber-700' };

export function ExportMenu() {
  const [loading, setLoading] = useState<Fmt | 'manual-pdf' | null>(null);

  const download = async (fmt: Fmt | 'manual-pdf') => {
    setLoading(fmt);
    try {
      const res = await fetch(`/api/export/${fmt}`, { method: 'GET' });
      if (!res.ok) throw new Error('Error al generar');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const filename = res.headers.get('Content-Disposition')?.match(/filename="([^"]+)"/)?.[1] ?? `CEOP-${fmt}.${fmt === 'excel' ? 'xlsx' : fmt}`;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success(`Archivo ${fmt.toUpperCase()} descargado`, {
        description: filename,
      });
    } catch (e: any) {
      toast.error('No se pudo generar el archivo', { description: String(e?.message ?? e) });
    }
    setLoading(null);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          size="sm"
          className="hidden sm:inline-flex bg-gradient-to-r from-teal-600 to-amber-500 text-white hover:opacity-90 border-0 shadow-md"
        >
          {loading ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Download className="mr-1.5 h-4 w-4" />}
          {loading ? 'Generando…' : 'Exportar'}
          <ChevronDown className="ml-1 h-3.5 w-3.5 opacity-80" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Formatos profesionales
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {FORMATS.map((f) => {
          const Icon = f.icon;
          return (
            <DropdownMenuItem
              key={f.id}
              onSelect={() => download(f.id)}
              className="cursor-pointer py-2"
            >
              <Icon className={`mr-2 h-4 w-4 ${f.color}`} />
              <div className="flex-1">
                <p className="text-sm font-medium">{f.label}</p>
                <p className="text-[11px] text-muted-foreground">{f.desc}</p>
              </div>
            </DropdownMenuItem>
          );
        })}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={() => download('manual-pdf')}
          className="cursor-pointer py-2"
        >
          <BookMarked className={`mr-2 h-4 w-4 ${MANUAL.color}`} />
          <div className="flex-1">
            <p className="text-sm font-medium">{MANUAL.label}</p>
            <p className="text-[11px] text-muted-foreground">{MANUAL.desc}</p>
          </div>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
