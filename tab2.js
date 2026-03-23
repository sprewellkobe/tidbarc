// Tab 2: 高可用故障切换（含 Region 概念）
let faultTimer = null, logIdx = 0;

function initTab2() {
  document.getElementById('tab1').innerHTML = `
<div class="section-title">交互式故障切换模拟 — Region 级别的 Raft 选举</div>
<div class="section-desc">TiKV 故障切换的核心是 <strong>Region Level</strong> 的 Raft 选举：每个 Region 有自己独立的 Raft Group，宕机切换的是 <strong>Region Leader</strong>，不同 Region 可以独立选举。点击按钮观察不同故障场景下 Region Leader 如何迁移。</div>
<div class="legend">
  <div class="legend-item"><div class="legend-dot" style="background:#ffd166"></div>Region Leader</div>
  <div class="legend-item"><div class="legend-dot" style="background:#8892b0"></div>Region Follower</div>
  <div class="legend-item"><div class="legend-dot" style="background:#ef476f"></div>故障节点</div>
  <div class="legend-item"><div class="legend-dot" style="background:#06d6a0"></div>新选举 Leader</div>
</div>
<div class="controls">
  <button id="btn-tikv" class="ctrl-btn fault-btn" onclick="simFault('tikv')">💥 TiKV-1 宕机</button>
  <button id="btn-tidb" class="ctrl-btn fault-btn" onclick="simFault('tidb')">💥 TiDB Server 宕机</button>
  <button id="btn-dc" class="ctrl-btn fault-btn" onclick="simFault('dc')">💥 整个 DC-1 故障</button>
  <button id="btn-pd" class="ctrl-btn fault-btn" onclick="simFault('pd')">💥 PD Leader 宕机</button>
  <button class="ctrl-btn reset-btn" onclick="resetFault()">🔄 重置</button>
</div>
<div class="diagram-container">
  <svg id="fSvg" width="960" height="600" viewBox="0 0 960 600">
    <defs>
      <filter id="fG"><feGaussianBlur stdDeviation="4" result="b"/><feFlood flood-color="#ef476f" flood-opacity=".6" result="c"/><feComposite in="c" in2="b" operator="in" result="g"/><feMerge><feMergeNode in="g"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      <filter id="sG"><feGaussianBlur stdDeviation="4" result="b"/><feFlood flood-color="#06d6a0" flood-opacity=".6" result="c"/><feComposite in="c" in2="b" operator="in" result="g"/><feMerge><feMergeNode in="g"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      <linearGradient id="fLgR1" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#ffd166" stop-opacity="0.3"/><stop offset="100%" stop-color="#ffd166" stop-opacity="0.08"/></linearGradient>
      <linearGradient id="fLgR2" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#06d6a0" stop-opacity="0.3"/><stop offset="100%" stop-color="#06d6a0" stop-opacity="0.08"/></linearGradient>
      <linearGradient id="fLgR3" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#9d4edd" stop-opacity="0.3"/><stop offset="100%" stop-color="#9d4edd" stop-opacity="0.08"/></linearGradient>
      <marker id="fAg" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto"><path d="M0,0 L8,3 L0,6" fill="#06d6a0"/></marker>
      <marker id="fAy" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto"><path d="M0,0 L8,3 L0,6" fill="#ffd166"/></marker>
      <marker id="fAw" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto"><path d="M0,0 L8,3 L0,6" fill="#4cc9f0"/></marker>
      <marker id="fAr" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto"><path d="M0,0 L8,3 L0,6" fill="#ef476f"/></marker>
    </defs>

    <!-- ===== 客户端 + 负载均衡层 ===== -->
    <rect x="370" y="4" width="220" height="28" rx="14" fill="rgba(76,201,240,.12)" stroke="#4cc9f0" stroke-width="1.2"/>
    <text x="440" y="16" text-anchor="middle" fill="#fff" font-size="9" font-weight="600">👤 Client App</text>
    <text x="530" y="16" text-anchor="middle" fill="#4cc9f0" font-size="8">SQL 请求</text>

    <rect id="r-lb" x="410" y="40" width="140" height="24" rx="12" fill="rgba(76,201,240,.08)" stroke="#4cc9f0" stroke-width="1"/>
    <text x="480" y="56" text-anchor="middle" fill="#4cc9f0" font-size="9" font-weight="600">⚖️ Load Balancer</text>

    <!-- LB → DC-1 TiDB -->
    <line id="lb-dc1" x1="430" y1="64" x2="162" y2="98" stroke="#4cc9f0" stroke-width="1.5" stroke-dasharray="4,3" opacity=".7" marker-end="url(#fAw)"/>
    <text id="lb-dc1-label" x="280" y="74" text-anchor="middle" fill="#4cc9f0" font-size="7" opacity=".8">33%</text>
    <!-- LB → DC-2 TiDB -->
    <line id="lb-dc2" x1="480" y1="64" x2="477" y2="98" stroke="#4cc9f0" stroke-width="1.5" stroke-dasharray="4,3" opacity=".7" marker-end="url(#fAw)"/>
    <text id="lb-dc2-label" x="482" y="74" text-anchor="middle" fill="#4cc9f0" font-size="7" opacity=".8">33%</text>
    <!-- LB → DC-3 TiDB -->
    <line id="lb-dc3" x1="530" y1="64" x2="792" y2="98" stroke="#4cc9f0" stroke-width="1.5" stroke-dasharray="4,3" opacity=".7" marker-end="url(#fAw)"/>
    <text id="lb-dc3-label" x="680" y="74" text-anchor="middle" fill="#4cc9f0" font-size="7" opacity=".8">33%</text>

    <!-- ===== DC-1 ===== -->
    <rect id="dc1bg" x="15" y="88" width="295" height="380" rx="12" fill="rgba(67,97,238,.08)" stroke="rgba(67,97,238,.3)" stroke-width="1.5"/>
    <text x="162" y="108" text-anchor="middle" fill="#4361ee" font-size="13" font-weight="700">DC-1</text>

    <!-- TiDB x2 -->
    <rect id="r-tidb1" x="25" y="118" width="130" height="30" rx="6" fill="rgba(67,97,238,.25)" stroke="#4361ee" stroke-width="1.2"/>
    <text x="90" y="138" text-anchor="middle" fill="#fff" font-size="10" font-weight="600">TiDB Server</text>
    <circle id="s-tidb1" cx="145" cy="127" r="4" fill="#06d6a0"/>
    <rect id="r-tidb2" x="170" y="118" width="130" height="30" rx="6" fill="rgba(67,97,238,.25)" stroke="#4361ee" stroke-width="1.2"/>
    <text x="235" y="138" text-anchor="middle" fill="#fff" font-size="10" font-weight="600">TiDB Server</text>
    <circle id="s-tidb2" cx="290" cy="127" r="4" fill="#06d6a0"/>

    <!-- TiKV-1 with Regions -->
    <rect id="r-tikv1" x="25" y="156" width="280" height="100" rx="8" fill="rgba(6,214,160,.08)" stroke="rgba(6,214,160,.3)" stroke-width="1.2"/>
    <text x="162" y="173" text-anchor="middle" fill="#06d6a0" font-size="10" font-weight="700">TiKV-1</text>
    <circle id="s-tikv1" cx="290" cy="164" r="4" fill="#06d6a0"/>
    <!-- R1 Leader -->
    <rect id="reg-t1-r1" x="32" y="180" width="82" height="34" rx="4" fill="url(#fLgR1)" stroke="#ffd166" stroke-width="1.2"/>
    <text id="reg-t1-r1-name" x="73" y="194" text-anchor="middle" fill="#ffd166" font-size="9" font-weight="700">Region-1</text>
    <text id="reg-t1-r1-role" x="73" y="208" text-anchor="middle" fill="#ffd166" font-size="8" font-weight="600">★ Leader</text>
    <!-- R3 Follower -->
    <rect id="reg-t1-r3" x="120" y="180" width="82" height="34" rx="4" fill="rgba(136,146,176,.1)" stroke="#8892b0" stroke-width="1"/>
    <text x="161" y="194" text-anchor="middle" fill="#8892b0" font-size="9">Region-3</text>
    <text x="161" y="208" text-anchor="middle" fill="#8892b0" font-size="8">Follower</text>
    <!-- R5 Follower -->
    <rect id="reg-t1-r5" x="208" y="180" width="82" height="34" rx="4" fill="rgba(136,146,176,.1)" stroke="#8892b0" stroke-width="1"/>
    <text x="249" y="194" text-anchor="middle" fill="#8892b0" font-size="9">Region-5</text>
    <text x="249" y="208" text-anchor="middle" fill="#8892b0" font-size="8">Follower</text>
    <!-- R4 Leader -->
    <rect id="reg-t1-r4" x="32" y="220" width="82" height="30" rx="4" fill="url(#fLgR1)" stroke="#ffd166" stroke-width="1.2"/>
    <text id="reg-t1-r4-name" x="73" y="235" text-anchor="middle" fill="#ffd166" font-size="9" font-weight="700">Region-4</text>
    <text id="reg-t1-r4-role" x="73" y="246" text-anchor="middle" fill="#ffd166" font-size="8" font-weight="600">★ Leader</text>

    <!-- TiKV-2 with Regions -->
    <rect id="r-tikv2" x="25" y="264" width="280" height="80" rx="8" fill="rgba(6,214,160,.08)" stroke="rgba(6,214,160,.3)" stroke-width="1.2"/>
    <text x="162" y="281" text-anchor="middle" fill="#06d6a0" font-size="10" font-weight="700">TiKV-2</text>
    <circle id="s-tikv2" cx="290" cy="272" r="4" fill="#06d6a0"/>
    <!-- R2 Follower -->
    <rect id="reg-t2-r2" x="32" y="288" width="82" height="34" rx="4" fill="rgba(136,146,176,.1)" stroke="#8892b0" stroke-width="1"/>
    <text x="73" y="302" text-anchor="middle" fill="#8892b0" font-size="9">Region-2</text>
    <text x="73" y="316" text-anchor="middle" fill="#8892b0" font-size="8">Follower</text>
    <!-- R6 Follower -->
    <rect id="reg-t2-r6" x="120" y="288" width="82" height="34" rx="4" fill="rgba(136,146,176,.1)" stroke="#8892b0" stroke-width="1"/>
    <text x="161" y="302" text-anchor="middle" fill="#8892b0" font-size="9">Region-6</text>
    <text x="161" y="316" text-anchor="middle" fill="#8892b0" font-size="8">Follower</text>

    <!-- PD-1 -->
    <rect id="r-pd1" x="62" y="360" width="200" height="32" rx="6" fill="rgba(157,78,221,.2)" stroke="#9d4edd" stroke-width="1.2"/>
    <text x="162" y="381" text-anchor="middle" fill="#fff" font-size="10" font-weight="600">PD-1</text>
    <circle id="s-pd1" cx="250" cy="370" r="4" fill="#06d6a0"/>
    <text id="role-pd1" x="162" y="405" text-anchor="middle" fill="#9d4edd" font-size="10" font-weight="700">★ PD Leader</text>

    <text x="162" y="425" text-anchor="middle" fill="#8892b0" font-size="9">R1★ R4★ Leader 在此节点</text>
    <text x="162" y="440" text-anchor="middle" fill="#ffd166" font-size="8">R2 R6 Follower 在此 DC</text>

    <!-- ===== DC-2 ===== -->
    <rect id="dc2bg" x="330" y="88" width="295" height="380" rx="12" fill="rgba(6,214,160,.08)" stroke="rgba(6,214,160,.3)" stroke-width="1.5"/>
    <text x="477" y="108" text-anchor="middle" fill="#06d6a0" font-size="13" font-weight="700">DC-2</text>

    <!-- TiDB x2 -->
    <rect id="r-tidb3" x="340" y="118" width="130" height="30" rx="6" fill="rgba(67,97,238,.25)" stroke="#4361ee" stroke-width="1.2"/>
    <text x="405" y="138" text-anchor="middle" fill="#fff" font-size="10" font-weight="600">TiDB Server</text>
    <circle id="s-tidb3" cx="460" cy="127" r="4" fill="#06d6a0"/>
    <rect id="r-tidb4" x="485" y="118" width="130" height="30" rx="6" fill="rgba(67,97,238,.25)" stroke="#4361ee" stroke-width="1.2"/>
    <text x="550" y="138" text-anchor="middle" fill="#fff" font-size="10" font-weight="600">TiDB Server</text>
    <circle id="s-tidb4" cx="605" cy="127" r="4" fill="#06d6a0"/>

    <!-- TiKV-3 with Regions -->
    <rect id="r-tikv3" x="340" y="156" width="280" height="100" rx="8" fill="rgba(6,214,160,.08)" stroke="rgba(6,214,160,.3)" stroke-width="1.2"/>
    <text x="477" y="173" text-anchor="middle" fill="#06d6a0" font-size="10" font-weight="700">TiKV-3</text>
    <circle id="s-tikv3" cx="605" cy="164" r="4" fill="#06d6a0"/>
    <!-- R1 Follower -->
    <rect id="reg-t3-r1" x="347" y="180" width="82" height="34" rx="4" fill="rgba(136,146,176,.1)" stroke="#8892b0" stroke-width="1"/>
    <text id="reg-t3-r1-name" x="388" y="194" text-anchor="middle" fill="#8892b0" font-size="9">Region-1</text>
    <text id="reg-t3-r1-role" x="388" y="208" text-anchor="middle" fill="#8892b0" font-size="8">Follower</text>
    <!-- R5 Leader -->
    <rect id="reg-t3-r5" x="435" y="180" width="82" height="34" rx="4" fill="url(#fLgR1)" stroke="#ffd166" stroke-width="1.2"/>
    <text x="476" y="194" text-anchor="middle" fill="#ffd166" font-size="9" font-weight="700">Region-5</text>
    <text x="476" y="208" text-anchor="middle" fill="#ffd166" font-size="8" font-weight="600">★ Leader</text>
    <!-- R3 Follower -->
    <rect id="reg-t3-r3" x="523" y="180" width="82" height="34" rx="4" fill="rgba(136,146,176,.1)" stroke="#8892b0" stroke-width="1"/>
    <text x="564" y="194" text-anchor="middle" fill="#8892b0" font-size="9">Region-3</text>
    <text x="564" y="208" text-anchor="middle" fill="#8892b0" font-size="8">Follower</text>
    <!-- R4 Follower -->
    <rect id="reg-t3-r4" x="347" y="220" width="82" height="30" rx="4" fill="rgba(136,146,176,.1)" stroke="#8892b0" stroke-width="1"/>
    <text x="388" y="235" text-anchor="middle" fill="#8892b0" font-size="9">Region-4</text>
    <text x="388" y="246" text-anchor="middle" fill="#8892b0" font-size="8">Follower</text>

    <!-- TiKV-4 with Regions -->
    <rect id="r-tikv4" x="340" y="264" width="280" height="80" rx="8" fill="rgba(6,214,160,.08)" stroke="rgba(6,214,160,.3)" stroke-width="1.2"/>
    <text x="477" y="281" text-anchor="middle" fill="#06d6a0" font-size="10" font-weight="700">TiKV-4</text>
    <circle id="s-tikv4" cx="605" cy="272" r="4" fill="#06d6a0"/>
    <!-- R2 Leader -->
    <rect id="reg-t4-r2" x="347" y="288" width="82" height="34" rx="4" fill="url(#fLgR1)" stroke="#ffd166" stroke-width="1.2"/>
    <text id="reg-t4-r2-name" x="388" y="302" text-anchor="middle" fill="#ffd166" font-size="9" font-weight="700">Region-2</text>
    <text id="reg-t4-r2-role" x="388" y="316" text-anchor="middle" fill="#ffd166" font-size="8" font-weight="600">★ Leader</text>
    <!-- R6 Follower -->
    <rect id="reg-t4-r6" x="435" y="288" width="82" height="34" rx="4" fill="rgba(136,146,176,.1)" stroke="#8892b0" stroke-width="1"/>
    <text x="476" y="302" text-anchor="middle" fill="#8892b0" font-size="9">Region-6</text>
    <text x="476" y="316" text-anchor="middle" fill="#8892b0" font-size="8">Follower</text>

    <!-- PD-2 -->
    <rect id="r-pd2" x="377" y="360" width="200" height="32" rx="6" fill="rgba(157,78,221,.2)" stroke="#9d4edd" stroke-width="1.2"/>
    <text x="477" y="381" text-anchor="middle" fill="#fff" font-size="10" font-weight="600">PD-2</text>
    <circle id="s-pd2" cx="565" cy="370" r="4" fill="#06d6a0"/>
    <text id="role-pd2" x="477" y="405" text-anchor="middle" fill="#8892b0" font-size="10">PD Follower</text>

    <text x="477" y="425" text-anchor="middle" fill="#8892b0" font-size="9">R5★ R2★ Leader 在此 DC</text>
    <text x="477" y="440" text-anchor="middle" fill="#06d6a0" font-size="8">R1 R3 R4 R6 Follower 在此 DC</text>

    <!-- ===== DC-3 ===== -->
    <rect id="dc3bg" x="645" y="88" width="295" height="380" rx="12" fill="rgba(157,78,221,.08)" stroke="rgba(157,78,221,.3)" stroke-width="1.5"/>
    <text x="792" y="108" text-anchor="middle" fill="#9d4edd" font-size="13" font-weight="700">DC-3</text>

    <!-- TiDB x2 -->
    <rect id="r-tidb5" x="655" y="118" width="130" height="30" rx="6" fill="rgba(67,97,238,.25)" stroke="#4361ee" stroke-width="1.2"/>
    <text x="720" y="138" text-anchor="middle" fill="#fff" font-size="10" font-weight="600">TiDB Server</text>
    <circle id="s-tidb5" cx="775" cy="127" r="4" fill="#06d6a0"/>
    <rect id="r-tidb6" x="800" y="118" width="130" height="30" rx="6" fill="rgba(67,97,238,.25)" stroke="#4361ee" stroke-width="1.2"/>
    <text x="865" y="138" text-anchor="middle" fill="#fff" font-size="10" font-weight="600">TiDB Server</text>
    <circle id="s-tidb6" cx="920" cy="127" r="4" fill="#06d6a0"/>

    <!-- TiKV-5 with Regions -->
    <rect id="r-tikv5" x="655" y="156" width="280" height="100" rx="8" fill="rgba(6,214,160,.08)" stroke="rgba(6,214,160,.3)" stroke-width="1.2"/>
    <text x="792" y="173" text-anchor="middle" fill="#06d6a0" font-size="10" font-weight="700">TiKV-5</text>
    <circle id="s-tikv5" cx="920" cy="164" r="4" fill="#06d6a0"/>
    <!-- R1 Follower -->
    <rect id="reg-t5-r1" x="662" y="180" width="82" height="34" rx="4" fill="rgba(136,146,176,.1)" stroke="#8892b0" stroke-width="1"/>
    <text x="703" y="194" text-anchor="middle" fill="#8892b0" font-size="9">Region-1</text>
    <text x="703" y="208" text-anchor="middle" fill="#8892b0" font-size="8">Follower</text>
    <!-- R3 Leader -->
    <rect id="reg-t5-r3" x="750" y="180" width="82" height="34" rx="4" fill="url(#fLgR1)" stroke="#ffd166" stroke-width="1.2"/>
    <text x="791" y="194" text-anchor="middle" fill="#ffd166" font-size="9" font-weight="700">Region-3</text>
    <text x="791" y="208" text-anchor="middle" fill="#ffd166" font-size="8" font-weight="600">★ Leader</text>
    <!-- R5 Follower -->
    <rect id="reg-t5-r5" x="838" y="180" width="82" height="34" rx="4" fill="rgba(136,146,176,.1)" stroke="#8892b0" stroke-width="1"/>
    <text x="879" y="194" text-anchor="middle" fill="#8892b0" font-size="9">Region-5</text>
    <text x="879" y="208" text-anchor="middle" fill="#8892b0" font-size="8">Follower</text>
    <!-- R4 Follower -->
    <rect id="reg-t5-r4" x="662" y="220" width="82" height="30" rx="4" fill="rgba(136,146,176,.1)" stroke="#8892b0" stroke-width="1"/>
    <text id="reg-t5-r4-name" x="703" y="235" text-anchor="middle" fill="#8892b0" font-size="9">Region-4</text>
    <text id="reg-t5-r4-role" x="703" y="246" text-anchor="middle" fill="#8892b0" font-size="8">Follower</text>

    <!-- TiKV-6 with Regions -->
    <rect id="r-tikv6" x="655" y="264" width="280" height="80" rx="8" fill="rgba(6,214,160,.08)" stroke="rgba(6,214,160,.3)" stroke-width="1.2"/>
    <text x="792" y="281" text-anchor="middle" fill="#06d6a0" font-size="10" font-weight="700">TiKV-6</text>
    <circle id="s-tikv6" cx="920" cy="272" r="4" fill="#06d6a0"/>
    <!-- R2 Follower -->
    <rect id="reg-t6-r2" x="662" y="288" width="82" height="34" rx="4" fill="rgba(136,146,176,.1)" stroke="#8892b0" stroke-width="1"/>
    <text x="703" y="302" text-anchor="middle" fill="#8892b0" font-size="9">Region-2</text>
    <text x="703" y="316" text-anchor="middle" fill="#8892b0" font-size="8">Follower</text>
    <!-- R6 Leader -->
    <rect id="reg-t6-r6" x="750" y="288" width="82" height="34" rx="4" fill="url(#fLgR1)" stroke="#ffd166" stroke-width="1.2"/>
    <text id="reg-t6-r6-name" x="791" y="302" text-anchor="middle" fill="#ffd166" font-size="9" font-weight="700">Region-6</text>
    <text id="reg-t6-r6-role" x="791" y="316" text-anchor="middle" fill="#ffd166" font-size="8" font-weight="600">★ Leader</text>

    <!-- PD-3 -->
    <rect id="r-pd3" x="692" y="360" width="200" height="32" rx="6" fill="rgba(157,78,221,.2)" stroke="#9d4edd" stroke-width="1.2"/>
    <text x="792" y="381" text-anchor="middle" fill="#fff" font-size="10" font-weight="600">PD-3</text>
    <circle id="s-pd3" cx="880" cy="370" r="4" fill="#06d6a0"/>
    <text id="role-pd3" x="792" y="405" text-anchor="middle" fill="#8892b0" font-size="10">PD Follower</text>

    <text x="792" y="425" text-anchor="middle" fill="#8892b0" font-size="9">R3★ R6★ Leader 在此 DC</text>
    <text x="792" y="440" text-anchor="middle" fill="#ffd166" font-size="8">R1 R4 R5 R2 Follower 在此 DC</text>

    <!-- ===== Raft 复制连线 ===== -->
    <!-- Region-1: DC-1 → DC-2 -->
    <line id="raft-r1-12" x1="114" y1="197" x2="347" y2="197" stroke="#ffd166" stroke-width="1.2" stroke-dasharray="5,3" class="flow-line" opacity=".5" marker-end="url(#fAy)"/>
    <!-- Region-1: DC-2 → DC-3 -->
    <line id="raft-r1-23" x1="429" y1="197" x2="662" y2="197" stroke="#ffd166" stroke-width="1" stroke-dasharray="5,3" class="flow-line" opacity=".3" marker-end="url(#fAy)"/>

    <!-- ===== 状态 Banner ===== -->
    <rect id="sBanner" x="15" y="474" width="925" height="116" rx="12" fill="rgba(6,214,160,.08)" stroke="rgba(6,214,160,.3)" stroke-width="1.5"/>
    <text id="sTitle" x="480" y="500" text-anchor="middle" fill="#06d6a0" font-size="14" font-weight="700">✅ 集群正常运行中</text>
    <text id="sDetail" x="480" y="522" text-anchor="middle" fill="#8892b0" font-size="11">所有节点健康 · 3 DC 均可读写 · 6 个 Region 各有 3 副本，Leader 均匀分布在 3 个 DC</text>
    <text id="sMetric" x="480" y="542" text-anchor="middle" fill="#8892b0" font-size="10">Region Leader 分布: DC-1 → R1★ R4★ | DC-2 → R2★ R5★ | DC-3 → R3★ R6★ | PD Leader: PD-1</text>
    <text id="sNote" x="480" y="562" text-anchor="middle" fill="#8892b0" font-size="10">多数派 = 2/3 → 任一节点故障后，对应 Region 的 Follower 自动选举为新 Leader</text>
    <text id="sExtra" x="480" y="580" text-anchor="middle" fill="#8892b0" font-size="9"></text>
  </svg>
</div>
<div class="section-title">故障切换日志</div>
<div class="log-panel" id="logP"><div class="log-entry"><span class="log-time">[00:00.0]</span> <span class="log-success">系统就绪，等待故障模拟...</span></div></div>`;
}

