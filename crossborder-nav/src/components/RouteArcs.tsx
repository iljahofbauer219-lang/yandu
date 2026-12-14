type Pt = [number, number]

const DEF_HUB: Pt = [600, 250]
const DEF_ENDS: Pt[] = [[110, 150], [230, 90], [360, 200], [860, 110], [1000, 190], [1110, 80], [760, 60]]

/** 头图航线背景（纯展示，首页与工具专页共用，hub/ends 可按页面构图传参） */
export function RouteArcs({ hub = DEF_HUB, ends = DEF_ENDS }: { hub?: Pt; ends?: Pt[] }) {
  const [hx, hy] = hub
  return (
    <svg className="yd-arcs" viewBox="0 0 1200 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {ends.map(([x, y], i) => {
        const my = Math.min(hy, y) - 70 - (i % 3) * 18
        return (
          <g key={i}>
            <path
              className="yd-arc"
              d={`M${hx},${hy} Q${(hx + x) / 2},${my} ${x},${y}`}
              style={{ animationDelay: `${i * -0.4}s` }}
            />
            <circle className="yd-arc-dot" cx={x} cy={y} r={2.6} />
            <circle className="yd-arc-ring" cx={x} cy={y} r={5} style={{ animationDelay: `${i * 0.35}s` }} />
          </g>
        )
      })}
      <circle className="yd-arc-hub" cx={hx} cy={hy} r={4} />
      <circle className="yd-arc-ring" cx={hx} cy={hy} r={7} />
    </svg>
  )
}
