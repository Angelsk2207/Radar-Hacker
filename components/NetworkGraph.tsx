
import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { TrafficPacket } from '../types';

interface Node extends d3.SimulationNodeDatum {
  id: string;
  type: 'host' | 'server' | 'ip' | 'incident';
  val: number;
}

interface Link extends d3.SimulationLinkDatum<Node> {
  source: string;
  target: string;
}

const NetworkGraph: React.FC = () => {
  const svgRef = useRef<SVGSVGElement>(null);
  const [traffic, setTraffic] = useState<TrafficPacket[]>([]);

  useEffect(() => {
    const interval = setInterval(() => {
      const types: any[] = ['SYN', 'ACK', 'DNS', 'HTTP', 'TLS', 'UDP'];
      const statuses: any[] = ['allowed', 'blocked', 'suspicious'];
      const newPacket: TrafficPacket = {
        id: Math.random().toString(36).substr(2, 9),
        timestamp: new Date().toLocaleTimeString(),
        source: `192.168.${Math.floor(Math.random()*255)}.${Math.floor(Math.random()*255)}`,
        destination: `10.0.0.${Math.floor(Math.random()*10)}`,
        type: types[Math.floor(Math.random() * types.length)],
        size: `${Math.floor(Math.random() * 1500)}B`,
        status: statuses[Math.floor(Math.random() * statuses.length)]
      };
      setTraffic(prev => [newPacket, ...prev].slice(0, 50));
    }, 1500);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!svgRef.current) return;

    const width = 800;
    const height = 450;

    const nodes: Node[] = [
      { id: 'RADAR_CONTROL', type: 'server', val: 15 },
      { id: '192.168.1.1', type: 'host', val: 10 },
      { id: '10.0.0.5', type: 'host', val: 8 },
      { id: 'EXTERNAL_DNS', type: 'server', val: 12 },
      { id: 'DB_CLUSTER', type: 'server', val: 14 },
      { id: 'ANOMALY_01', type: 'incident', val: 18 },
      { id: 'DARK_HUB_NODE', type: 'ip', val: 11 },
    ];

    const links: Link[] = [
      { source: 'RADAR_CONTROL', target: '192.168.1.1' },
      { source: 'RADAR_CONTROL', target: '10.0.0.5' },
      { source: '192.168.1.1', target: 'EXTERNAL_DNS' },
      { source: '10.0.0.5', target: 'DB_CLUSTER' },
      { source: 'EXTERNAL_DNS', target: 'ANOMALY_01' },
      { source: 'ANOMALY_01', target: 'DARK_HUB_NODE' },
    ];

    const svg = d3.select(svgRef.current)
      .attr('viewBox', `0 0 ${width} ${height}`)
      .attr('width', '100%')
      .attr('height', '100%');

    svg.selectAll("*").remove();

    const simulation = d3.forceSimulation<Node>(nodes)
      .force('link', d3.forceLink<Node, Link>(links).id(d => d.id).distance(120))
      .force('charge', d3.forceManyBody().strength(-400))
      .force('center', d3.forceCenter(width / 2, height / 2));

    const link = svg.append('g')
      .selectAll('line')
      .data(links)
      .enter().append('line')
      .attr('stroke', '#06b6d4')
      .attr('stroke-opacity', 0.4)
      .attr('stroke-width', 1);

    const node = svg.append('g')
      .selectAll('g')
      .data(nodes)
      .enter().append('g');

    node.append('circle')
      .attr('r', d => d.val)
      .attr('fill', d => {
        if (d.type === 'incident') return '#ef4444';
        if (d.type === 'server') return '#3b82f6';
        return '#06b6d4';
      })
      .attr('stroke', '#fff')
      .attr('stroke-width', 1.5)
      .attr('class', 'animate-pulse');

    node.append('text')
      .text(d => d.id)
      .attr('x', 12)
      .attr('y', 4)
      .attr('fill', '#94a3b8')
      .style('font-size', '10px');

    simulation.on('tick', () => {
      link
        .attr('x1', d => (d.source as any).x)
        .attr('y1', d => (d.source as any).y)
        .attr('x2', d => (d.target as any).x)
        .attr('y2', d => (d.target as any).y);

      node.attr('transform', d => `translate(${d.x},${d.y})`);
    });

    return () => simulation.stop();
  }, []);

  return (
    <div className="w-full h-full flex flex-col lg:flex-row bg-slate-950/40 rounded-lg border border-cyan-500/10 relative overflow-hidden">
      <div className="flex-1 relative">
        <div className="absolute top-2 left-2 text-[10px] uppercase text-cyan-500/50 font-bold">Real-time Topology</div>
        <svg ref={svgRef}></svg>
      </div>
      
      <div className="w-full lg:w-80 bg-slate-900/80 border-l border-cyan-500/10 flex flex-col">
        <div className="p-3 border-b border-cyan-500/10 bg-slate-950 flex justify-between items-center">
          <span className="text-[10px] font-bold text-cyan-500 uppercase tracking-widest">Traffic Monitor</span>
          <span className="text-[9px] text-slate-500">Live Packets</span>
        </div>
        <div className="flex-1 overflow-y-auto font-mono text-[9px] p-2 space-y-1">
          {traffic.map(p => (
            <div key={p.id} className="grid grid-cols-4 gap-1 p-1 rounded hover:bg-slate-800 transition-colors">
              <span className="text-slate-500">{p.timestamp}</span>
              <span className={`font-bold ${p.status === 'blocked' ? 'text-red-400' : p.status === 'suspicious' ? 'text-orange-400' : 'text-green-400'}`}>
                {p.type}
              </span>
              <span className="truncate text-slate-400">{p.source}</span>
              <span className="text-right text-cyan-500">{p.size}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default NetworkGraph;
