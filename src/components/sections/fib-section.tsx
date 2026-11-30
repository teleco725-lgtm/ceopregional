'use client';

import { useEffect, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';
import { FIB_BODIES } from '@/lib/alert-types';
import {
  FileText, Save, Search, Users, Truck, ShieldCheck, FilePlus2, Loader2,
  AlertTriangle, ExternalLink, BadgeCheck,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface Fib {
  id: string;
  fichaNumber: string;
  alertId: string | null;
  level: string;
  commune: string;
  address: string | null;
  zone: string | null;
  affectedPeople: number;
  evacuated: number;
  injured: number;
  deceased: number;
  homesAffected: number;
  servicesAffected: number;
  involvedBodies: string; // JSON
  resourcesDeployed: string; // JSON
  status: string;
  assignedTo: string | null;
  notes: string | null;
  createdAt: string;
  alert?: { id: string; title: string; source: string; category: string } | null;
}

interface FormState {
  level: string;
  commune: string;
  address: string;
  zone: string;
  affectedPeople: number;
  evacuated: number;
  injured: number;
  deceased: number;
  homesAffected: number;
  servicesAffected: number;
  involvedBodies: string[];
  resourcesDeployed: string[];
  status: string;
  assignedTo: string;
  notes: string;
}

const DEFAULT_FORM: FormState = {
  level: 'CARDINAL',
  commune: 'Viña del Mar',
  address: '',
  zone: '',
  affectedPeople: 0,
  evacuated: 0,
  injured: 0,
  deceased: 0,
  homesAffected: 0,
  servicesAffected: 0,
  involvedBodies: ['Municipalidad de Viña del Mar (DIMAO)', 'SENAPRED Regional Valparaíso'],
  resourcesDeployed: [],
  status: 'ABIERTA',
  assignedTo: '',
  notes: '',
};

const RESOURCE_TYPES = [
  'Carro bomba', 'Carro bomba pesado', 'Unidad de rescate', 'Ambulancia SAMU',
  'Patrulla Carabineros', 'Unidad CONAF', 'Vehículo municipal', 'Maquinaria pesada',
  'Ambulancia (SAMU)', 'Helicóptero', 'Lancha patrullera', 'Equipo de evaluación',
] as const;

const LEVELS = [
  { value: 'CARDINAL', label: 'Cardinal (Comunal)' },
  { value: 'INTERMEDIA', label: 'Intermedia (Regional)' },
  { value: 'BASE', label: 'Base (Nacional)' },
];

const STATUS_OPTIONS = [
  { value: 'ABIERTA', label: 'Abierta' },
  { value: 'EN_PROCESO', label: 'En proceso' },
  { value: 'CERRADA', label: 'Cerrada' },
];

export function FibSection() {
  const [form, setForm] = useState<FormState>(DEFAULT_FORM);
  const [fichas, setFichas] = useState<Fib[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [q, setQ] = useState('');

  const loadFichas = async () => {
    try {
      const r = await fetch('/api/fib-fichas');
      if (r.ok) {
        const j = await r.json();
        setFichas(j.fichas ?? []);
      }
    } catch {}
    setLoading(false);
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadFichas();
  }, []);

  const update = <K extends keyof FormState>(k: K, v: FormState[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  const toggleBody = (b: string) => {
    setForm((f) => ({
      ...f,
      involvedBodies: f.involvedBodies.includes(b)
        ? f.involvedBodies.filter((x) => x !== b)
        : [...f.involvedBodies, b],
    }));
  };

  const toggleResource = (r: string) => {
    setForm((f) => ({
      ...f,
      resourcesDeployed: f.resourcesDeployed.includes(r)
        ? f.resourcesDeployed.filter((x) => x !== r)
        : [...f.resourcesDeployed, r],
    }));
  };

  const save = async () => {
    if (!form.address && !form.zone) {
      toast.error('Indica al menos la dirección o el sector operativo');
      return;
    }
    setSaving(true);
    try {
      const r = await fetch('/api/fib-fichas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (r.ok) {
        const j = await r.json();
        toast.success(`Ficha ${j.ficha?.fichaNumber ?? ''} registrada`, {
          description: `Estado: ${form.status} · ${form.involvedBodies.length} cuerpos involucrados`,
        });
        setForm(DEFAULT_FORM);
        await loadFichas();
      } else {
        toast.error('No se pudo guardar la ficha');
      }
    } catch {
      toast.error('Error de red al guardar');
    }
    setSaving(false);
  };

  const filteredFichas = fichas.filter((f) => {
    if (!q) return true;
    const s = q.toLowerCase();
    return (
      f.fichaNumber.toLowerCase().includes(s) ||
      (f.address ?? '').toLowerCase().includes(s) ||
      (f.zone ?? '').toLowerCase().includes(s) ||
      (f.assignedTo ?? '').toLowerCase().includes(s)
    );
  });

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {/* Formulario */}
      <Card className="border-teal-200/50 dark:border-teal-800/40">
        <div className="border-b border-teal-200/50 bg-gradient-to-r from-teal-50 to-amber-50 px-4 py-3 dark:border-teal-800/40 dark:from-teal-950/40 dark:to-amber-950/20">
          <div className="flex items-center gap-2">
            <FilePlus2 className="h-4 w-4 text-teal-600" />
            <h3 className="text-sm font-semibold text-foreground">Registrar nueva ficha de registro de operativo</h3>
          </div>
          <p className="text-xs text-muted-foreground">Ficha de Informe de Bloqueo / Emergencia (SENAPRED / DS 140)</p>
        </div>

        <ScrollArea className="max-h-[calc(100vh-260px)]">
          <div className="space-y-4 p-4">
            {/* Nivel y estado */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Nivel</Label>
                <Select value={form.level} onValueChange={(v) => update('level', v)}>
                  <SelectTrigger className="h-9 bg-white/70 dark:bg-slate-900/50"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {LEVELS.map((l) => <SelectItem key={l.value} value={l.value}>{l.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Estado</Label>
                <Select value={form.status} onValueChange={(v) => update('status', v)}>
                  <SelectTrigger className="h-9 bg-white/70 dark:bg-slate-900/50"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {STATUS_OPTIONS.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Comuna / dirección / sector */}
            <div className="grid grid-cols-1 gap-3">
              <div>
                <Label className="text-xs">Comuna</Label>
                <Input value={form.commune} onChange={(e) => update('commune', e.target.value)} className="h-9 bg-white/70 dark:bg-slate-900/50" />
              </div>
              <div>
                <Label className="text-xs">Dirección / lugar</Label>
                <Input value={form.address} onChange={(e) => update('address', e.target.value)} placeholder="Ej: 15 Norte 1234, Viña del Mar" className="h-9 bg-white/70 dark:bg-slate-900/50" />
              </div>
              <div>
                <Label className="text-xs">Sector operativo / zona</Label>
                <Input value={form.zone} onChange={(e) => update('zone', e.target.value)} placeholder="Ej: Reñaca Alto - quebrada 4" className="h-9 bg-white/70 dark:bg-slate-900/50" />
              </div>
            </div>

            {/* Personas afectadas */}
            <div>
              <Label className="text-xs flex items-center gap-1"><Users className="h-3 w-3" /> Personas</Label>
              <div className="grid grid-cols-3 gap-2">
                <NumField label="Damnif." value={form.affectedPeople} onChange={(v) => update('affectedPeople', v)} />
                <NumField label="Evacuad." value={form.evacuated} onChange={(v) => update('evacuated', v)} />
                <NumField label="Heridos" value={form.injured} onChange={(v) => update('injured', v)} />
                <NumField label="Fallec." value={form.deceased} onChange={(v) => update('deceased', v)} />
                <NumField label="Viviend." value={form.homesAffected} onChange={(v) => update('homesAffected', v)} />
                <NumField label="Servicios" value={form.servicesAffected} onChange={(v) => update('servicesAffected', v)} />
              </div>
            </div>

            {/* Cuerpos involucrados */}
            <div>
              <Label className="text-xs flex items-center gap-1"><ShieldCheck className="h-3 w-3" /> Cuerpos involucrados ({form.involvedBodies.length})</Label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 mt-1.5 max-h-44 overflow-y-auto rounded-md border border-teal-100 p-2 dark:border-teal-900/50">
                {FIB_BODIES.map((b) => (
                  <label key={b} className="flex items-center gap-2 text-xs cursor-pointer">
                    <Checkbox
                      checked={form.involvedBodies.includes(b)}
                      onCheckedChange={() => toggleBody(b)}
                    />
                    <span className="truncate">{b}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Recursos desplegados */}
            <div>
              <Label className="text-xs flex items-center gap-1"><Truck className="h-3 w-3" /> Recursos desplegados ({form.resourcesDeployed.length})</Label>
              <div className="flex flex-wrap gap-1.5 mt-1.5">
                {RESOURCE_TYPES.map((r) => {
                  const active = form.resourcesDeployed.includes(r);
                  return (
                    <button
                      key={r}
                      type="button"
                      onClick={() => toggleResource(r)}
                      className={cn(
                        'rounded-full px-2.5 py-1 text-[11px] font-medium border transition-all',
                        active
                          ? 'bg-teal-600 text-white border-teal-700'
                          : 'bg-white text-foreground border-teal-200 hover:bg-teal-50 dark:bg-slate-900/50 dark:border-teal-800/50'
                      )}
                    >
                      {r}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Encargado y notas */}
            <div className="grid grid-cols-1 gap-3">
              <div>
                <Label className="text-xs">Encargado / fiscalizador</Label>
                <Input value={form.assignedTo} onChange={(e) => update('assignedTo', e.target.value)} placeholder="Nombre y cargo" className="h-9 bg-white/70 dark:bg-slate-900/50" />
              </div>
              <div>
                <Label className="text-xs">Notas</Label>
                <Textarea
                  value={form.notes}
                  onChange={(e) => update('notes', e.target.value)}
                  placeholder="Observaciones, decisiones, siguiente informe..."
                  rows={3}
                  className="bg-white/70 dark:bg-slate-900/50"
                />
              </div>
            </div>

            <Button
              onClick={save}
              disabled={saving}
              className="w-full bg-gradient-to-r from-teal-600 to-amber-500 text-white hover:opacity-90"
            >
              {saving ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Save className="mr-1 h-4 w-4" />}
              {saving ? 'Guardando…' : 'Registrar ficha de registro de operativo'}
            </Button>
          </div>
        </ScrollArea>
      </Card>

      {/* Listado */}
      <Card className="border-teal-200/50 dark:border-teal-800/40">
        <div className="border-b border-teal-200/50 bg-gradient-to-r from-teal-50 to-amber-50 px-4 py-3 dark:border-teal-800/40 dark:from-teal-950/40 dark:to-amber-950/20">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-teal-600" />
              <h3 className="text-sm font-semibold text-foreground">Fichas registradas</h3>
              <Badge variant="outline" className="text-[10px]">{fichas.length}</Badge>
            </div>
            <div className="relative w-40">
              <Search className="absolute left-2 top-1/2 h-3 w-3 -translate-y-1/2 text-muted-foreground" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar..." className="pl-7 h-8 text-xs bg-white/70 dark:bg-slate-900/50" />
            </div>
          </div>
        </div>
        <ScrollArea className="max-h-[calc(100vh-260px)]">
          <div className="divide-y divide-teal-100/60 dark:divide-teal-800/30">
            {loading ? (
              <p className="p-4 text-center text-sm text-muted-foreground">Cargando fichas…</p>
            ) : filteredFichas.length === 0 ? (
              <div className="p-8 text-center">
                <FileText className="mx-auto h-10 w-10 text-muted-foreground/40" />
                <p className="mt-2 text-sm text-muted-foreground">Aún no hay fichas de registro de operativo registradas</p>
                <p className="text-xs text-muted-foreground/70">Completa el formulario para crear la primera</p>
              </div>
            ) : (
              filteredFichas.map((f) => {
                const bodies = safeParse(f.involvedBodies, []) as string[];
                const resources = safeParse(f.resourcesDeployed, []) as string[];
                const statusColor: Record<string, string> = {
                  ABIERTA: 'bg-amber-500/15 text-amber-700 border-amber-400/40 dark:text-amber-300',
                  EN_PROCESO: 'bg-cyan-500/15 text-cyan-700 border-cyan-400/40 dark:text-cyan-300',
                  CERRADA: 'bg-emerald-500/15 text-emerald-700 border-emerald-400/40 dark:text-emerald-300',
                };
                return (
                  <div key={f.id} className="p-4 hover:bg-teal-50/40 dark:hover:bg-teal-950/20">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-teal-700 dark:text-teal-300">{f.fichaNumber}</span>
                          <Badge variant="outline" className={cn('text-[10px] h-5', statusColor[f.status] ?? statusColor.ABIERTA)}>
                            {f.status}
                          </Badge>
                          <Badge variant="secondary" className="text-[10px] h-5">{f.level}</Badge>
                        </div>
                        <p className="mt-1 text-sm font-medium text-foreground truncate">
                          {f.address || f.zone || f.commune}
                        </p>
                        {f.zone && <p className="text-[11px] text-muted-foreground">{f.zone}</p>}
                      </div>
                      <span className="text-[10px] text-muted-foreground shrink-0">
                        {new Date(f.createdAt).toLocaleDateString('es-CL', { day: '2-digit', month: 'short' })}
                      </span>
                    </div>

                    {/* Resumen afectados */}
                    <div className="mt-2 grid grid-cols-6 gap-1 text-center text-[10px]">
                      <Stat label="Damnif." value={f.affectedPeople} />
                      <Stat label="Evacuad." value={f.evacuated} />
                      <Stat label="Heridos" value={f.injured} />
                      <Stat label="Fallec." value={f.deceased} />
                      <Stat label="Viviend." value={f.homesAffected} />
                      <Stat label="Serv." value={f.servicesAffected} />
                    </div>

                    {/* Cuerpos */}
                    {bodies.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {bodies.slice(0, 4).map((b) => (
                          <span key={b} className="rounded-full bg-teal-100/60 px-1.5 py-0.5 text-[10px] text-teal-800 dark:bg-teal-950/40 dark:text-teal-200">
                            {b}
                          </span>
                        ))}
                        {bodies.length > 4 && (
                          <span className="text-[10px] text-muted-foreground">+{bodies.length - 4} más</span>
                        )}
                      </div>
                    )}

                    {/* Recursos */}
                    {resources.length > 0 && (
                      <div className="mt-1 flex flex-wrap gap-1">
                        {resources.map((r) => (
                          <span key={r} className="inline-flex items-center gap-1 rounded-full bg-amber-100/60 px-1.5 py-0.5 text-[10px] text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                            <Truck className="h-2.5 w-2.5" /> {r}
                          </span>
                        ))}
                      </div>
                    )}

                    {f.assignedTo && (
                      <p className="mt-2 text-[11px] text-muted-foreground">Fiscaliza: {f.assignedTo}</p>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </ScrollArea>
      </Card>

      {/* Links oficiales: denuncias y validación */}
      <div className="lg:col-span-2 mt-2">
        <Card className="p-4 border-blue-200/50 dark:border-blue-800/40 bg-blue-50/30 dark:bg-blue-950/10">
          <div className="flex flex-col sm:flex-row items-stretch gap-3">
            <a
              href="http://denunciasfibe.cl/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 rounded-xl border border-red-300/60 bg-white px-4 py-3 transition-all hover:shadow-md hover:border-red-400 dark:bg-slate-900/50"
            >
              <AlertTriangle className="h-5 w-5 text-red-600 shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground">Denunciar irregularidad</p>
                <p className="text-[11px] text-muted-foreground">Si detecta una anomalía, haga su denuncia aquí</p>
              </div>
              <ExternalLink className="h-3.5 w-3.5 text-muted-foreground shrink-0 ml-auto" />
            </a>
            <a
              href="https://mifibe.gob.cl/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 rounded-xl border border-teal-300/60 bg-white px-4 py-3 transition-all hover:shadow-md hover:border-teal-400 dark:bg-slate-900/50"
            >
              <BadgeCheck className="h-5 w-5 text-teal-600 shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground">Validar información</p>
                <p className="text-[11px] text-muted-foreground">Valide y consulte el estado de trámites oficiales</p>
              </div>
              <ExternalLink className="h-3.5 w-3.5 text-muted-foreground shrink-0 ml-auto" />
            </a>
          </div>
        </Card>
      </div>
    </div>
  );
}

function safeParse(s: string | null | undefined, fallback: unknown): unknown {
  if (!s) return fallback;
  try { return JSON.parse(s); } catch { return fallback; }
}

function NumField({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <div className="rounded-md bg-teal-50/50 dark:bg-teal-950/20 p-1.5">
      <p className="text-[9px] uppercase tracking-wide text-muted-foreground">{label}</p>
      <Input
        type="number"
        min={0}
        value={value}
        onChange={(e) => onChange(Math.max(0, parseInt(e.target.value || '0', 10)))}
        className="h-7 border-0 bg-transparent px-0 text-sm font-bold text-foreground focus-visible:ring-0"
      />
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className={cn('rounded-md py-0.5', value > 0 ? 'bg-amber-50/60 dark:bg-amber-950/20' : 'bg-muted/30')}>
      <p className="text-[9px] uppercase text-muted-foreground">{label}</p>
      <p className={cn('font-bold', value > 0 ? 'text-amber-700 dark:text-amber-300' : 'text-muted-foreground')}>{value}</p>
    </div>
  );
}
