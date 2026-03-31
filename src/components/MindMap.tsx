import React, { useMemo } from 'react';
import ReactFlow, { 
  Background, 
  Controls, 
  Node, 
  Edge,
  Handle,
  Position,
  ConnectionLineType
} from 'reactflow';
import 'reactflow/dist/style.css';

interface MindMapProps {
  data: string; // Mermaid format or simplified format
}

const CustomNode = ({ data }: any) => (
  <div className="px-4 py-2 shadow-lg rounded-xl bg-white dark:bg-gray-800 border-2 border-brand-500 dark:border-brand-400 min-w-[120px] text-center">
    <Handle type="target" position={Position.Top} className="!bg-brand-500" />
    <div className="text-sm font-bold text-gray-900 dark:text-gray-50">{data.label}</div>
    <Handle type="source" position={Position.Bottom} className="!bg-brand-500" />
  </div>
);

const nodeTypes = {
  custom: CustomNode,
};

export const MindMap: React.FC<MindMapProps> = ({ data }) => {
  const { nodes, edges } = useMemo(() => {
    const lines = data.split('\n').filter(l => l.includes('-->') || l.includes('->'));
    const nodesMap = new Map<string, Node>();
    const edgesList: Edge[] = [];

    lines.forEach((line, idx) => {
      const parts = line.split(/-->|->/).map(p => p.trim().replace(/\[|\]|\(|\)/g, ''));
      if (parts.length === 2) {
        const [source, target] = parts;
        
        if (!nodesMap.has(source)) {
          nodesMap.set(source, {
            id: source,
            type: 'custom',
            data: { label: source },
            position: { x: Math.random() * 400, y: Math.random() * 400 },
          });
        }
        
        if (!nodesMap.has(target)) {
          nodesMap.set(target, {
            id: target,
            type: 'custom',
            data: { label: target },
            position: { x: Math.random() * 400, y: Math.random() * 400 },
          });
        }

        edgesList.push({
          id: `e-${idx}`,
          source,
          target,
          type: ConnectionLineType.Bezier,
          animated: true,
          style: { stroke: '#F27D26', strokeWidth: 2 },
        });
      }
    });

    return { nodes: Array.from(nodesMap.values()), edges: edgesList };
  }, [data]);

  return (
    <div className="w-full h-[400px] bg-gray-50 dark:bg-gray-900/50 rounded-2xl overflow-hidden border border-gray-200 dark:border-gray-800">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        fitView
        className="bg-dots-gray-200 dark:bg-dots-gray-800"
      >
        <Background color="#aaa" gap={20} />
        <Controls />
      </ReactFlow>
    </div>
  );
};
