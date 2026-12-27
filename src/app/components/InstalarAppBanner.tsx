"use client";
import React, { useEffect, useState } from "react";

export default function InstalarAppBanner() {
  const [promptEvent, setPromptEvent] = useState<any>(null);
  const [mostrarAjudaIOS, setMostrarAjudaIOS] = useState(false);
  const [jaInstalado, setJaInstalado] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
    if (window.matchMedia("(display-mode: standalone)").matches) {
      setJaInstalado(true);
    }
    const handler = (e: any) => {
      e.preventDefault();
      setPromptEvent(e);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  if (jaInstalado) return null;

  const instalar = async () => {
    if (promptEvent) {
      promptEvent.prompt();
      const res = await promptEvent.userChoice;
      if (res.outcome === "accepted") setJaInstalado(true);
      setPromptEvent(null);
    } else {
      setMostrarAjudaIOS(!mostrarAjudaIOS);
    }
  };

  return (
    <div style={{ width: "100%", maxWidth: "460px", margin: "12px auto", textAlign: "center" }}>
      <button onClick={instalar} style={{ width: "100%", padding: "16px", backgroundColor: "#111827", color: "#FFFFFF", fontSize: "18px", fontWeight: "bold", borderRadius: "14px", border: "none", cursor: "pointer" }}>
        📲 INSTALAR APLICATIVO NO CELULAR
      </button>
      {mostrarAjudaIOS && (
        <div style={{ marginTop: "8px", padding: "14px", backgroundColor: "#FFFFFF", border: "2px solid #111827", borderRadius: "12px", fontSize: "16px", color: "#111827", lineHeight: "1.4" }}>
          <strong>Para instalar na tela inicial:</strong><br/>
          No <strong>iPhone (Safari)</strong>: toque em <em>Compartilhar (quadrado com seta)</em> e depois em <em>Adicionar à Tela de Início</em>.<br/>
          No <strong>Android (Chrome)</strong>: toque nos <em>3 pontinhos (⋮)</em> no topo e em <em>Instalar aplicativo</em>.
        </div>
      )}
    </div>
  );
}
