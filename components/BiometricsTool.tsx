
import React, { useState, useRef, useEffect } from 'react';
import { AegisService } from '../services/geminiService';

const BiometricsTool: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [streamActive, setStreamActive] = useState(false);
  const [scanResult, setScanResult] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [targetDescription, setTargetDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const aegis = new AegisService();

  useEffect(() => {
    if (streamActive) {
      navigator.mediaDevices.getUserMedia({ video: true })
        .then(stream => {
          if (videoRef.current) videoRef.current.srcObject = stream;
        })
        .catch(err => console.error("Camera access denied", err));
    } else {
      const stream = videoRef.current?.srcObject as MediaStream;
      stream?.getTracks().forEach(track => track.stop());
    }
  }, [streamActive]);

  const captureAndAnalyze = async () => {
    if (!videoRef.current || !canvasRef.current) return;
    setIsAnalyzing(true);
    setScanResult(null);

    const context = canvasRef.current.getContext('2d');
    canvasRef.current.width = videoRef.current.videoWidth;
    canvasRef.current.height = videoRef.current.videoHeight;
    context?.drawImage(videoRef.current, 0, 0);
    const imageData = canvasRef.current.toDataURL('image/jpeg');

    try {
      const result = await aegis.analyzeFace(imageData);
      setScanResult(result);
    } catch (err) {
      setScanResult("ERRO CRÍTICO: Falha na triangulação biométrica via hardware.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const analyzeDescription = async () => {
    if (!targetDescription.trim() || isAnalyzing) return;
    setIsAnalyzing(true);
    setScanResult(null);

    try {
      const result = await aegis.analyzeFace(undefined, targetDescription);
      setScanResult(result);
    } catch (err) {
      setScanResult("ERRO CRÍTICO: Falha na busca por descrição heurística.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const analyzeArtifact = async () => {
    if ((!previewUrl && !imageUrl) || isAnalyzing) return;
    setIsAnalyzing(true);
    setScanResult(null);

    try {
      let imageData = previewUrl;
      
      // If user provided a URL, we try to tell Gemini to look at it via search tool
      // or if we can fetch it (risky due to CORS)
      if (!previewUrl && imageUrl) {
        const result = await aegis.analyzeFace(undefined, `Analise este rosto localizado na URL: ${imageUrl}. Realize uma busca reversa e identifique o sujeito.`);
        setScanResult(result);
      } else if (previewUrl) {
        const result = await aegis.analyzeFace(previewUrl);
        setScanResult(result);
      }
    } catch (err) {
      setScanResult("ERRO CRÍTICO: Falha no processamento de artefato externo.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      analyzeDescription();
    }
  };

  return (
    <div className="flex-1 flex flex-col space-y-4 min-h-0 overflow-y-auto p-4 scrollbar-hide">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        
        {/* Camera Feed Section */}
        <div className="bg-slate-900/50 border border-cyan-500/20 rounded-lg p-4 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-[10px] font-bold text-cyan-400 uppercase tracking-widest flex items-center">
              <i className="fa-solid fa-camera mr-2"></i> Real-time Surveillance
            </h3>
            <button 
              onClick={() => setStreamActive(!streamActive)}
              className={`px-3 py-1 rounded text-[9px] font-bold uppercase transition-all ${
                streamActive ? 'bg-red-500/20 text-red-400 border border-red-500/30' : 'bg-green-500/20 text-green-400 border border-green-500/30'
              }`}
            >
              {streamActive ? 'OFFLINE' : 'ONLINE'}
            </button>
          </div>
          
          <div className="aspect-video bg-black rounded border border-slate-800 relative overflow-hidden group">
            {streamActive ? (
              <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-slate-700">
                <i className="fa-solid fa-video-slash text-2xl mb-2"></i>
                <span className="text-[8px] uppercase font-bold tracking-tighter">Terminal Feed Disconnected</span>
              </div>
            )}
            {streamActive && (
              <div className="absolute inset-0 pointer-events-none border-[1px] border-cyan-500/20">
                <div className="absolute top-2 left-2 w-4 h-4 border-t border-l border-cyan-500/50"></div>
                <div className="absolute top-2 right-2 w-4 h-4 border-t border-r border-cyan-500/50"></div>
                <div className="absolute bottom-2 left-2 w-4 h-4 border-b border-l border-cyan-500/50"></div>
                <div className="absolute bottom-2 right-2 w-4 h-4 border-b border-r border-cyan-500/50"></div>
                <div className="absolute top-1/2 left-0 w-full h-[0.5px] bg-cyan-500/10"></div>
              </div>
            )}
          </div>

          <button 
            disabled={!streamActive || isAnalyzing}
            onClick={captureAndAnalyze}
            className="mt-4 w-full bg-cyan-600 hover:bg-cyan-500 disabled:opacity-30 text-slate-950 py-2 rounded font-bold uppercase text-[10px] transition-all"
          >
            {isAnalyzing ? <i className="fa-solid fa-circle-notch animate-spin mr-2"></i> : <i className="fa-solid fa-scanner mr-2"></i>}
            Capture & Scan
          </button>
        </div>

        {/* Artifact Upload Section */}
        <div className="bg-slate-900/50 border border-cyan-500/20 rounded-lg p-4 flex flex-col">
          <h3 className="text-[10px] font-bold text-cyan-400 uppercase tracking-widest mb-4 flex items-center">
            <i className="fa-solid fa-upload mr-2"></i> Evidence Artifacts
          </h3>
          <div className="flex-1 flex flex-col space-y-3">
            <div 
              onClick={() => fileInputRef.current?.click()}
              className="flex-1 border border-dashed border-slate-700 rounded bg-slate-800/20 flex flex-col items-center justify-center p-4 cursor-pointer hover:border-cyan-500/40 transition-colors"
            >
              {previewUrl ? (
                <img src={previewUrl} alt="Preview" className="max-h-24 rounded object-contain border border-slate-700" />
              ) : (
                <>
                  <i className="fa-solid fa-file-image text-slate-600 text-xl mb-1"></i>
                  <span className="text-[9px] text-slate-500 uppercase font-bold tracking-tighter">Upload File</span>
                </>
              )}
              <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept="image/*" />
            </div>
            
            <div className="relative">
              <input 
                type="text" 
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="Paste Image URL..."
                className="w-full bg-slate-950 border border-cyan-500/10 rounded px-3 py-2 text-[10px] text-slate-300 focus:ring-1 focus:ring-cyan-500 outline-none"
              />
            </div>

            <button 
              disabled={(!previewUrl && !imageUrl) || isAnalyzing}
              onClick={analyzeArtifact}
              className="w-full bg-slate-800 hover:bg-cyan-600 hover:text-slate-950 disabled:opacity-30 py-2 rounded font-bold uppercase text-[10px] transition-all"
            >
              Cross-Reference Artifact
            </button>
          </div>
        </div>

        {/* Global Tracker Section */}
        <div className="bg-slate-900/50 border border-cyan-500/20 rounded-lg p-4 flex flex-col">
          <h3 className="text-[10px] font-bold text-cyan-400 uppercase tracking-widest mb-4 flex items-center">
            <i className="fa-solid fa-globe mr-2"></i> Global Identity Tracker
          </h3>
          <p className="text-[9px] text-slate-500 mb-3 uppercase tracking-tighter">
            Análise heurística de sujeitos em redes abertas e dark web.
          </p>
          <textarea 
            value={targetDescription}
            onChange={(e) => setTargetDescription(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Descreva traços faciais, marcas, localizações prováveis..."
            className="flex-1 bg-slate-950 border border-cyan-500/10 rounded p-3 text-[10px] outline-none focus:ring-1 focus:ring-cyan-500/50 resize-none mb-3 text-slate-300 scrollbar-hide"
          />
          <button 
            disabled={!targetDescription.trim() || isAnalyzing}
            onClick={analyzeDescription}
            className="w-full bg-slate-700 hover:bg-cyan-600 hover:text-slate-950 disabled:opacity-30 py-2 rounded font-bold uppercase text-[10px] transition-all"
          >
            Deep Search Profile
          </button>
        </div>
      </div>

      <canvas ref={canvasRef} className="hidden" />

      {/* Analysis Result */}
      {(scanResult || isAnalyzing) && (
        <div className="bg-[#020617] border border-cyan-500/20 rounded-lg p-6 font-mono text-[11px] min-h-[150px] overflow-y-auto animate-in fade-in slide-in-from-bottom-2 terminal-glow">
          <div className="flex items-center justify-between border-b border-cyan-500/20 pb-2 mb-4">
            <div className="flex items-center space-x-2">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-pulse"></span>
              <span className="text-cyan-500 font-bold uppercase tracking-widest">Biometric Intelligence Report</span>
            </div>
            {isAnalyzing && <span className="text-cyan-400 text-[9px] animate-pulse">ANALYZING TARGET...</span>}
          </div>
          {isAnalyzing ? (
            <div className="space-y-2 opacity-50">
              <div className="h-3 bg-slate-800 rounded w-full animate-pulse"></div>
              <div className="h-3 bg-slate-800 rounded w-3/4 animate-pulse"></div>
              <div className="h-3 bg-slate-800 rounded w-5/6 animate-pulse"></div>
              <div className="h-3 bg-slate-800 rounded w-1/2 animate-pulse"></div>
            </div>
          ) : (
            <div className="whitespace-pre-wrap leading-relaxed text-slate-300">
              {scanResult}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default BiometricsTool;