function addLog(m,t='info'){const p=document.getElementById('logP');if(!p)return;const tm=(logIdx*.8).toFixed(1).padStart(5,'0');const d=document.createElement('div');d.className='log-entry';d.innerHTML=`<span class="log-time">[00:${tm}]</span> <span class="log-${t}">${m}</span>`;p.appendChild(d);p.scrollTop=p.scrollHeight;logIdx++;}

function setNS(id,fail){
  const c=document.getElementById('s-'+id);
  if(c){c.setAttribute('fill',fail?'#ef476f':'#06d6a0');fail?c.classList.add('animate-pulse'):c.classList.remove('animate-pulse');}
  const r=document.getElementById('r-'+id);
  if(r&&fail){r.setAttribute('fill','rgba(239,71,111,.15)');r.setAttribute('stroke','#ef476f');r.setAttribute('filter','url(#fG)');}
}

// 标记 Region 为故障（变灰红）
function setRegFail(regId){
  const el=document.getElementById(regId);
  if(el){el.setAttribute('fill','rgba(239,71,111,.15)');el.setAttribute('stroke','#ef476f');el.setAttribute('stroke-dasharray','3,2');}
}

// 标记 Region 为新 Leader（闪绿光）
function setRegNewLeader(regId,nameId,roleId,regName){
  const el=document.getElementById(regId);
  if(el){el.setAttribute('fill','url(#fLgR2)');el.setAttribute('stroke','#06d6a0');el.setAttribute('stroke-width','2');el.setAttribute('filter','url(#sG)');}
  const n=document.getElementById(nameId);
  if(n){n.setAttribute('fill','#06d6a0');n.setAttribute('font-weight','700');}
  const ro=document.getElementById(roleId);
  if(ro){ro.textContent='★ New Leader';ro.setAttribute('fill','#06d6a0');ro.setAttribute('font-weight','700');}
}

