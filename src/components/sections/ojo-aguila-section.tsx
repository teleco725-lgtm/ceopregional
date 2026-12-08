'use client';

import { OjoAguilaPlayer } from '@/components/ojo-aguila-player';

// Sección "Ojo de Águila" — reproductor grande a todo el ancho
export function OjoAguilaSection() {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <h1 className="text-lg font-bold text-foreground">Ojo de Águila</h1>
        <span className="text-xs text-muted-foreground">— Proyecto Ojos de Águila Chile</span>
      </div>
      <p className="text-sm text-muted-foreground">
        Transmisión en vivo del canal de YouTube. Si el canal no está transmitiendo, se reproducen automáticamente los últimos videos.
        El sonido se activa manualmente con el botón (los navegadores bloquean autoplay con sonido).
      </p>
      <div className="max-w-4xl">
        <OjoAguilaPlayer variant="full" />
      </div>
    </div>
  );
}
