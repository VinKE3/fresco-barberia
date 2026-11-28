"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Camera, CameraOff, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type QrScannerBoxProps = {
  query: string;
  isSearching: boolean;
  onQueryChange: (value: string) => void;
  onSearchSubmit: (overrideQuery?: string) => void;
};

type ScannerInstance = {
  stop: () => Promise<void>;
  clear: () => void;
};

export function QrScannerBox({
  query,
  isSearching,
  onQueryChange,
  onSearchSubmit,
}: QrScannerBoxProps) {
  const readerId = useId().replace(/:/g, "-");
  const containerId = `qr-reader-${readerId}`;
  const scannerRef = useRef<ScannerInstance | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);

  async function stopCamera() {
    const instance = scannerRef.current;
    scannerRef.current = null;
    setCameraOpen(false);
    if (instance) {
      try {
        await instance.stop();
        instance.clear();
      } catch {
        // Ignorar si ya estaba detenido
      }
    }
  }

  async function startCamera() {
    setCameraOpen(true);
    try {
      const { Html5Qrcode } = await import("html5-qrcode");
      const scanner = new Html5Qrcode(containerId);
      scannerRef.current = scanner;

      await scanner.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        (decodedText) => {
          onQueryChange(decodedText);
          onSearchSubmit(decodedText);
          void stopCamera();
        },
        () => {
          // Ignorar lecturas fallidas cuadro a cuadro
        }
      );
    } catch {
      setCameraOpen(false);
      scannerRef.current = null;
      toast.error(
        "No se pudo acceder a la cámara. Puedes buscar al cliente por nombre, WhatsApp o código."
      );
    }
  }

  useEffect(() => {
    return () => {
      const instance = scannerRef.current;
      scannerRef.current = null;
      if (instance) {
        void instance.stop().catch(() => {});
      }
    };
  }, []);

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-3 size-4 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                onSearchSubmit();
              }
            }}
            placeholder="Escanea QR o busca por WhatsApp, usuario o nombre..."
            className="h-10 rounded-xl pl-9"
          />
        </div>

        <Button
          type="button"
          variant="secondary"
          disabled={isSearching}
          onClick={() => onSearchSubmit()}
          className="h-10 rounded-xl px-4 font-bold"
        >
          {isSearching ? "Buscando..." : "Buscar"}
        </Button>

        <Button
          type="button"
          variant={cameraOpen ? "destructive" : "default"}
          onClick={() => {
            if (cameraOpen) void stopCamera();
            else void startCamera();
          }}
          className="h-10 rounded-xl px-4 font-bold"
        >
          {cameraOpen ? (
            <>
              <CameraOff className="size-4" />
              Cerrar cámara
            </>
          ) : (
            <>
              <Camera className="size-4" />
              Escanear QR
            </>
          )}
        </Button>
      </div>

      <div
        id={containerId}
        className={
          cameraOpen
            ? "mx-auto max-w-xs overflow-hidden rounded-2xl border border-primary/40 bg-background p-2"
            : "hidden"
        }
      />
    </div>
  );
}