function setBanner(title,detail,metric,color,note,extra){
  const t=document.getElementById('sTitle');if(t){t.textContent=title;t.setAttribute('fill',color);}
  const d=document.getElementById('sDetail');if(d)d.textContent=detail;
  const m=document.getElementById('sMetric');if(m)m.textContent=metric;
  const n=document.getElementById('sNote');if(n)n.textContent=note||'';
  const e=document.getElementById('sExtra');if(e)e.textContent=extra||'';
  const b=document.getElementById('sBanner');if(b){b.setAttribute('stroke',color);b.setAttribute('fill',color.replace(')',',0.08)').replace('rgb','rgba'));}
}

// 设置 LB 到某个 DC 的流量线状态
// state: 'normal' | 'fail' | 'boost'
function setLBFlow(dc,state,label){
  const line=document.getElementById('lb-dc'+dc);
  const lbl=document.getElementById('lb-dc'+dc+'-label');
  if(!line)return;
  if(state==='fail'){
    line.setAttribute('stroke','#ef476f');line.setAttribute('opacity','0.4');line.setAttribute('stroke-width','1');
    line.setAttribute('marker-end','url(#fAr)');
    if(lbl){lbl.textContent='✕ 断开';lbl.setAttribute('fill','#ef476f');}
  } else if(state==='boost'){
    line.setAttribute('stroke','#06d6a0');line.setAttribute('opacity','1');line.setAttribute('stroke-width','2.5');
    line.setAttribute('marker-end','url(#fAg)');
    if(lbl){lbl.textContent=label||'50%';lbl.setAttribute('fill','#06d6a0');}
  } else {
    line.setAttribute('stroke','#4cc9f0');line.setAttribute('opacity','.7');line.setAttribute('stroke-width','1.5');
    line.setAttribute('marker-end','url(#fAw)');
    if(lbl){lbl.textContent=label||'33%';lbl.setAttribute('fill','#4cc9f0');}
  }
}

