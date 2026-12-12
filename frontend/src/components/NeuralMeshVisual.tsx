import { motion } from "framer-motion";

const NODES = [
  { id: "doc1", x: 48, y: 42, r: 16, label: "PDF", color: "#8B5CF6" },
  { id: "doc2", x: 52, y: 158, r: 15, label: "DOCX", color: "#3B82F6" },
  { id: "doc3", x: 165, y: 36, r: 14, label: "XLSX", color: "#34D399" },
  { id: "core", x: 155, y: 105, r: 26, label: "AI", color: "#22D3EE" },
  { id: "vec", x: 262, y: 54, r: 16, label: "VEC", color: "#EC4899" },
  { id: "cite", x: 256, y: 156, r: 17, label: "CITE", color: "#8B5CF6" },
];

const EDGES: Array<[number, number]> = [
  [0, 3],
  [1, 3],
  [2, 3],
  [3, 4],
  [3, 5],
  [4, 5],
  [0, 2],
];

export function NeuralMeshVisual({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={`relative flex items-center justify-center ${
        compact ? "w-52 h-36" : "w-72 h-48"
      }`}
      aria-hidden="true"
    >
      <div className="absolute inset-4 rounded-full bg-gradient-to-tr from-violet-500/20 via-cyan-400/15 to-pink-500/15 blur-2xl" />
      <svg
        viewBox="0 0 310 200"
        className="w-full h-full relative z-10 overflow-visible"
      >
        <defs>
          <linearGradient id="meshEdgeGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#8B5CF6" stopOpacity="0.85" />
            <stop offset="50%" stopColor="#22D3EE" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#EC4899" stopOpacity="0.7" />
          </linearGradient>
          <radialGradient id="coreHalo" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#8B5CF6" stopOpacity="0" />
          </radialGradient>
        </defs>

        <motion.circle
          cx={155}
          cy={105}
          r={56}
          fill="url(#coreHalo)"
          animate={{ scale: [0.94, 1.08, 0.94], opacity: [0.6, 0.95, 0.6] }}
          transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
        />

        {EDGES.map(([aIdx, bIdx], idx) => {
          const a = NODES[aIdx];
          const b = NODES[bIdx];
          return (
            <g key={`${a.id}-${b.id}`}>
              <line
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke="url(#meshEdgeGrad)"
                strokeOpacity={0.35}
                strokeWidth={1.5}
              />
              <motion.circle
                r={2.5}
                fill="#22D3EE"
                animate={{
                  cx: [a.x, b.x],
                  cy: [a.y, b.y],
                  opacity: [0, 1, 0],
                }}
                transition={{
                  duration: 2.6 + (idx % 3) * 0.5,
                  repeat: Infinity,
                  delay: idx * 0.35,
                  ease: "easeInOut",
                }}
              />
            </g>
          );
        })}

        {NODES.map((n, idx) => (
          <motion.g
            key={n.id}
            animate={{ y: [0, idx % 2 === 0 ? -3 : 3, 0] }}
            transition={{
              duration: 3.4 + idx * 0.3,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          >
            <circle
              cx={n.x}
              cy={n.y}
              r={n.r + 3}
              fill={n.color}
              fillOpacity={0.14}
            />
            <circle
              cx={n.x}
              cy={n.y}
              r={n.r}
              fill="rgba(13, 19, 36, 0.88)"
              stroke={n.color}
              strokeOpacity={0.75}
              strokeWidth={1.5}
            />
            <text
              x={n.x}
              y={n.y + 3.5}
              textAnchor="middle"
              fill="#F8FAFC"
              fontSize={n.id === "core" ? 11 : 8}
              fontWeight={700}
              fontFamily="JetBrains Mono, monospace"
            >
              {n.label}
            </text>
          </motion.g>
        ))}
      </svg>
    </div>
  );
}
