"use client";
import React, { useEffect, useRef, useState } from "react";

export default function CameraRemedioPage() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [cameraAtiva, setCameraAtiva] = useState(false);
  const [lendo, setLendo] = useState(false);
  const [resultado, setResultado] = useState<any>(null);

  const falar = (texto: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const msg = new SpeechSynthesisUtterance(texto);
    msg.lang = "pt-BR";
    msg.rate = 0.92;
    window.speechSynthesis.speak(msg);
  };

  useEffect(() => {
    let stream: MediaStream | null = null;
    async function iniciar() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          setCameraAtiva(true);
        }
      } catch {
        setCameraAtiva(false);
      }
    }
    iniciar();
    return () => {
      if (stream) stream.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const enviarImagem = async (base64: string) => {
    setLendo(true);
    setResultado(null);
    falar("Lendo o remédio, aguarde um instante.");
    try {
      const res = await fetch("/api/identificar-remedio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64: base64 }),
      });
      const data = await res.json();
      setResultado(data);
      if (data?.textoParaFalar) falar(data.textoParaFalar);
    } catch {
      const erroTxt = "Tive um problema na conexão. Tente novamente.";
      setResultado({ nome: "Erro", paraQueServe: erroTxt, textoParaFalar: erroTxt });
      falar(erroTxt);
    } finally {
      setLendo(false);
    }
  };

  const capturarDaCamera = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    enviarImagem(canvas.toDataURL("image/jpeg", 0.85));
  };

  const capturarArquivo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") enviarImagem(reader.result);
    };
    reader.readAsDataURL(file);
  };

  return (
    <main style={{ minHeight: "100vh", backgroundColor: "#FEFCE8", padding: "16px", fontFamily: "sans-serif", display: "flex", flexDirection: "column", alignItems: "center" }}>
      <a href="/" style={{ alignSelf: "stretch", textAlign: "center", padding: "16px", backgroundColor: "#E5E7EB", color: "#111827", fontSize: "22px", fontWeight: "bold", borderRadius: "12px", textDecoration: "none", marginBottom: "16px" }}>
        🏠 VOLTAR AO INÍCIO
      </a>

      <h1 style={{ fontSize: "26px", fontWeight: "900", color: "#111827", textAlign: "center", marginBottom: "12px" }}>
        Aponte para a caixa do remédio
      </h1>

      <div style={{ width: "100%", maxWidth: "480px", borderRadius: "16px", overflow: "hidden", backgroundColor: "#000", marginBottom: "16px" }}>
        <video ref={videoRef} autoPlay playsInline muted style={{ width: "100%", display: cameraAtiva ? "block" : "none", maxHeight: "340px", objectFit: "cover" }} />
        <canvas ref={canvasRef} style={{ display: "none" }} />
      </div>

      {cameraAtiva && (
        <button onClick={capturarDaCamera} disabled={lendo} style={{ width: "100%", maxWidth: "480px", padding: "26px 20px", backgroundColor: lendo ? "#9CA3AF" : "#15803D", color: "#FFF", fontSize: "26px", fontWeight: "900", borderRadius: "16px", border: "none", cursor: "pointer", marginBottom: "12px" }}>
          {lendo ? "⏳ LENDO REMÉDIO..." : "📸 LER ESTE REMÉDIO"}
        </button>
      )}

      <label style={{ width: "100%", maxWidth: "480px", padding: "20px", backgroundColor: "#1D4ED8", color: "#FFF", fontSize: "22px", fontWeight: "bold", borderRadius: "16px", textAlign: "center", cursor: "pointer", marginBottom: "16px", boxSizing: "border-box" }}>
        📷 TIRAR FOTO DO REMÉDIO
        <input type="file" accept="image/*" capture="environment" onChange={capturarArquivo} style={{ display: "none" }} />
      </label>

      {resultado && (
        <div style={{ width: "100%", maxWidth: "480px", backgroundColor: "#FFFFFF", border: "4px solid #15803D", borderRadius: "16px", padding: "20px", marginTop: "8px" }}>
          <p style={{ fontSize: "28px", fontWeight: "900", color: "#111827", margin: "0 0 12px 0" }}>{resultado.nome}</p>
          <p style={{ fontSize: "22px", color: "#1F2937", margin: "0 0 12px 0", lineHeight: "1.4" }}>{resultado.paraQueServe}</p>
          {resultado.comoTomar && <p style={{ fontSize: "20px", fontWeight: "bold", color: "#15803D", margin: "0 0 16px 0" }}>{resultado.comoTomar}</p>}
          <button onClick={() => falar(resultado.textoParaFalar)} style={{ width: "100%", padding: "22px", backgroundColor: "#D97706", color: "#FFF", fontSize: "24px", fontWeight: "900", borderRadius: "14px", border: "none", cursor: "pointer" }}>
            🔊 OUVIR DE NOVO
          </button>
        </div>
      )}
    </main>
  );
}