function resetLBFlow(){
  [1,2,3].forEach(dc=>setLBFlow(dc,'normal','33%'));
}

function runSteps(steps){if(faultTimer)clearTimeout(faultTimer);let i=0;(function go(){if(i<steps.length){steps[i++]();faultTimer=setTimeout(go,1200);}})();}

function highlightFaultBtn(type){
  ['tikv','tidb','dc','pd'].forEach(t=>{
    const b=document.getElementById('btn-'+t);
    if(b){
      if(t===type){b.classList.add('active-btn');b.classList.remove('fault-btn');}
      else{b.classList.remove('active-btn');b.classList.add('fault-btn');}
    }
  });
}

function resetFaultBtns(){
  ['tikv','tidb','dc','pd'].forEach(t=>{
    const b=document.getElementById('btn-'+t);
    if(b){b.classList.remove('active-btn');b.classList.add('fault-btn');}
  });
}

function simFault(t){resetFault();highlightFaultBtn(t);setTimeout(()=>{({tikv:simTiKV,tidb:simTiDB,dc:simDC,pd:simPD})[t]();},300);}

function simTiKV(){runSteps([
  ()=>{
    addLog('⚡ TiKV-1 宕机! 该节点上的 Region-1 Leader、Region-4 Leader 全部不可用!','error');
    setNS('tikv1',true);
    // 标记 TiKV-1 上所有 Region 为故障
    ['reg-t1-r1','reg-t1-r3','reg-t1-r5','reg-t1-r4'].forEach(r=>setRegFail(r));
    setBanner('⚠️ TiKV-1 故障 — Region Leader 切换中...',
      'TiKV-1 节点宕机 → Region-1、Region-4 的 Leader 不可用',
      'Region-1 ★❌ | Region-4 ★❌ | 其他 Region 不受影响',
      '#ef476f',
      'Region-3/5 的 Follower 副本也丢失，但 Leader 在其他 DC，不影响读写');
  },
  ()=>addLog('🔍 PD 检测到 TiKV-1 心跳超时 (election-timeout: ~10s)','warn'),
  ()=>addLog('🗳️ Region-1 Raft Group: TiKV-3(DC-2) 发起 RequestVote(term=2)','info'),
  ()=>addLog('✅ Region-1: TiKV-3 获得 TiKV-5 投票 → 2/3 多数派，当选新 Leader!','success'),
  ()=>{
    addLog('👑 Region-1: TiKV-3 (DC-2) 成为新 Leader','success');
    setRegNewLeader('reg-t3-r1','reg-t3-r1-name','reg-t3-r1-role','Region-1');
  },
  ()=>addLog('🗳️ Region-4 Raft Group: TiKV-5(DC-3) 发起 RequestVote(term=2)','info'),
  ()=>{
    addLog('👑 Region-4: TiKV-5 (DC-3) 成为新 Leader (TiKV-3 投票确认)','success');
    setRegNewLeader('reg-t5-r4','reg-t5-r4-name','reg-t5-r4-role','Region-4');
  },
  ()=>addLog('📝 两个 Region 的新 Leader 开始接受读写，客户端自动重定向','info'),
  ()=>{
    addLog('🔄 PD 调度: 补充副本到存活节点（Region-1 → TiKV-4, Region-4 → TiKV-6）','info');
    setBanner('✅ Region Leader 切换完成 · 服务恢复',
      'Region-1 → TiKV-3(DC-2) | Region-4 → TiKV-5(DC-3) 成为新 Leader',
      'R1★→DC-2 | R2★DC-2 | R3★DC-3 | R4★→DC-3 | R5★DC-2 | R6★DC-3',
      '#06d6a0',
      '每个 Region 独立 Raft 选举，互不影响 · RPO=0 零数据丢失 · 耗时 ~10-30s',
      'PD 后台调度补副本: 保持每个 Region 3 副本');
  },
  ()=>addLog('✅ 单节点故障 → 各 Region 独立选举 → 耗时 ~10-30s · RPO=0','success'),
]);}

