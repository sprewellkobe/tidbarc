// Tab 1: 部署架构（含 Region 数据分片）
function initTab1() {
  const el = document.getElementById('tab0');
  el.innerHTML = `
<div class="section-title">同城三中心部署架构 — Region 数据分片视角</div>
<div class="section-desc">
  TiKV 将数据按 Key Range 切分为多个 <strong>Region</strong>（默认 96MB），每个 Region 维持 <strong>3 副本</strong>，通过 <strong>Multi-Raft</strong> 协议分布在不同 DC 的 TiKV 节点上。
  PD 会将各 Region 的 Leader 均匀打散到不同节点，实现<strong>负载均衡</strong>。
  网络延迟 &lt; 5ms，任一 DC 故障后剩余两个 DC 仍可形成 Raft 多数派，实现 <strong>RPO=0, RTO≈20s</strong>。
</div>
<div class="legend">
  <div class="legend-item"><div class="legend-dot" style="background:#4361ee"></div>TiDB Server (无状态SQL层)</div>
  <div class="legend-item"><div class="legend-dot" style="background:#06d6a0"></div>TiKV (分布式KV存储)</div>
  <div class="legend-item"><div class="legend-dot" style="background:#f72585"></div>PD (调度 + TSO)</div>
  <div class="legend-item"><div class="legend-dot" style="background:#ffd166"></div>Region Leader</div>
  <div class="legend-item"><div class="legend-dot" style="background:#8892b0"></div>Region Follower</div>
</div>

<!-- 上半部分：宏观架构 -->
<div class="diagram-container">
  <svg width="980" height="680" viewBox="0 0 980 680">
    <defs>
      <marker id="aY" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto"><path d="M0,0 L8,3 L0,6" fill="#ffd166"/></marker>
      <marker id="aG" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto"><path d="M0,0 L8,3 L0,6" fill="#06d6a0"/></marker>
      <marker id="aB" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto"><path d="M0,0 L8,3 L0,6" fill="#4361ee"/></marker>
      <marker id="aW" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto"><path d="M0,0 L8,3 L0,6" fill="rgba(255,255,255,.5)"/></marker>
      <linearGradient id="lgR1" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#ffd166" stop-opacity="0.25"/><stop offset="100%" stop-color="#ffd166" stop-opacity="0.05"/></linearGradient>
      <linearGradient id="lgR2" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#06d6a0" stop-opacity="0.25"/><stop offset="100%" stop-color="#06d6a0" stop-opacity="0.05"/></linearGradient>
      <linearGradient id="lgR3" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#f72585" stop-opacity="0.25"/><stop offset="100%" stop-color="#f72585" stop-opacity="0.05"/></linearGradient>
    </defs>

    <!-- ===== 客户端 / 负载均衡 ===== -->
    <rect x="360" y="8" width="260" height="40" rx="10" fill="rgba(255,255,255,.06)" stroke="rgba(255,255,255,.2)"/>
    <text x="490" y="33" text-anchor="middle" fill="#fff" font-size="13" font-weight="600">👤 客户端 / 负载均衡器</text>

    <!-- 连线到 TiDB -->
    <line x1="430" y1="48" x2="165" y2="82" stroke="rgba(255,255,255,.3)" stroke-width="1" stroke-dasharray="4,3"/>
    <line x1="490" y1="48" x2="490" y2="82" stroke="rgba(255,255,255,.3)" stroke-width="1" stroke-dasharray="4,3"/>
    <line x1="550" y1="48" x2="815" y2="82" stroke="rgba(255,255,255,.3)" stroke-width="1" stroke-dasharray="4,3"/>

    <!-- ===== DC-1 ===== -->
    <rect x="18" y="72" width="300" height="400" rx="14" fill="rgba(67,97,238,.06)" stroke="rgba(67,97,238,.3)" stroke-width="1.5"/>
    <text x="168" y="96" text-anchor="middle" fill="#4361ee" font-size="14" font-weight="700">DC-1</text>
    <text x="168" y="112" text-anchor="middle" fill="#8892b0" font-size="10">同城 · &lt;2ms</text>

    <!-- TiDB 节点 -->
    <rect x="38" y="122" width="120" height="32" rx="6" fill="rgba(67,97,238,.2)" stroke="#4361ee"/>
    <text x="98" y="143" text-anchor="middle" fill="#fff" font-size="11" font-weight="600">TiDB Server</text>
    <rect x="178" y="122" width="120" height="32" rx="6" fill="rgba(67,97,238,.2)" stroke="#4361ee"/>
    <text x="238" y="143" text-anchor="middle" fill="#fff" font-size="11" font-weight="600">TiDB Server</text>

    <!-- TiKV-1 -->
    <rect x="38" y="168" width="260" height="130" rx="8" fill="rgba(6,214,160,.08)" stroke="rgba(6,214,160,.3)"/>
    <text x="168" y="186" text-anchor="middle" fill="#06d6a0" font-size="11" font-weight="700">TiKV-1</text>
    <!-- Region 分片 in TiKV-1 -->
    <rect x="48" y="194" width="115" height="42" rx="5" fill="url(#lgR1)" stroke="#ffd166" stroke-width="1.2"/>
    <text x="105" y="211" text-anchor="middle" fill="#ffd166" font-size="10" font-weight="700">Region-1</text>
    <text x="105" y="228" text-anchor="middle" fill="#ffd166" font-size="9">★ Leader</text>
    <rect x="173" y="194" width="115" height="42" rx="5" fill="rgba(136,146,176,.1)" stroke="#8892b0" stroke-width="1"/>
    <text x="230" y="211" text-anchor="middle" fill="#8892b0" font-size="10">Region-3</text>
    <text x="230" y="228" text-anchor="middle" fill="#8892b0" font-size="9">Follower</text>
    <rect x="48" y="244" width="115" height="42" rx="5" fill="rgba(136,146,176,.1)" stroke="#8892b0" stroke-width="1"/>
    <text x="105" y="261" text-anchor="middle" fill="#8892b0" font-size="10">Region-5</text>
    <text x="105" y="278" text-anchor="middle" fill="#8892b0" font-size="9">Follower</text>
    <rect x="173" y="244" width="115" height="42" rx="5" fill="url(#lgR1)" stroke="#ffd166" stroke-width="1.2"/>
    <text x="230" y="261" text-anchor="middle" fill="#ffd166" font-size="10" font-weight="700">Region-4</text>
    <text x="230" y="278" text-anchor="middle" fill="#ffd166" font-size="9">★ Leader</text>

    <!-- TiKV-2 -->
    <rect x="38" y="308" width="260" height="80" rx="8" fill="rgba(6,214,160,.08)" stroke="rgba(6,214,160,.3)"/>
    <text x="168" y="326" text-anchor="middle" fill="#06d6a0" font-size="11" font-weight="700">TiKV-2</text>
    <rect x="48" y="334" width="115" height="42" rx="5" fill="rgba(136,146,176,.1)" stroke="#8892b0" stroke-width="1"/>
    <text x="105" y="351" text-anchor="middle" fill="#8892b0" font-size="10">Region-2</text>
    <text x="105" y="368" text-anchor="middle" fill="#8892b0" font-size="9">Follower</text>
    <rect x="173" y="334" width="115" height="42" rx="5" fill="rgba(136,146,176,.1)" stroke="#8892b0" stroke-width="1"/>
    <text x="230" y="351" text-anchor="middle" fill="#8892b0" font-size="10">Region-6</text>
    <text x="230" y="368" text-anchor="middle" fill="#8892b0" font-size="9">Follower</text>

    <!-- PD -->
    <rect x="88" y="418" width="160" height="32" rx="6" fill="rgba(247,37,133,.2)" stroke="#f72585"/>
    <text x="168" y="439" text-anchor="middle" fill="#fff" font-size="11" font-weight="600">PD-1 ★Leader</text>

    <!-- ===== DC-2 ===== -->
    <rect x="340" y="72" width="300" height="400" rx="14" fill="rgba(6,214,160,.06)" stroke="rgba(6,214,160,.3)" stroke-width="1.5"/>
    <text x="490" y="96" text-anchor="middle" fill="#06d6a0" font-size="14" font-weight="700">DC-2</text>
    <text x="490" y="112" text-anchor="middle" fill="#8892b0" font-size="10">同城 · &lt;2ms</text>

    <!-- TiDB 节点 -->
    <rect x="360" y="122" width="120" height="32" rx="6" fill="rgba(67,97,238,.2)" stroke="#4361ee"/>
    <text x="420" y="143" text-anchor="middle" fill="#fff" font-size="11" font-weight="600">TiDB Server</text>
    <rect x="500" y="122" width="120" height="32" rx="6" fill="rgba(67,97,238,.2)" stroke="#4361ee"/>
    <text x="560" y="143" text-anchor="middle" fill="#fff" font-size="11" font-weight="600">TiDB Server</text>

    <!-- TiKV-3 -->
    <rect x="360" y="168" width="260" height="130" rx="8" fill="rgba(6,214,160,.08)" stroke="rgba(6,214,160,.3)"/>
    <text x="490" y="186" text-anchor="middle" fill="#06d6a0" font-size="11" font-weight="700">TiKV-3</text>
    <rect x="370" y="194" width="115" height="42" rx="5" fill="rgba(136,146,176,.1)" stroke="#8892b0" stroke-width="1"/>
    <text x="427" y="211" text-anchor="middle" fill="#8892b0" font-size="10">Region-1</text>
    <text x="427" y="228" text-anchor="middle" fill="#8892b0" font-size="9">Follower</text>
    <rect x="495" y="194" width="115" height="42" rx="5" fill="rgba(136,146,176,.1)" stroke="#8892b0" stroke-width="1"/>
    <text x="552" y="211" text-anchor="middle" fill="#8892b0" font-size="10">Region-3</text>
    <text x="552" y="228" text-anchor="middle" fill="#8892b0" font-size="9">Follower</text>
    <rect x="370" y="244" width="115" height="42" rx="5" fill="url(#lgR2)" stroke="#06d6a0" stroke-width="1.2"/>
    <text x="427" y="261" text-anchor="middle" fill="#06d6a0" font-size="10" font-weight="700">Region-5</text>
    <text x="427" y="278" text-anchor="middle" fill="#06d6a0" font-size="9">★ Leader</text>
    <rect x="495" y="244" width="115" height="42" rx="5" fill="rgba(136,146,176,.1)" stroke="#8892b0" stroke-width="1"/>
    <text x="552" y="261" text-anchor="middle" fill="#8892b0" font-size="10">Region-4</text>
    <text x="552" y="278" text-anchor="middle" fill="#8892b0" font-size="9">Follower</text>

    <!-- TiKV-4 -->
    <rect x="360" y="308" width="260" height="80" rx="8" fill="rgba(6,214,160,.08)" stroke="rgba(6,214,160,.3)"/>
    <text x="490" y="326" text-anchor="middle" fill="#06d6a0" font-size="11" font-weight="700">TiKV-4</text>
    <rect x="370" y="334" width="115" height="42" rx="5" fill="url(#lgR2)" stroke="#06d6a0" stroke-width="1.2"/>
    <text x="427" y="351" text-anchor="middle" fill="#06d6a0" font-size="10" font-weight="700">Region-2</text>
    <text x="427" y="368" text-anchor="middle" fill="#06d6a0" font-size="9">★ Leader</text>
    <rect x="495" y="334" width="115" height="42" rx="5" fill="rgba(136,146,176,.1)" stroke="#8892b0" stroke-width="1"/>
    <text x="552" y="351" text-anchor="middle" fill="#8892b0" font-size="10">Region-6</text>
    <text x="552" y="368" text-anchor="middle" fill="#8892b0" font-size="9">Follower</text>

    <!-- PD -->
    <rect x="410" y="418" width="160" height="32" rx="6" fill="rgba(247,37,133,.2)" stroke="#f72585"/>
    <text x="490" y="439" text-anchor="middle" fill="#fff" font-size="11" font-weight="600">PD-2</text>

    <!-- ===== DC-3 ===== -->
    <rect x="662" y="72" width="300" height="400" rx="14" fill="rgba(247,37,133,.06)" stroke="rgba(247,37,133,.3)" stroke-width="1.5"/>
    <text x="812" y="96" text-anchor="middle" fill="#f72585" font-size="14" font-weight="700">DC-3</text>
    <text x="812" y="112" text-anchor="middle" fill="#8892b0" font-size="10">同城 · &lt;2ms</text>

    <!-- TiDB 节点 -->
    <rect x="682" y="122" width="120" height="32" rx="6" fill="rgba(67,97,238,.2)" stroke="#4361ee"/>
    <text x="742" y="143" text-anchor="middle" fill="#fff" font-size="11" font-weight="600">TiDB Server</text>
    <rect x="822" y="122" width="120" height="32" rx="6" fill="rgba(67,97,238,.2)" stroke="#4361ee"/>
    <text x="882" y="143" text-anchor="middle" fill="#fff" font-size="11" font-weight="600">TiDB Server</text>

    <!-- TiKV-5 -->
    <rect x="682" y="168" width="260" height="130" rx="8" fill="rgba(6,214,160,.08)" stroke="rgba(6,214,160,.3)"/>
    <text x="812" y="186" text-anchor="middle" fill="#06d6a0" font-size="11" font-weight="700">TiKV-5</text>
    <rect x="692" y="194" width="115" height="42" rx="5" fill="rgba(136,146,176,.1)" stroke="#8892b0" stroke-width="1"/>
    <text x="749" y="211" text-anchor="middle" fill="#8892b0" font-size="10">Region-1</text>
    <text x="749" y="228" text-anchor="middle" fill="#8892b0" font-size="9">Follower</text>
    <rect x="817" y="194" width="115" height="42" rx="5" fill="url(#lgR3)" stroke="#f72585" stroke-width="1.2"/>
    <text x="874" y="211" text-anchor="middle" fill="#f72585" font-size="10" font-weight="700">Region-3</text>
    <text x="874" y="228" text-anchor="middle" fill="#f72585" font-size="9">★ Leader</text>
    <rect x="692" y="244" width="115" height="42" rx="5" fill="rgba(136,146,176,.1)" stroke="#8892b0" stroke-width="1"/>
    <text x="749" y="261" text-anchor="middle" fill="#8892b0" font-size="10">Region-5</text>
    <text x="749" y="278" text-anchor="middle" fill="#8892b0" font-size="9">Follower</text>
    <rect x="817" y="244" width="115" height="42" rx="5" fill="rgba(136,146,176,.1)" stroke="#8892b0" stroke-width="1"/>
    <text x="874" y="261" text-anchor="middle" fill="#8892b0" font-size="10">Region-4</text>
    <text x="874" y="278" text-anchor="middle" fill="#8892b0" font-size="9">Follower</text>

    <!-- TiKV-6 -->
    <rect x="682" y="308" width="260" height="80" rx="8" fill="rgba(6,214,160,.08)" stroke="rgba(6,214,160,.3)"/>
    <text x="812" y="326" text-anchor="middle" fill="#06d6a0" font-size="11" font-weight="700">TiKV-6</text>
    <rect x="692" y="334" width="115" height="42" rx="5" fill="rgba(136,146,176,.1)" stroke="#8892b0" stroke-width="1"/>
    <text x="749" y="351" text-anchor="middle" fill="#8892b0" font-size="10">Region-2</text>
    <text x="749" y="368" text-anchor="middle" fill="#8892b0" font-size="9">Follower</text>
    <rect x="817" y="334" width="115" height="42" rx="5" fill="url(#lgR3)" stroke="#f72585" stroke-width="1.2"/>
    <text x="874" y="351" text-anchor="middle" fill="#f72585" font-size="10" font-weight="700">Region-6</text>
    <text x="874" y="368" text-anchor="middle" fill="#f72585" font-size="9">★ Leader</text>

    <!-- PD -->
    <rect x="732" y="400" width="160" height="32" rx="6" fill="rgba(247,37,133,.2)" stroke="#f72585"/>
    <text x="812" y="421" text-anchor="middle" fill="#fff" font-size="11" font-weight="600">PD-3</text>

    <!-- ===== Raft 复制连线（Region-1 为例） ===== -->
    <line x1="163" y1="215" x2="370" y2="215" stroke="#ffd166" stroke-width="1.5" stroke-dasharray="5,3" class="flow-line" marker-end="url(#aY)"/>
    <line x1="485" y1="215" x2="692" y2="215" stroke="#ffd166" stroke-width="1" stroke-dasharray="5,3" class="flow-line" marker-end="url(#aY)" opacity=".5"/>
    <text x="267" y="208" text-anchor="middle" fill="#ffd166" font-size="9">Raft 复制</text>

    <!-- ===== 底部说明区 ===== -->
    <!-- Region 分布总结表 -->
    <rect x="18" y="450" width="944" height="220" rx="10" fill="rgba(255,255,255,.02)" stroke="rgba(255,255,255,.08)"/>
    <text x="490" y="475" text-anchor="middle" fill="#fff" font-size="14" font-weight="700">Region 分片分布总览</text>
    <text x="490" y="493" text-anchor="middle" fill="#8892b0" font-size="11">每个 Region 有 3 副本（1 Leader + 2 Follower），PD 将 Leader 均匀打散到 3 个 DC 的不同节点，实现负载均衡</text>

    <!-- 表头 -->
    <rect x="48" y="505" width="120" height="26" rx="4" fill="rgba(255,255,255,.06)"/>
    <text x="108" y="523" text-anchor="middle" fill="#fff" font-size="11" font-weight="600">Region</text>
    <rect x="178" y="505" width="140" height="26" rx="4" fill="rgba(255,255,255,.06)"/>
    <text x="248" y="523" text-anchor="middle" fill="#fff" font-size="11" font-weight="600">Key Range</text>
    <rect x="328" y="505" width="140" height="26" rx="4" fill="rgba(255,255,255,.06)"/>
    <text x="398" y="523" text-anchor="middle" fill="#ffd166" font-size="11" font-weight="600">Leader 所在</text>
    <rect x="478" y="505" width="240" height="26" rx="4" fill="rgba(255,255,255,.06)"/>
    <text x="598" y="523" text-anchor="middle" fill="#8892b0" font-size="11" font-weight="600">Follower 副本</text>
    <rect x="728" y="505" width="204" height="26" rx="4" fill="rgba(255,255,255,.06)"/>
    <text x="830" y="523" text-anchor="middle" fill="#fff" font-size="11" font-weight="600">Raft Group</text>

    <!-- Region-1 -->
    <text x="108" y="550" text-anchor="middle" fill="#ffd166" font-size="11" font-weight="600">Region-1</text>
    <text x="248" y="550" text-anchor="middle" fill="#8892b0" font-size="10">[user_0, user_1000)</text>
    <text x="398" y="550" text-anchor="middle" fill="#ffd166" font-size="11" font-weight="600">TiKV-1 (DC-1)</text>
    <text x="598" y="550" text-anchor="middle" fill="#8892b0" font-size="10">TiKV-3 (DC-2) · TiKV-5 (DC-3)</text>
    <text x="830" y="550" text-anchor="middle" fill="#8892b0" font-size="10">独立 Raft Group #1</text>

    <!-- Region-2 -->
    <text x="108" y="572" text-anchor="middle" fill="#06d6a0" font-size="11" font-weight="600">Region-2</text>
    <text x="248" y="572" text-anchor="middle" fill="#8892b0" font-size="10">[user_1000, user_2000)</text>
    <text x="398" y="572" text-anchor="middle" fill="#06d6a0" font-size="11" font-weight="600">TiKV-4 (DC-2)</text>
    <text x="598" y="572" text-anchor="middle" fill="#8892b0" font-size="10">TiKV-2 (DC-1) · TiKV-6 (DC-3)</text>
    <text x="830" y="572" text-anchor="middle" fill="#8892b0" font-size="10">独立 Raft Group #2</text>

    <!-- Region-3 -->
    <text x="108" y="594" text-anchor="middle" fill="#f72585" font-size="11" font-weight="600">Region-3</text>
    <text x="248" y="594" text-anchor="middle" fill="#8892b0" font-size="10">[order_0, order_5000)</text>
    <text x="398" y="594" text-anchor="middle" fill="#f72585" font-size="11" font-weight="600">TiKV-5 (DC-3)</text>
    <text x="598" y="594" text-anchor="middle" fill="#8892b0" font-size="10">TiKV-1 (DC-1) · TiKV-3 (DC-2)</text>
    <text x="830" y="594" text-anchor="middle" fill="#8892b0" font-size="10">独立 Raft Group #3</text>

    <!-- Region-4 -->
    <text x="108" y="616" text-anchor="middle" fill="#ffd166" font-size="11" font-weight="600">Region-4</text>
    <text x="248" y="616" text-anchor="middle" fill="#8892b0" font-size="10">[order_5000, order_9999)</text>
    <text x="398" y="616" text-anchor="middle" fill="#ffd166" font-size="11" font-weight="600">TiKV-1 (DC-1)</text>
    <text x="598" y="616" text-anchor="middle" fill="#8892b0" font-size="10">TiKV-3 (DC-2) · TiKV-5 (DC-3)</text>
    <text x="830" y="616" text-anchor="middle" fill="#8892b0" font-size="10">独立 Raft Group #4</text>

    <!-- Region-5 -->
    <text x="108" y="638" text-anchor="middle" fill="#06d6a0" font-size="11" font-weight="600">Region-5</text>
    <text x="248" y="638" text-anchor="middle" fill="#8892b0" font-size="10">[idx_name_a, idx_name_m)</text>
    <text x="398" y="638" text-anchor="middle" fill="#06d6a0" font-size="11" font-weight="600">TiKV-3 (DC-2)</text>
    <text x="598" y="638" text-anchor="middle" fill="#8892b0" font-size="10">TiKV-1 (DC-1) · TiKV-5 (DC-3)</text>

    <!-- Region-6 -->
    <text x="108" y="655" text-anchor="middle" fill="#f72585" font-size="11" font-weight="600">Region-6</text>
    <text x="248" y="655" text-anchor="middle" fill="#8892b0" font-size="10">[idx_name_m, idx_name_z)</text>
    <text x="398" y="655" text-anchor="middle" fill="#f72585" font-size="11" font-weight="600">TiKV-6 (DC-3)</text>
    <text x="598" y="655" text-anchor="middle" fill="#8892b0" font-size="10">TiKV-2 (DC-1) · TiKV-4 (DC-2)</text>
    <text x="830" y="655" text-anchor="middle" fill="#8892b0" font-size="10">独立 Raft Group #6</text>
    <text x="830" y="638" text-anchor="middle" fill="#8892b0" font-size="10">独立 Raft Group #5</text>
  </svg>
</div>

<!-- 读写数据流 -->
<div class="section-title">读写数据流 — Region 级别的路由</div>
<div class="section-desc">
  TiDB Server 通过 PD 获取 Region 的路由信息（哪个 Region 的 Leader 在哪个 TiKV 节点），然后将请求<strong>直接发送到对应 Region 的 Leader</strong>。
  一条 SQL 可能涉及多个 Region，TiDB 会并行向多个 TiKV 节点发送请求。
</div>
<div class="diagram-container">
  <svg width="980" height="500" viewBox="0 0 980 500">
    <defs>
      <marker id="aYw" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto"><path d="M0,0 L8,3 L0,6" fill="#ffd166"/></marker>
      <marker id="aBw" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto"><path d="M0,0 L8,3 L0,6" fill="#4361ee"/></marker>
      <marker id="aGw" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto"><path d="M0,0 L8,3 L0,6" fill="#06d6a0"/></marker>
    </defs>

    <!-- 场景1: 写路径 -->
    <rect x="18" y="10" width="944" height="215" rx="10" fill="rgba(255,209,102,.04)" stroke="rgba(255,209,102,.15)"/>
    <text x="490" y="35" text-anchor="middle" fill="#ffd166" font-size="13" font-weight="700">✍️ 写路径: INSERT INTO users VALUES (500, 'Alice')</text>

    <!-- 流程 -->
    <rect x="38" y="55" width="120" height="40" rx="7" fill="rgba(255,255,255,.06)" stroke="rgba(255,255,255,.2)"/>
    <text x="98" y="79" text-anchor="middle" fill="#fff" font-size="11" font-weight="600">① 客户端</text>

    <line x1="158" y1="75" x2="198" y2="75" stroke="#ffd166" stroke-width="1.5" marker-end="url(#aYw)"/>

    <rect x="200" y="55" width="130" height="40" rx="7" fill="rgba(67,97,238,.15)" stroke="#4361ee"/>
    <text x="265" y="72" text-anchor="middle" fill="#fff" font-size="10" font-weight="600">② TiDB Server</text>
    <text x="265" y="86" text-anchor="middle" fill="#8892b0" font-size="9">解析 SQL, 确定 Key</text>

    <line x1="330" y1="75" x2="370" y2="75" stroke="#ffd166" stroke-width="1.5" marker-end="url(#aYw)"/>

    <rect x="372" y="55" width="130" height="40" rx="7" fill="rgba(247,37,133,.15)" stroke="#f72585"/>
    <text x="437" y="72" text-anchor="middle" fill="#fff" font-size="10" font-weight="600">③ 查询 PD</text>
    <text x="437" y="86" text-anchor="middle" fill="#8892b0" font-size="9">id=500 在 Region-1</text>

    <line x1="502" y1="75" x2="542" y2="75" stroke="#ffd166" stroke-width="1.5" marker-end="url(#aYw)"/>

    <rect x="544" y="48" width="180" height="56" rx="7" fill="rgba(6,214,160,.1)" stroke="#06d6a0"/>
    <text x="634" y="68" text-anchor="middle" fill="#fff" font-size="10" font-weight="600">④ 发送到 Region-1 Leader</text>
    <text x="634" y="82" text-anchor="middle" fill="#ffd166" font-size="10">TiKV-1 (DC-1)</text>
    <text x="634" y="96" text-anchor="middle" fill="#8892b0" font-size="9">写入 RocksDB + Raft Log</text>

    <line x1="724" y1="76" x2="764" y2="76" stroke="#06d6a0" stroke-width="1.5" marker-end="url(#aGw)"/>

    <rect x="766" y="48" width="180" height="56" rx="7" fill="rgba(6,214,160,.06)" stroke="rgba(6,214,160,.25)"/>
    <text x="856" y="68" text-anchor="middle" fill="#06d6a0" font-size="10" font-weight="600">⑤ Raft 多数派复制</text>
    <text x="856" y="82" text-anchor="middle" fill="#8892b0" font-size="9">→ TiKV-3 (DC-2) Follower ✓</text>
    <text x="856" y="96" text-anchor="middle" fill="#8892b0" font-size="9">→ TiKV-5 (DC-3) Follower ✓</text>

    <!-- 说明文字 -->
    <rect x="38" y="115" width="908" height="100" rx="8" fill="rgba(255,255,255,.02)" stroke="rgba(255,255,255,.06)"/>
    <text x="55" y="138" fill="#ffd166" font-size="12" font-weight="700">关键要点:</text>
    <text x="55" y="158" fill="#8892b0" font-size="11">• TiDB 通过 PD 的路由表知道 <tspan fill="#fff">id=500 属于 Region-1</tspan>，Region-1 的 Leader 在 <tspan fill="#ffd166">TiKV-1 (DC-1)</tspan></text>
    <text x="55" y="176" fill="#8892b0" font-size="11">• 写请求直接发给 Leader，Leader 通过 Raft 复制到 <tspan fill="#fff">两个 Follower</tspan>，多数派 (2/3) 确认后提交</text>
    <text x="55" y="194" fill="#8892b0" font-size="11">• 每个 Region 的 Raft 日志独立，Region-1 的写入不会阻塞 Region-2（<tspan fill="#fff">Multi-Raft 并行</tspan>）</text>

    <!-- 场景2: 读路径 -->
    <rect x="18" y="235" width="460" height="255" rx="10" fill="rgba(67,97,238,.04)" stroke="rgba(67,97,238,.15)"/>
    <text x="248" y="258" text-anchor="middle" fill="#4361ee" font-size="13" font-weight="700">📖 默认读路径 (强一致)</text>

    <rect x="38" y="272" width="420" height="30" rx="5" fill="rgba(255,255,255,.03)"/>
    <text x="248" y="292" text-anchor="middle" fill="#fff" font-size="11">SELECT * FROM users WHERE id BETWEEN 500 AND 1500</text>

    <text x="38" y="320" fill="#8892b0" font-size="11">SQL 涉及两个 Region:  <tspan fill="#ffd166">Region-1</tspan> [user_0, user_1000) + <tspan fill="#06d6a0">Region-2</tspan> [user_1000, user_2000)</text>

    <!-- 并行请求 -->
    <rect x="38" y="340" width="200" height="48" rx="6" fill="rgba(255,209,102,.08)" stroke="rgba(255,209,102,.2)"/>
    <text x="138" y="360" text-anchor="middle" fill="#ffd166" font-size="10" font-weight="600">→ Region-1 Leader</text>
    <text x="138" y="378" text-anchor="middle" fill="#8892b0" font-size="10">TiKV-1 (DC-1)</text>

    <rect x="258" y="340" width="200" height="48" rx="6" fill="rgba(6,214,160,.08)" stroke="rgba(6,214,160,.2)"/>
    <text x="358" y="360" text-anchor="middle" fill="#06d6a0" font-size="10" font-weight="600">→ Region-2 Leader</text>
    <text x="358" y="378" text-anchor="middle" fill="#8892b0" font-size="10">TiKV-4 (DC-2)</text>

    <text x="248" y="332" text-anchor="middle" fill="#4361ee" font-size="10" font-weight="600">TiDB 并行发送请求 ↓</text>

    <rect x="38" y="400" width="420" height="42" rx="6" fill="rgba(67,97,238,.06)" stroke="rgba(67,97,238,.15)"/>
    <text x="248" y="418" text-anchor="middle" fill="#4361ee" font-size="11" font-weight="600">⑥ TiDB 合并两个 Region 的结果，返回客户端</text>
    <text x="248" y="434" text-anchor="middle" fill="#8892b0" font-size="10">跨 Region 读是并行的，延迟 = max(各 Region 延迟)</text>

    <text x="248" y="462" text-anchor="middle" fill="#fff" font-size="10">两个 Region Leader 在不同 DC，<tspan fill="#4361ee">但一致性完全由 TSO 保证</tspan></text>

    <!-- 场景3: Follower Read -->
    <rect x="500" y="235" width="462" height="255" rx="10" fill="rgba(6,214,160,.04)" stroke="rgba(6,214,160,.15)"/>
    <text x="731" y="258" text-anchor="middle" fill="#06d6a0" font-size="13" font-weight="700">📖 Follower Read (就近读取)</text>

    <rect x="520" y="272" width="422" height="30" rx="5" fill="rgba(255,255,255,.03)"/>
    <text x="731" y="292" text-anchor="middle" fill="#fff" font-size="11">SET tidb_replica_read = 'closest-replicas'</text>

    <text x="520" y="318" fill="#8892b0" font-size="11">DC-2 的 TiDB Server 读 Region-1 的数据:</text>

    <rect x="520" y="332" width="200" height="36" rx="6" fill="rgba(255,209,102,.08)" stroke="rgba(255,209,102,.15)" stroke-dasharray="4,3"/>
    <text x="620" y="347" text-anchor="middle" fill="#ffd166" font-size="10">Region-1 Leader (DC-1)</text>
    <text x="620" y="361" text-anchor="middle" fill="#ef476f" font-size="9">❌ 跨 DC 延迟大</text>

    <rect x="742" y="332" width="200" height="36" rx="6" fill="rgba(6,214,160,.15)" stroke="#06d6a0"/>
    <text x="842" y="347" text-anchor="middle" fill="#06d6a0" font-size="10" font-weight="600">Region-1 Follower (DC-2)</text>
    <text x="842" y="361" text-anchor="middle" fill="#06d6a0" font-size="9">✅ 本地读，延迟极低</text>

    <rect x="520" y="380" width="422" height="100" rx="6" fill="rgba(255,255,255,.02)" stroke="rgba(255,255,255,.06)"/>
    <text x="535" y="400" fill="#06d6a0" font-size="11" font-weight="600">Resolved-TS 保证安全:</text>
    <text x="535" y="420" fill="#8892b0" font-size="10">1. Leader 持续推送 resolved_ts 给 Follower（随 Raft 日志捎带）</text>
    <text x="535" y="438" fill="#8892b0" font-size="10">2. 读请求 start_ts ≤ resolved_ts → 直接读本地，<tspan fill="#06d6a0">零额外通信</tspan></text>
    <text x="535" y="456" fill="#8892b0" font-size="10">3. 读请求 start_ts > resolved_ts → 等待追上 或 回退 Leader</text>
    <text x="535" y="474" fill="#fff" font-size="10" font-weight="600">效果: 跨 DC 读延迟从 ~2ms 降低到 ~0.1ms</text>
  </svg>
</div>

<!-- 两地三中心 -->
<div class="section-title">两地三中心 (异地灾备) 部署架构</div>
<div class="section-desc">同城双中心多活 + 异地灾备。每个 Region 有 <strong>5 副本</strong>（均为 Voter）：同城 <strong>4 副本</strong>（DC-1 两个 + DC-2 两个）+ 异地 <strong>1 副本</strong>（DC-3）。通过 <strong>Placement Rule</strong> 约束 Leader 只在城市 A，城市 B 仅做 Follower 参与投票。多数派 = 3，单 DC 故障自动切换 <strong>RPO=0</strong>；城市 A 整体故障需人工干预。</div>

<div class="legend">
  <div class="legend-item"><div class="legend-dot" style="background:#ffd166"></div>Leader (处理读写)</div>
  <div class="legend-item"><div class="legend-dot" style="background:#8892b0"></div>Follower (同步复制, 参与投票)</div>
  <div class="legend-item"><div class="legend-dot" style="background:#f72585"></div>异地 Follower (跨城同步, 参与投票)</div>
</div>

<div class="diagram-container">
  <svg width="980" height="580" viewBox="0 0 980 580">
    <defs>
      <marker id="aP" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto"><path d="M0,0 L8,3 L0,6" fill="#f72585"/></marker>
      <marker id="aGr" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto"><path d="M0,0 L8,3 L0,6" fill="#06d6a0"/></marker>
    </defs>

    <!-- ===== City A ===== -->
    <rect x="18" y="10" width="600" height="390" rx="14" fill="rgba(67,97,238,.05)" stroke="rgba(67,97,238,.2)" stroke-dasharray="8,4"/>
    <text x="318" y="36" text-anchor="middle" fill="#4361ee" font-size="15" font-weight="700">🏙️ 城市 A（同城多活）</text>
    <text x="318" y="54" text-anchor="middle" fill="#8892b0" font-size="11">DC 间延迟 &lt;2ms · 每个 Region 在本城有 4 副本 (含 Leader)</text>
    <!-- Leader 约束标注 -->
    <rect x="180" y="60" width="276" height="20" rx="4" fill="rgba(255,209,102,.1)" stroke="rgba(255,209,102,.3)" stroke-width="1"/>
    <text x="318" y="75" text-anchor="middle" fill="#ffd166" font-size="9" font-weight="700">✅ Leader 约束在城市 A（leader_constraints: city-a）</text>

    <!-- DC-1 -->
    <rect x="38" y="84" width="270" height="296" rx="10" fill="rgba(67,97,238,.08)" stroke="rgba(67,97,238,.2)"/>
    <text x="173" y="105" text-anchor="middle" fill="#4361ee" font-size="12" font-weight="700">DC-1</text>
    <rect x="55" y="116" width="100" height="26" rx="5" fill="rgba(67,97,238,.2)" stroke="#4361ee"/>
    <text x="105" y="134" text-anchor="middle" fill="#fff" font-size="10">TiDB Server ×2</text>
    <rect x="170" y="116" width="100" height="26" rx="5" fill="rgba(247,37,133,.2)" stroke="#f72585"/>
    <text x="220" y="134" text-anchor="middle" fill="#fff" font-size="10">PD ×1</text>

    <!-- TiKV-A (DC-1) -->
    <rect x="48" y="150" width="250" height="72" rx="6" fill="rgba(6,214,160,.06)" stroke="rgba(6,214,160,.2)"/>
    <text x="173" y="166" text-anchor="middle" fill="#06d6a0" font-size="10" font-weight="700">TiKV-A (节点1)</text>
    <rect x="58" y="174" width="72" height="26" rx="4" fill="url(#lgR1)" stroke="#ffd166"/>
    <text x="94" y="191" text-anchor="middle" fill="#ffd166" font-size="9" font-weight="600">R1 ★L</text>
    <rect x="138" y="174" width="72" height="26" rx="4" fill="rgba(136,146,176,.1)" stroke="#8892b0"/>
    <text x="174" y="191" text-anchor="middle" fill="#8892b0" font-size="9">R2 F</text>
    <rect x="218" y="174" width="72" height="26" rx="4" fill="rgba(136,146,176,.1)" stroke="#8892b0"/>
    <text x="254" y="191" text-anchor="middle" fill="#8892b0" font-size="9">R3 F</text>

    <!-- TiKV-B (DC-1) -->
    <rect x="48" y="230" width="250" height="72" rx="6" fill="rgba(6,214,160,.06)" stroke="rgba(6,214,160,.2)"/>
    <text x="173" y="246" text-anchor="middle" fill="#06d6a0" font-size="10" font-weight="700">TiKV-B (节点2)</text>
    <rect x="58" y="254" width="72" height="26" rx="4" fill="rgba(136,146,176,.1)" stroke="#8892b0"/>
    <text x="94" y="271" text-anchor="middle" fill="#8892b0" font-size="9">R1 F</text>
    <rect x="138" y="254" width="72" height="26" rx="4" fill="url(#lgR1)" stroke="#ffd166"/>
    <text x="174" y="271" text-anchor="middle" fill="#ffd166" font-size="9" font-weight="600">R2 ★L</text>
    <rect x="218" y="254" width="72" height="26" rx="4" fill="rgba(136,146,176,.1)" stroke="#8892b0"/>
    <text x="254" y="271" text-anchor="middle" fill="#8892b0" font-size="9">R3 F</text>

    <text x="173" y="323" text-anchor="middle" fill="#ffd166" font-size="10" font-weight="600">每个 Region 2 副本</text>
    <text x="173" y="340" text-anchor="middle" fill="#8892b0" font-size="9">R1, R4 的 Leader 在此 DC</text>
    <text x="173" y="358" text-anchor="middle" fill="#8892b0" font-size="10">Placement Rule: dc-1, count=2</text>

    <!-- DC-2 -->
    <rect x="328" y="84" width="270" height="296" rx="10" fill="rgba(6,214,160,.08)" stroke="rgba(6,214,160,.2)"/>
    <text x="463" y="105" text-anchor="middle" fill="#06d6a0" font-size="12" font-weight="700">DC-2</text>
    <rect x="345" y="116" width="100" height="26" rx="5" fill="rgba(67,97,238,.2)" stroke="#4361ee"/>
    <text x="395" y="134" text-anchor="middle" fill="#fff" font-size="10">TiDB Server ×2</text>
    <rect x="460" y="116" width="100" height="26" rx="5" fill="rgba(247,37,133,.2)" stroke="#f72585"/>
    <text x="510" y="134" text-anchor="middle" fill="#fff" font-size="10">PD ×1</text>

    <!-- TiKV-C (DC-2) -->
    <rect x="338" y="150" width="250" height="72" rx="6" fill="rgba(6,214,160,.06)" stroke="rgba(6,214,160,.2)"/>
    <text x="463" y="166" text-anchor="middle" fill="#06d6a0" font-size="10" font-weight="700">TiKV-C (节点3)</text>
    <rect x="348" y="174" width="72" height="26" rx="4" fill="rgba(136,146,176,.1)" stroke="#8892b0"/>
    <text x="384" y="191" text-anchor="middle" fill="#8892b0" font-size="9">R1 F</text>
    <rect x="428" y="174" width="72" height="26" rx="4" fill="rgba(136,146,176,.1)" stroke="#8892b0"/>
    <text x="464" y="191" text-anchor="middle" fill="#8892b0" font-size="9">R2 F</text>
    <rect x="508" y="174" width="72" height="26" rx="4" fill="url(#lgR2)" stroke="#06d6a0"/>
    <text x="544" y="191" text-anchor="middle" fill="#06d6a0" font-size="9" font-weight="600">R3 ★L</text>

    <!-- TiKV-D (DC-2) -->
    <rect x="338" y="230" width="250" height="72" rx="6" fill="rgba(6,214,160,.06)" stroke="rgba(6,214,160,.2)"/>
    <text x="463" y="246" text-anchor="middle" fill="#06d6a0" font-size="10" font-weight="700">TiKV-D (节点4)</text>
    <rect x="348" y="254" width="72" height="26" rx="4" fill="rgba(136,146,176,.1)" stroke="#8892b0"/>
    <text x="384" y="271" text-anchor="middle" fill="#8892b0" font-size="9">R1 F</text>
    <rect x="428" y="254" width="72" height="26" rx="4" fill="rgba(136,146,176,.1)" stroke="#8892b0"/>
    <text x="464" y="271" text-anchor="middle" fill="#8892b0" font-size="9">R2 F</text>
    <rect x="508" y="254" width="72" height="26" rx="4" fill="rgba(136,146,176,.1)" stroke="#8892b0"/>
    <text x="544" y="271" text-anchor="middle" fill="#8892b0" font-size="9">R3 F</text>

    <text x="463" y="323" text-anchor="middle" fill="#06d6a0" font-size="10" font-weight="600">每个 Region 2 副本</text>
    <text x="463" y="340" text-anchor="middle" fill="#8892b0" font-size="9">R2, R5 的 Leader 在此 DC</text>
    <text x="463" y="358" text-anchor="middle" fill="#8892b0" font-size="10">Placement Rule: dc-2, count=2</text>

    <!-- Raft between DC-1 DC-2 -->
    <line x1="298" y1="188" x2="338" y2="188" stroke="#06d6a0" stroke-width="2" stroke-dasharray="5,3" class="flow-line" marker-end="url(#aGr)"/>
    <text x="318" y="181" text-anchor="middle" fill="#06d6a0" font-size="8">Raft</text>
    <line x1="298" y1="268" x2="338" y2="268" stroke="#06d6a0" stroke-width="2" stroke-dasharray="5,3" class="flow-line" marker-end="url(#aGr)"/>

    <!-- ===== City B ===== -->
    <rect x="660" y="10" width="300" height="390" rx="14" fill="rgba(247,37,133,.05)" stroke="rgba(247,37,133,.2)" stroke-dasharray="8,4"/>
    <text x="810" y="36" text-anchor="middle" fill="#f72585" font-size="15" font-weight="700">🏙️ 城市 B（异地灾备）</text>
    <text x="810" y="54" text-anchor="middle" fill="#8892b0" font-size="11">跨城延迟 &gt;30ms · 每个 Region 1 个异地 Follower (参与投票)</text>

    <rect x="680" y="84" width="260" height="296" rx="10" fill="rgba(247,37,133,.08)" stroke="rgba(247,37,133,.2)"/>
    <text x="810" y="105" text-anchor="middle" fill="#f72585" font-size="12" font-weight="700">DC-3 (异地)</text>
    <rect x="700" y="116" width="90" height="26" rx="5" fill="rgba(67,97,238,.2)" stroke="#4361ee"/>
    <text x="745" y="134" text-anchor="middle" fill="#fff" font-size="10">TiDB Server</text>
    <rect x="810" y="116" width="90" height="26" rx="5" fill="rgba(247,37,133,.2)" stroke="#f72585"/>
    <text x="855" y="134" text-anchor="middle" fill="#fff" font-size="10">PD ×1</text>

    <!-- TiKV-E (DC-3 异地 Follower) -->
    <rect x="690" y="150" width="240" height="72" rx="6" fill="rgba(247,37,133,.06)" stroke="rgba(247,37,133,.15)"/>
    <text x="810" y="166" text-anchor="middle" fill="#f72585" font-size="10" font-weight="700">TiKV-E (节点5)</text>
    <rect x="706" y="174" width="68" height="26" rx="4" fill="rgba(247,37,133,.1)" stroke="rgba(247,37,133,.3)"/>
    <text x="740" y="191" text-anchor="middle" fill="#f72585" font-size="9">R1 F</text>
    <rect x="782" y="174" width="68" height="26" rx="4" fill="rgba(247,37,133,.1)" stroke="rgba(247,37,133,.3)"/>
    <text x="816" y="191" text-anchor="middle" fill="#f72585" font-size="9">R2 F</text>
    <rect x="858" y="174" width="68" height="26" rx="4" fill="rgba(247,37,133,.1)" stroke="rgba(247,37,133,.3)"/>
    <text x="892" y="191" text-anchor="middle" fill="#f72585" font-size="9">R3 F</text>

    <!-- 🚫 Leader 约束标注 -->
    <rect x="690" y="228" width="240" height="32" rx="6" fill="rgba(239,71,111,.12)" stroke="#ef476f" stroke-width="1.2" stroke-dasharray="4,2"/>
    <text x="810" y="249" text-anchor="middle" fill="#ef476f" font-size="11" font-weight="700">🚫 正常情况 Leader 不会在此</text>

    <text x="810" y="276" text-anchor="middle" fill="#f72585" font-size="10" font-weight="600">仅 Follower：参与 Raft 投票 + 数据同步</text>
    <text x="810" y="294" text-anchor="middle" fill="#8892b0" font-size="9">写入时 Leader 等跨城 ACK（增加 ~30ms 延迟）</text>
    <text x="810" y="312" text-anchor="middle" fill="#8892b0" font-size="9">城市 A 整体故障 → 需<tspan fill="#ef476f" font-weight="600">人工干预</tspan>提升为 Leader</text>

    <!-- Placement Rule 约束框 -->
    <rect x="690" y="322" width="240" height="52" rx="5" fill="rgba(255,255,255,.03)" stroke="rgba(255,255,255,.1)"/>
    <text x="810" y="338" text-anchor="middle" fill="#fff" font-size="9" font-weight="600">Placement Rule 约束:</text>
    <text x="810" y="353" text-anchor="middle" fill="#ffd166" font-size="8">leader_constraints: region ∈ {city-a}</text>
    <text x="810" y="368" text-anchor="middle" fill="#8892b0" font-size="8">label: region="city-b", role=voter</text>

    <!-- Cross city -->
    <line x1="618" y1="188" x2="680" y2="188" stroke="#f72585" stroke-width="2" stroke-dasharray="8,5" class="flow-line" opacity=".7" marker-end="url(#aP)"/>
    <text x="649" y="178" text-anchor="middle" fill="#f72585" font-size="9">Raft 同步</text>
    <text x="649" y="202" text-anchor="middle" fill="#8892b0" font-size="8">&gt;30ms</text>

    <!-- ===== 下方：以 Region-1 为例的副本分布示意 ===== -->
    <rect x="18" y="413" width="942" height="155" rx="10" fill="rgba(255,255,255,.02)" stroke="rgba(255,255,255,.08)"/>
    <text x="490" y="436" text-anchor="middle" fill="#fff" font-size="13" font-weight="700">以 Region-1 为例：5 副本分布详解</text>

    <!-- 5个副本的可视化 -->
    <rect x="48" y="450" width="120" height="50" rx="6" fill="url(#lgR1)" stroke="#ffd166"/>
    <text x="108" y="470" text-anchor="middle" fill="#ffd166" font-size="11" font-weight="700">R1 ★ Leader</text>
    <text x="108" y="490" text-anchor="middle" fill="#ffd166" font-size="9">TiKV-A (DC-1)</text>

    <rect x="188" y="450" width="120" height="50" rx="6" fill="rgba(136,146,176,.08)" stroke="#8892b0"/>
    <text x="248" y="470" text-anchor="middle" fill="#8892b0" font-size="11">R1 Follower</text>
    <text x="248" y="490" text-anchor="middle" fill="#8892b0" font-size="9">TiKV-B (DC-1)</text>

    <rect x="328" y="450" width="120" height="50" rx="6" fill="rgba(136,146,176,.08)" stroke="#8892b0"/>
    <text x="388" y="470" text-anchor="middle" fill="#8892b0" font-size="11">R1 Follower</text>
    <text x="388" y="490" text-anchor="middle" fill="#8892b0" font-size="9">TiKV-C (DC-2)</text>

    <rect x="468" y="450" width="120" height="50" rx="6" fill="rgba(136,146,176,.08)" stroke="#8892b0"/>
    <text x="528" y="470" text-anchor="middle" fill="#8892b0" font-size="11">R1 Follower</text>
    <text x="528" y="490" text-anchor="middle" fill="#8892b0" font-size="9">TiKV-D (DC-2)</text>

    <rect x="608" y="450" width="120" height="50" rx="6" fill="rgba(247,37,133,.1)" stroke="rgba(247,37,133,.3)"/>
    <text x="668" y="470" text-anchor="middle" fill="#f72585" font-size="11">R1 Follower</text>
    <text x="668" y="490" text-anchor="middle" fill="#f72585" font-size="9">TiKV-E (DC-3)</text>

    <!-- 分隔线和标注 -->
    <line x1="593" y1="448" x2="593" y2="503" stroke="rgba(247,37,133,.4)" stroke-width="1" stroke-dasharray="3,3"/>
    <text x="320" y="520" text-anchor="middle" fill="#ffd166" font-size="10" font-weight="600">← 1 Leader + 3 Follower (同城, &lt;2ms) →</text>
    <text x="668" y="520" text-anchor="middle" fill="#f72585" font-size="10" font-weight="600">1 Follower (异地)</text>

    <!-- 故障场景说明 -->
    <text x="490" y="543" text-anchor="middle" fill="#fff" font-size="11" font-weight="600">5 Voter 多数派 = 3 → 任一 DC 故障 (丢 ≤2 副本)，剩余 ≥3 副本 = 多数派 → 自动选举 RPO=0</text>
    <text x="490" y="561" text-anchor="middle" fill="#8892b0" font-size="11">代价：写入需等异地 DC-3 确认 (额外 ~30ms 延迟) · 城市 A 整体故障 → 需<tspan fill="#ef476f" font-weight="600">人工干预</tspan> (pd-ctl unsafe remove-failed-stores)</text>
  </svg>
</div>`;
}
