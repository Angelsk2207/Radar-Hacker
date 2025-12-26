
import React, { useState, useRef, useEffect } from 'react';
import { TerminalEntry } from '../types';

interface TerminalUIProps {
  entries: TerminalEntry[];
  onCommand: (cmd: string) => void;
}

const TerminalUI: React.FC<TerminalUIProps> = ({ entries, onCommand }) => {
  const [input, setInput] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [entries]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim()) {
      onCommand(input);
      setInput('');
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-900/50 rounded-lg border border-cyan-500/20 terminal-glow overflow-hidden font-mono text-sm">
      <div className="bg-slate-800/80 px-4 py-2 flex items-center justify-between border-b border-cyan-500/20">
        <div className="flex items-center space-x-2">
          <div className="w-3 h-3 rounded-full bg-red-500/80"></div>
          <div className="w-3 h-3 rounded-full bg-amber-500/80"></div>
          <div className="w-3 h-3 rounded-full bg-green-500/80"></div>
          <span className="ml-4 text-xs text-cyan-400 font-bold tracking-widest uppercase">RADAR-HACKER-KALI</span>
        </div>
        <span className="text-slate-500 text-[10px]">v4.2.0-STABLE</span>
      </div>
      
      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        {entries.map((entry, i) => (
          <div key={i} className="animate-in fade-in duration-300">
            <div className="flex items-center space-x-2 text-cyan-400">
              <span>┌──(</span>
              <span className="text-white">radar㉿kali</span>
              <span>)-[</span>
              <span className="text-blue-400">~/forensics</span>
              <span>]</span>
            </div>
            <div className="flex items-center space-x-2 mb-1">
              <span>└─$</span>
              <span className="text-white">{entry.command}</span>
            </div>
            <pre className={`whitespace-pre-wrap ml-4 ${
              entry.type === 'error' ? 'text-red-400' : 
              entry.type === 'success' ? 'text-green-400' : 
              entry.type === 'info' ? 'text-blue-300' : 'text-slate-300'
            }`}>
              {entry.output}
            </pre>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={handleSubmit} className="p-4 bg-slate-900/80 border-t border-cyan-500/20">
        <div className="flex items-center space-x-2">
          <span className="text-cyan-400">└─$</span>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="flex-1 bg-transparent border-none outline-none text-white focus:ring-0"
            placeholder="Digite um comando (ex: nmap, whois, search...)"
            autoFocus
          />
        </div>
      </form>
    </div>
  );
};

export default TerminalUI;