function simTiDB(){runSteps([
  ()=>{addLog('⚡ DC-1 的一个 TiDB Server 宕机!','error');setNS('tidb1',true);
    setBanner('⚠️ TiDB Server 故障',
      'TiDB Server 无状态, 不持有 Region 数据 → 不影响 Raft 选举',
      'TiDB Server ❌ | 其余 5 个正常 | 所有 Region Leader 不受影响',
      '#ffd166',
      'Region Leader 分布不变: DC-1 → R1★ R4★ | DC-2 → R2★ R5★ | DC-3 → R3★ R6★');
  },
  ()=>addLog('🔍 LB 健康检查失败: DC-1 的一个 TiDB Server 不可达','warn'),
  ()=>{
    addLog('⚡ LB 摘除故障 TiDB Server, 流量重新分配到其余 5 个实例','info');
    setLBFlow(1,'normal','20%');
    setLBFlow(2,'boost','40%');
    setLBFlow(3,'boost','40%');
  },
  ()=>addLog('📝 TiDB Server 无状态: 不持有 Region 副本, 不参与 Raft 选举','info'),
  ()=>addLog('📝 各 Region 的 Leader/Follower 完全不受影响, 数据层零影响','info'),
  ()=>{addLog('✅ 客户端重连即可, 切换耗时 <3s','success');
    setBanner('✅ TiDB Server 故障恢复 — 服务正常',
      'TiDB Server 无状态 → 流量自动分摊到 5 个实例 → Region 层无感知',
      'TiDB Server: 5/6 在线 | 所有 Region Leader 正常 | 数据层零影响 | <3s',
      '#06d6a0',
      '关键: TiDB Server 不持有 Region 数据副本，故障不触发 Raft 选举');
  },
]);}

