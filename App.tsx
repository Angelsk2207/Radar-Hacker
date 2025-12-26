
import React, { useState, useEffect, useRef } from 'react';
import { AegisService } from './services/geminiService';
import { Message, TerminalEntry, ToolType, Evidence } from './types';
import TerminalUI from './components/TerminalUI';
import NetworkGraph from './components/NetworkGraph';
import BiometricsTool from './components/BiometricsTool';

const App: React.FC = () => {
  const [activeTool, setActiveTool] = useState<ToolType>(ToolType.TERMINAL);
  const [messages, setMessages] = useState<Message[]>([]);
  const [terminalEntries, setTerminalEntries] = useState<TerminalEntry[]>([]);
  const [isTyping, setIsTyping] = useState(false);

  // OSINT State
  const [osintTarget, setOsintTarget] = useState('');
  const [osintType, setOsintType] = useState<'username' | 'email' | 'ip' | 'domain'>('username');
  const [osintResult, setOsintResult] = useState<{ text: string; grounding: any[] } | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  
  const aegis = useRef(new AegisService()).current;

  useEffect(() => {
    const welcome = "Radar Hacker V1.0 - Digital Forensic Core Online.\nUse 'help' para visualizar os protocolos disponíveis.";
    setTerminalEntries([{ 
      command: 'system init --full', 
      output: welcome, 
      type: 'success' 
    }]);
    
    setMessages([{
      role: 'assistant',
      content: "Radar Hacker carregado. Módulo Biométrico e de Monitoramento de Tráfego em tempo real ativado. Como procederemos?",
      timestamp: new Date()
    }]);
  }, []);

  const handleCommand = async (cmd: string) => {
    const lowerCmd = cmd.toLowerCase().trim();
    let response = "";
    let type: 'info' | 'error' | 'success' | 'cmd' = 'info';

    if (lowerCmd === 'help') {
      response = "Protocolos:\n- nmap [target]: Escaneamento de rede\n- face [target]: Iniciar subsistema biométrico\n- osint [query]: Reconhecimento de alvo\n- netstat: Visualizar tráfego de rede\n- clear: Purge terminal history";
    } else if (lowerCmd === 'clear') {
      setTerminalEntries([]);
      return;
    } else if (lowerCmd.startsWith('face')) {
      setActiveTool(ToolType.BIOMETRICS);
      response = "Substituindo interface para Módulo Biométrico...";
    } else if (lowerCmd.startsWith('nmap')) {
      response = `SCAN START: Target located. Probing ports... \n22/ssh: OPEN\n80/http: OPEN\n443/https: OPEN\nALERT: Vulnerability detected (CVE-2023-XXXXX).`;
      type = 'success';
    } else {
      setIsTyping(true);
      try {
        const result = await aegis.chat(`[CLI-MODE] ${cmd}`, []);
        response = result.text;
      } catch (err) {
        response = "ERROR: Connection interrupted.";
        type = 'error';
      }
      setIsTyping(false);
    }

    setTerminalEntries(prev => [...prev, { command: cmd, output: response, type }]);
  };

  const handleSendMessage = async (text: string) => {
    if (!text.trim()) return;
    const userMsg: Message = { role: 'user', content: text, timestamp: new Date() };
    setMessages(prev => [...prev, userMsg]);
    setIsTyping(true);
    try {
      const result = await aegis.chat(text, []);
      setMessages(prev => [...prev, { 
        role: 'assistant', content: result.text, timestamp: new Date(),
        metadata: { grounding: result.grounding }
      }]);
    } catch (err) { console.error(err); } 
    finally { setIsTyping(false); }
  };

  const handleOSINTScan = async () => {
    if (!osintTarget.trim()) return;
    setIsScanning(true);
    setOsintResult(null);
    try {
      const result = await aegis.performOSINT(osintType, osintTarget);
      setOsintResult(result);
    } catch (err) {
      setOsintResult({ text: "CRITICAL FAILURE: Intelligence core unreachable.", grounding: [] });
    } finally { setIsScanning(false); }
  };

  return (
    <div className="flex h-screen w-full bg-[#010409] text-slate-300 overflow-hidden border border-cyan-500/20 m-0 p-0 font-mono">
      {/* Sidebar */}
      <nav className="w-16 md:w-20 bg-slate-950 border-r border-cyan-500/20 flex flex-col items-center py-6 space-y-6">
        <div className="w-10 h-10 bg-cyan-600 rounded-lg flex items-center justify-center text-slate-950 shadow-[0_0_20px_rgba(6,182,212,0.4)] mb-4">
          <i className="fa-solid fa-radar text-xl"></i>
        </div>
        
        <NavIcon icon="fa-terminal" active={activeTool === ToolType.TERMINAL} onClick={() => setActiveTool(ToolType.TERMINAL)} label="Terminal" />
        <NavIcon icon="fa-network-wired" active={activeTool === ToolType.NETWORK} onClick={() => setActiveTool(ToolType.NETWORK)} label="Network Monitoring" />
        <NavIcon icon="fa-dna" active={activeTool === ToolType.BIOMETRICS} onClick={() => setActiveTool(ToolType.BIOMETRICS)} label="Biometrics & Faces" />
        <NavIcon icon="fa-user-secret" active={activeTool === ToolType.OSINT} onClick={() => setActiveTool(ToolType.OSINT)} label="OSINT" />
        <NavIcon icon="fa-fingerprint" active={activeTool === ToolType.FORENSICS} onClick={() => setActiveTool(ToolType.FORENSICS)} label="Forensics" />

        <div className="mt-auto pb-4 flex flex-col space-y-4">
          <i className="fa-solid fa-lock text-slate-700 hover:text-green-500 cursor-pointer transition-colors"></i>
          <i className="fa-solid fa-power-off text-slate-700 hover:text-red-500 cursor-pointer transition-colors"></i>
        </div>
      </nav>

      {/* Main UI */}
      <main className="flex-1 flex flex-col min-w-0">
        <header className="h-14 border-b border-cyan-500/20 bg-slate-950 flex items-center px-6 justify-between shadow-lg z-10">
          <div className="flex items-center space-x-3">
            <h1 className="text-cyan-400 font-bold tracking-widest text-sm uppercase">Radar Hacker Terminal</h1>
            <div className="flex space-x-1">
              {[1,2,3].map(i => <div key={i} className="w-1 h-3 bg-cyan-500/30 rounded-full animate-pulse" style={{animationDelay: `${i*0.2}s`}}></div>)}
            </div>
          </div>
          <div className="flex items-center space-x-6">
            <div className="hidden lg:flex items-center space-x-2 text-[10px] text-cyan-600 font-bold">
              <i className="fa-solid fa-satellite-dish animate-bounce"></i>
              <span>GHOST-LINK ESTABLISHED</span>
            </div>
            <div className="bg-slate-900 px-3 py-1 rounded border border-slate-800 flex items-center space-x-2">
              <span className="text-[9px] text-slate-500 uppercase">System Latency:</span>
              <span className="text-[9px] text-green-500 font-bold">12ms</span>
            </div>
          </div>
        </header>

        <div className="flex-1 p-4 grid grid-cols-1 lg:grid-cols-12 gap-4 overflow-hidden relative">
          <div className="lg:col-span-8 flex flex-col space-y-4 min-h-0 bg-slate-950/20">
            {activeTool === ToolType.TERMINAL && <TerminalUI entries={terminalEntries} onCommand={handleCommand} />}
            {activeTool === ToolType.NETWORK && <NetworkGraph />}
            {activeTool === ToolType.BIOMETRICS && <BiometricsTool />}
            {activeTool === ToolType.OSINT && (
              <div className="flex-1 bg-slate-900/50 border border-cyan-500/10 rounded-lg p-6 flex flex-col min-h-0 overflow-y-auto">
                <div className="flex flex-col items-center justify-center text-center mb-6 shrink-0">
                  <h2 className="text-lg font-bold text-cyan-400 mb-2 uppercase tracking-tighter">Deep Identity Probe</h2>
                  <form 
                    onSubmit={(e) => { e.preventDefault(); handleOSINTScan(); }}
                    className="w-full max-w-xl flex flex-col md:flex-row gap-2"
                  >
                    <select value={osintType} onChange={(e: any) => setOsintType(e.target.value)} className="bg-slate-950 border border-cyan-500/30 rounded px-3 py-2 text-xs text-white">
                      <option value="username">Username</option>
                      <option value="email">Email</option>
                      <option value="ip">IP</option>
                      <option value="domain">Domain</option>
                    </select>
                    <input 
                      type="text" 
                      value={osintTarget} 
                      onChange={(e) => setOsintTarget(e.target.value)} 
                      placeholder={`Scan ${osintType}...`} 
                      className="flex-1 bg-slate-950 border border-cyan-500/30 rounded px-4 py-2 text-xs text-white outline-none focus:ring-1 focus:ring-cyan-500" 
                    />
                    <button 
                      type="submit"
                      disabled={isScanning || !osintTarget.trim()} 
                      className="bg-cyan-600 hover:bg-cyan-500 px-6 py-2 rounded text-slate-950 font-bold uppercase text-[10px] disabled:opacity-50"
                    >
                      {isScanning ? <i className="fa-solid fa-circle-notch animate-spin"></i> : 'START SCAN'}
                    </button>
                  </form>
                </div>
                {osintResult && (
                  <div className="flex-1 bg-black/60 border border-cyan-500/20 rounded p-6 text-xs text-slate-300 overflow-y-auto leading-loose">
                    {osintResult.text}
                  </div>
                )}
              </div>
            )}
            {activeTool === ToolType.FORENSICS && (
              <div className="flex-1 bg-slate-900/40 border border-cyan-500/10 rounded-lg p-6 flex items-center justify-center text-slate-600 italic">
                Aguardando carregamento de artefatos forenses...
              </div>
            )}
          </div>

          {/* AI Side Panel */}
          <div className="lg:col-span-4 flex flex-col bg-slate-900/40 border border-cyan-500/20 rounded-lg overflow-hidden backdrop-blur-sm">
            <div className="p-3 border-b border-cyan-500/10 flex items-center space-x-2">
              <i className="fa-solid fa-brain text-cyan-500"></i>
              <span className="text-[10px] font-bold text-cyan-400 uppercase tracking-widest">Radar AI Hub</span>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
              {messages.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] rounded p-3 ${msg.role === 'user' ? 'bg-cyan-500/5 border border-cyan-500/20' : 'bg-slate-800/50 border border-slate-700'}`}>
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                  </div>
                </div>
              ))}
              {isTyping && <div className="text-cyan-500 animate-pulse text-[10px]">PROCESSANDO SOLICITAÇÃO...</div>}
            </div>
            <div className="p-3 bg-black/40 border-t border-cyan-500/10">
              <form onSubmit={(e) => { e.preventDefault(); const t = (e.target as any).msg.value; if(t){ handleSendMessage(t); (e.target as any).reset(); } }} className="flex gap-2">
                <input name="msg" type="text" placeholder="Consultar IA..." className="flex-1 bg-slate-950 border border-slate-800 rounded px-3 py-2 text-[10px] outline-none focus:ring-1 focus:ring-cyan-500" />
                <button className="bg-cyan-900/30 text-cyan-400 border border-cyan-500/30 px-3 py-1 rounded text-[10px] font-bold">SEND</button>
              </form>
            </div>
          </div>
        </div>
      </main>

      {/* Footer Status Bar */}
      <footer className="fixed bottom-0 left-0 right-0 h-5 bg-cyan-950/20 border-t border-cyan-500/10 flex items-center px-4 justify-between text-[8px] font-bold text-cyan-500/70 tracking-widest z-50">
        <div className="flex space-x-6">
          <span>THREAT_LEVEL: <span className="text-orange-500">ELEVATED</span></span>
          <span>VPN: <span className="text-green-500">ACTIVE [SWEDEN_NODE]</span></span>
          <span>CPU_CORE: 24%</span>
        </div>
        <div className="flex space-x-4">
          <span className="text-slate-500">RADAR_KERNEL_V4.2</span>
          <span className="animate-pulse">DECRYPTING_TRAFFIC...</span>
        </div>
      </footer>
    </div>
  );
};

const NavIcon: React.FC<{ icon: string; active: boolean; onClick: () => void; label: string }> = ({ icon, active, onClick, label }) => (
  <button 
    onClick={onClick}
    title={label}
    className={`w-10 h-10 rounded flex items-center justify-center transition-all ${
      active ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 shadow-[0_0_10px_rgba(6,182,212,0.2)]' : 'text-slate-600 hover:text-cyan-400 hover:bg-slate-900'
    }`}
  >
    <i className={`fa-solid ${icon} text-lg`}></i>
  </button>
);

export default App;