function simDC(){runSteps([
  ()=>{
    addLog('💥 DC-1 整个数据中心断电! TiDB Server×2 + TiKV-1 + TiKV-2 + PD-1 全部离线!','error');
    ['tidb1','tidb2','tikv1','tikv2','pd1'].forEach(n=>setNS(n,true));
    ['reg-t1-r1','reg-t1-r3','reg-t1-r5','reg-t1-r4','reg-t2-r2','reg-t2-r6'].forEach(r=>setRegFail(r));
    setLBFlow(1,'fail');
    const bg=document.getElementById('dc1bg');if(bg){bg.setAttribute('fill','rgba(239,71,111,.1)');bg.setAttribute('stroke','#ef476f');}
    setBanner('🚨 DC-1 整体故障! 多个 Region 需要重新选举 Leader',
      'DC-1 丢失: Region-1 Leader + Region-4 Leader + 多个 Follower 副本',
      'Region-1★❌ Region-4★❌ | Region-2/3/5/6 Leader 在 DC-2/DC-3，不受影响',
      '#ef476f',
      'DC-2 + DC-3 剩余 2/3 节点 → 每个 Region 至少 2 副本存活 = 多数派 ✓');
  },
  ()=>addLog('🔍 PD-2/PD-3 检测到 PD-1 (PD Leader) 超时','warn'),
  ()=>{
    addLog('👑 PD-2 当选新 PD Leader（etcd Raft 选举）','success');
    const r=document.getElementById('role-pd1');if(r){r.textContent='❌ 宕机';r.setAttribute('fill','#ef476f');}
    const r2=document.getElementById('role-pd2');if(r2){r2.textContent='★ PD Leader';r2.setAttribute('fill','#9d4edd');}
  },
  ()=>addLog('🗳️ Region-1 Raft: TiKV-3(DC-2) + TiKV-5(DC-3) = 2 Voter，超过多数派 ✓','info'),
  ()=>{
    addLog('👑 Region-1: TiKV-3(DC-2) 当选新 Leader (2/3 多数派)','success');
    setRegNewLeader('reg-t3-r1','reg-t3-r1-name','reg-t3-r1-role','Region-1');
  },
  ()=>{
    addLog('👑 Region-4: TiKV-5(DC-3) 当选新 Leader (TiKV-3 投票)','success');
    setRegNewLeader('reg-t5-r4','reg-t5-r4-name','reg-t5-r4-role','Region-4');
  },
  ()=>{
    addLog('📡 LB 健康检查失败: DC-1 TiDB Server 全部不可达，摘除 DC-1','warn');
    addLog('📡 负载均衡将 DC-1 的流量自动切换到 DC-2/DC-3 的 TiDB Server','info');
    setLBFlow(2,'boost','50%');
    setLBFlow(3,'boost','50%');
  },
  ()=>addLog('📝 Region-2★(DC-2) Region-3★(DC-3) Region-5★(DC-2) Region-6★(DC-3) 不受影响','info'),
  ()=>{
    addLog('✅ DC-1 整体故障自动恢复! 每个 Region 至少 2/3 副本存活','success');
    setBanner('✅ 跨 DC 自动恢复完成 — 所有 Region Leader 就位',
      'Region-1→TiKV-3(DC-2) | Region-4→TiKV-5(DC-3) | 其余 Region Leader 不变',
      'R1★DC-2 | R2★DC-2 | R3★DC-3 | R4★DC-3 | R5★DC-2 | R6★DC-3 | PD★PD-2',
      '#06d6a0',
      '每个 Region 独立 Raft Group → 故障只影响 Leader 在 DC-1 的 Region → 自动选举 RPO=0',
      'PD 后台补副本: 将丢失的副本调度到 DC-2/DC-3 的存活节点 · 耗时 ~20-30s');
  },
]);}

function simPD(){runSteps([
  ()=>{addLog('⚡ PD-1 (PD Leader) 宕机!','error');setNS('pd1',true);
    setBanner('⚠️ PD Leader 故障',
      'TSO 服务暂停 → 新事务无法获取时间戳 → 已有事务不受影响',
      'PD-1 ❌ | Region 数据层正常 | 但无法开始新事务',
      '#ef476f',
      'PD 不持有 Region 数据, 但提供 TSO 和调度 → 影响新事务和调度');
  },
  ()=>addLog('🔍 PD-2/PD-3 检测到 PD-1 心跳超时 (etcd raft)','warn'),
  ()=>addLog('⚠️ TSO 暂停, 新事务等待中; 各 Region 的 Leader 仍正常工作','warn'),
  ()=>addLog('🗳️ PD-2 发起投票 (term=2), PD-3 确认','info'),
  ()=>{
    addLog('👑 PD-2 当选新 PD Leader!','success');
    const r=document.getElementById('role-pd1');if(r){r.textContent='❌ 宕机';r.setAttribute('fill','#ef476f');}
    const r2=document.getElementById('role-pd2');if(r2){r2.textContent='★ PD Leader';r2.setAttribute('fill','#9d4edd');}
  },
  ()=>addLog('🕐 TSO 恢复, 新时间戳保证单调递增; Region 调度恢复','info'),
  ()=>{addLog('✅ PD 切换完成, 全部 Region Leader 不受影响','success');
    setBanner('✅ PD 恢复完成',
      'PD-2 接管 TSO + 调度 → Region 层完全不受影响',
      'PD★→PD-2 | 所有 Region Leader 位置不变 | TSO 恢复 | 切换 ~5s',
      '#06d6a0',
      'PD 故障不触发 Region Raft 选举, 因为 PD 不参与数据复制');
  },
]);}

function resetFault(){
  if(faultTimer)clearTimeout(faultTimer);logIdx=0;
  resetFaultBtns();
  const lp=document.getElementById('logP');if(lp)lp.innerHTML='<div class="log-entry"><span class="log-time">[00:00.0]</span> <span class="log-success">系统就绪，等待故障模拟...</span></div>';

  // 重置节点状态
  resetLBFlow();
  const fills={tidb:'rgba(67,97,238,.25)',tikv:'rgba(6,214,160,.08)',pd:'rgba(157,78,221,.2)'};
  const strokes={tidb:'#4361ee',tikv:'rgba(6,214,160,.3)',pd:'#9d4edd'};
  ['tidb1','tidb2','tidb3','tidb4','tidb5','tidb6','tikv1','tikv2','tikv3','tikv4','tikv5','tikv6','pd1','pd2','pd3'].forEach(n=>{
    const c=document.getElementById('s-'+n);if(c){c.setAttribute('fill','#06d6a0');c.classList.remove('animate-pulse');}
    const r=document.getElementById('r-'+n);if(r){r.removeAttribute('filter');const tp=n.replace(/[0-9]/g,'');r.setAttribute('fill',fills[tp]||'');r.setAttribute('stroke',strokes[tp]||'');r.removeAttribute('stroke-dasharray');}
  });

  // 重置 DC-1 背景
  const bg=document.getElementById('dc1bg');if(bg){bg.setAttribute('fill','rgba(67,97,238,.08)');bg.setAttribute('stroke','rgba(67,97,238,.3)');}

  // 重置 PD 角色
  const rp1=document.getElementById('role-pd1');if(rp1){rp1.textContent='★ PD Leader';rp1.setAttribute('fill','#9d4edd');}
  const rp2=document.getElementById('role-pd2');if(rp2){rp2.textContent='PD Follower';rp2.setAttribute('fill','#8892b0');}
  const rp3=document.getElementById('role-pd3');if(rp3){rp3.textContent='PD Follower';rp3.setAttribute('fill','#8892b0');}

  // 重置 Region-1 in TiKV-1 (Leader)
  resetReg('reg-t1-r1','url(#fLgR1)','#ffd166','1.2');
  const rn1=document.getElementById('reg-t1-r1-name');if(rn1){rn1.setAttribute('fill','#ffd166');rn1.setAttribute('font-weight','700');}
  const rr1=document.getElementById('reg-t1-r1-role');if(rr1){rr1.textContent='★ Leader';rr1.setAttribute('fill','#ffd166');}

  // 重置 Region-4 in TiKV-1 (Leader)
  resetReg('reg-t1-r4','url(#fLgR1)','#ffd166','1.2');
  const rn4=document.getElementById('reg-t1-r4-name');if(rn4){rn4.setAttribute('fill','#ffd166');rn4.setAttribute('font-weight','700');}
  const rr4=document.getElementById('reg-t1-r4-role');if(rr4){rr4.textContent='★ Leader';rr4.setAttribute('fill','#ffd166');}

  // 重置其他 DC-1 Region Followers
  resetReg('reg-t1-r3','rgba(136,146,176,.1)','#8892b0','1');
  resetReg('reg-t1-r5','rgba(136,146,176,.1)','#8892b0','1');
  resetReg('reg-t2-r2','rgba(136,146,176,.1)','#8892b0','1');
  resetReg('reg-t2-r6','rgba(136,146,176,.1)','#8892b0','1');

  // 重置 DC-2 Regions
  resetReg('reg-t3-r1','rgba(136,146,176,.1)','#8892b0','1');
  const rn3r1=document.getElementById('reg-t3-r1-name');if(rn3r1){rn3r1.setAttribute('fill','#8892b0');rn3r1.setAttribute('font-weight','normal');rn3r1.textContent='Region-1';}
  const rr3r1=document.getElementById('reg-t3-r1-role');if(rr3r1){rr3r1.textContent='Follower';rr3r1.setAttribute('fill','#8892b0');rr3r1.setAttribute('font-weight','normal');}
  resetReg('reg-t3-r5','url(#fLgR1)','#ffd166','1.2');  // R5 Leader
  resetReg('reg-t3-r3','rgba(136,146,176,.1)','#8892b0','1');
  resetReg('reg-t3-r4','rgba(136,146,176,.1)','#8892b0','1');
  resetReg('reg-t4-r2','url(#fLgR1)','#ffd166','1.2');  // R2 Leader
  const rn4r2=document.getElementById('reg-t4-r2-name');if(rn4r2){rn4r2.setAttribute('fill','#ffd166');rn4r2.setAttribute('font-weight','700');rn4r2.textContent='Region-2';}
  const rr4r2=document.getElementById('reg-t4-r2-role');if(rr4r2){rr4r2.textContent='★ Leader';rr4r2.setAttribute('fill','#ffd166');rr4r2.setAttribute('font-weight','600');}
  resetReg('reg-t4-r6','rgba(136,146,176,.1)','#8892b0','1');

  // 重置 DC-3 Regions
  resetReg('reg-t5-r1','rgba(136,146,176,.1)','#8892b0','1');
  resetReg('reg-t5-r3','url(#fLgR1)','#ffd166','1.2');  // R3 Leader
  resetReg('reg-t5-r5','rgba(136,146,176,.1)','#8892b0','1');
  resetReg('reg-t5-r4','rgba(136,146,176,.1)','#8892b0','1');
  const rn5r4=document.getElementById('reg-t5-r4-name');if(rn5r4){rn5r4.setAttribute('fill','#8892b0');rn5r4.setAttribute('font-weight','normal');rn5r4.textContent='Region-4';}
  const rr5r4=document.getElementById('reg-t5-r4-role');if(rr5r4){rr5r4.textContent='Follower';rr5r4.setAttribute('fill','#8892b0');rr5r4.setAttribute('font-weight','normal');}
  resetReg('reg-t6-r2','rgba(136,146,176,.1)','#8892b0','1');
  resetReg('reg-t6-r6','url(#fLgR1)','#ffd166','1.2');  // R6 Leader
  const rn6r6=document.getElementById('reg-t6-r6-name');if(rn6r6){rn6r6.setAttribute('fill','#ffd166');rn6r6.setAttribute('font-weight','700');rn6r6.textContent='Region-6';}
  const rr6r6=document.getElementById('reg-t6-r6-role');if(rr6r6){rr6r6.textContent='★ Leader';rr6r6.setAttribute('fill','#ffd166');rr6r6.setAttribute('font-weight','600');}

  setBanner('✅ 集群正常运行中',
    '所有节点健康 · 3 DC 均可读写 · 6 个 Region 各有 3 副本，Leader 均匀分布在 3 个 DC',
    'Region Leader 分布: DC-1 → R1★ R4★ | DC-2 → R2★ R5★ | DC-3 → R3★ R6★ | PD Leader: PD-1',
    '#06d6a0',
    '多数派 = 2/3 → 任一节点故障后，对应 Region 的 Follower 自动选举为新 Leader');
}

function resetReg(id,fill,stroke,sw){
  const el=document.getElementById(id);
  if(el){el.setAttribute('fill',fill);el.setAttribute('stroke',stroke);el.setAttribute('stroke-width',sw);el.removeAttribute('filter');el.removeAttribute('stroke-dasharray');}
}
