// Tab 3: TSO 与分布式事务
let txnStep=0;const totalSteps=10;

const stepExp=[
  `点击 <b style="color:#6c8cff">"下一步"</b> 观察分布式事务执行全过程。<br>场景：用户A(id=1, balance=1000) 向用户B(id=2, balance=500) 转账100元。<br>两个账户分别在不同的 TiKV Region 中。`,
  `<b style="color:#fff">步骤1: 客户端发起事务</b><br>客户端发送 BEGIN 给 TiDB Server，开始一个新的分布式事务。`,
  `<b style="color:#f72585">步骤2: 获取 start_ts</b><br>TiDB 向 PD 请求全局时间戳。PD 返回 <b>start_ts=100</b>。<br>这个时间戳决定了事务的"快照"——事务只能看到 ts≤100 时已提交的数据。`,
  `<b style="color:#4361ee">步骤3: 快照读取</b><br>TiDB 用 start_ts=100 去 TiKV 读取数据：<br>• Region-A: id=1 的 balance=1000<br>• Region-B: id=2 的 balance=500<br>这是 <b>Snapshot Isolation</b>——即使此刻有其他事务在修改，T1 看到的永远是 ts=100 时刻的快照。`,
  `<b style="color:#ffd166">步骤4: 进入 Prewrite 阶段 (2PC Phase 1)</b><br>TiDB 计算出新值后，开始两阶段提交的第一阶段 Prewrite。<br>选择 id=1 作为 <b>Primary Key</b>（事务的"锚点"）。`,
  `<b style="color:#ffd166">步骤5: Prewrite Primary (id=1)</b><br>向 Region-A 写入：<br>• <code>data@100 = 900</code>（新余额）<br>• <code>lock@100 = 🔒</code>（加写锁）<br>此时数据已写入但<b>对外不可见</b>，因为 write 列还没更新。其他事务看到 lock 会知道有事务正在进行。`,
  `<b style="color:#ffd166">步骤6: Prewrite Secondary (id=2)</b><br>向 Region-B 写入：<br>• <code>data@100 = 600</code>（新余额）<br>• <code>lock@100 = 🔒→A</code>（锁指向 Primary）<br>Secondary 的锁指向 Primary，这样其他事务遇到锁时可以通过 Primary 判断事务状态。`,
  `<b style="color:#06d6a0">步骤7: 进入 Commit 阶段 + 获取 commit_ts</b><br>Prewrite 全部成功后，向 PD 请求 <b>commit_ts=110</b>。<br>commit_ts > start_ts，保证了事务的时间顺序。<br>如果任何 Prewrite 失败，整个事务回滚。`,
  `<b style="color:#06d6a0">步骤8: Commit Primary</b><br>向 Region-A 提交 Primary Key：<br>• 写入 <code>write@110 → data@100</code>（写指针）<br>• 删除 lock<br><b>这是事务的"原子提交点"</b>——Primary 的 write 列写入成功，事务就算提交成功了。`,
  `<b style="color:#06d6a0">步骤9: 异步 Commit Secondary</b><br>Primary 提交成功后，<b>异步</b>提交 Secondary (id=2)。<br>即使此步失败也没关系——其他事务遇到 id=2 的 lock 时，会去查 Primary 的状态，发现已提交，就会帮忙清理锁。`,
  `<b style="color:#06d6a0">步骤10: 事务完成 ✅</b><br>返回客户端成功。<br><br>🔑 <b>关键总结：</b><br>• <b>start_ts</b> 决定读什么 → Snapshot Isolation<br>• <b>commit_ts</b> 决定写入版本 → 全局有序<br>• <b>Primary Key</b> 是原子提交点 → 事务的成败取决于 Primary<br>• <b>TSO 单调递增</b> → 保证所有事务全局有序，不会出现因果倒置`,
];

function initTab3(){
  const el=document.getElementById('tab2');
  el.innerHTML=`
<div class="section-title">TSO 全局时间戳与分布式事务</div>
<div class="section-desc">TiDB 使用 Percolator 事务模型，通过 PD 分配全局唯一递增的 TSO 时间戳，配合两阶段提交实现跨 Region 的 ACID 事务。点击"下一步"逐步观察。</div>
<div class="controls">
  <button class="ctrl-btn" onclick="txnPrev()" id="txnPB" disabled>⬅ 上一步</button>
  <button class="ctrl-btn" onclick="txnNext()" id="txnNB" style="border-color:#4361ee;color:#6c8cff">下一步 ➡</button>
  <button class="ctrl-btn reset-btn" onclick="txnReset()">🔄 重置</button>
  <span class="step-indicator" id="stepInd">步骤 0 / ${totalSteps}</span>
</div>
<div class="diagram-container">
  <svg id="tSvg" width="960" height="720" viewBox="0 0 960 720">
    <defs>
      <marker id="aw" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto"><path d="M0,0 L8,3 L0,6" fill="#fff"/></marker>
      <marker id="ap" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto"><path d="M0,0 L8,3 L0,6" fill="#f72585"/></marker>
      <marker id="ab" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto"><path d="M0,0 L8,3 L0,6" fill="#4361ee"/></marker>
      <marker id="ao" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto"><path d="M0,0 L8,3 L0,6" fill="#ffd166"/></marker>
      <marker id="ac" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto"><path d="M0,0 L8,3 L0,6" fill="#06d6a0"/></marker>
    </defs>
    <!-- Headers -->
    <rect x="55" y="8" width="110" height="36" rx="7" fill="rgba(67,97,238,.3)" stroke="#4361ee"/>
    <text x="110" y="31" text-anchor="middle" fill="#fff" font-size="12" font-weight="600">客户端</text>
    <rect x="245" y="8" width="110" height="36" rx="7" fill="rgba(67,97,238,.3)" stroke="#4361ee"/>
    <text x="300" y="31" text-anchor="middle" fill="#fff" font-size="12" font-weight="600">TiDB Server</text>
    <rect x="435" y="8" width="110" height="36" rx="7" fill="rgba(247,37,133,.3)" stroke="#f72585"/>
    <text x="490" y="31" text-anchor="middle" fill="#fff" font-size="12" font-weight="600">PD (TSO)</text>
    <rect x="625" y="8" width="110" height="36" rx="7" fill="rgba(6,214,160,.3)" stroke="#06d6a0"/>
    <text x="680" y="31" text-anchor="middle" fill="#fff" font-size="12" font-weight="600">TiKV Region-A</text>
    <rect x="805" y="8" width="110" height="36" rx="7" fill="rgba(6,214,160,.3)" stroke="#06d6a0"/>
    <text x="860" y="31" text-anchor="middle" fill="#fff" font-size="12" font-weight="600">TiKV Region-B</text>
    <!-- Timelines -->
    <line x1="110" y1="48" x2="110" y2="710" stroke="rgba(67,97,238,.2)" stroke-width="1.5"/>
    <line x1="300" y1="48" x2="300" y2="710" stroke="rgba(67,97,238,.2)" stroke-width="1.5"/>
    <line x1="490" y1="48" x2="490" y2="710" stroke="rgba(247,37,133,.2)" stroke-width="1.5"/>
    <line x1="680" y1="48" x2="680" y2="710" stroke="rgba(6,214,160,.2)" stroke-width="1.5"/>
    <line x1="860" y1="48" x2="860" y2="710" stroke="rgba(6,214,160,.2)" stroke-width="1.5"/>
    <!-- Scenario -->
    <rect x="15" y="56" width="930" height="28" rx="5" fill="rgba(255,255,255,.03)" stroke="rgba(255,255,255,.08)"/>
    <text x="480" y="75" text-anchor="middle" fill="#fff" font-size="11" font-weight="600">事务: UPDATE accounts SET balance=balance-100 WHERE id=1; UPDATE accounts SET balance=balance+100 WHERE id=2;</text>
    <!-- Step groups -->
    ${genTxnSteps()}
  </svg>
</div>
<div class="diagram-container" id="txnExpBox" style="border-color:#4361ee"><div id="txnExpC" style="font-size:14px;line-height:1.8;color:#8892b0">${stepExp[0]}</div></div>`;
}

function genTxnSteps(){
  const s=[];
  // Step 1: BEGIN
  s.push(`<g id="ts1" opacity="0">
    <line x1="115" y1="105" x2="295" y2="105" stroke="#fff" stroke-width="1.5" marker-end="url(#aw)"/>
    <rect x="150" y="92" width="110" height="18" rx="3" fill="#0f0f1e"/><text x="205" y="105" text-anchor="middle" fill="#fff" font-size="11">BEGIN 转账事务</text>
    <circle cx="110" cy="105" r="4" fill="#4361ee"/>
  </g>`);
  // Step 2: Get start_ts
  s.push(`<g id="ts2" opacity="0">
    <line x1="305" y1="140" x2="485" y2="140" stroke="#f72585" stroke-width="1.5" marker-end="url(#ap)"/>
    <rect x="350" y="127" width="90" height="18" rx="3" fill="#0f0f1e"/><text x="395" y="140" text-anchor="middle" fill="#f72585" font-size="10">请求 start_ts</text>
    <line x1="485" y1="160" x2="305" y2="160" stroke="#f72585" stroke-width="1.5" marker-end="url(#ap)"/>
    <rect x="340" y="147" width="110" height="18" rx="3" fill="#0f0f1e"/><text x="395" y="160" text-anchor="middle" fill="#f72585" font-size="10" font-weight="700">start_ts = 100</text>
    <rect x="460" y="128" width="60" height="38" rx="5" fill="rgba(247,37,133,.15)" stroke="#f72585"/>
    <text x="490" y="144" text-anchor="middle" fill="#f72585" font-size="9" font-weight="700">TSO</text>
    <text x="490" y="160" text-anchor="middle" fill="#fff" font-size="12" font-weight="700">100</text>
  </g>`);
  // Step 3: Snapshot Read
  s.push(`<g id="ts3" opacity="0">
    <line x1="305" y1="195" x2="675" y2="195" stroke="#4361ee" stroke-width="1.5" stroke-dasharray="5,3" marker-end="url(#ab)"/>
    <rect x="420" y="182" width="160" height="18" rx="3" fill="#0f0f1e"/><text x="500" y="195" text-anchor="middle" fill="#4361ee" font-size="10">GET id=1 @ts=100</text>
    <line x1="675" y1="212" x2="305" y2="212" stroke="#4361ee" stroke-width="1.5" stroke-dasharray="5,3" marker-end="url(#ab)"/>
    <rect x="420" y="199" width="160" height="18" rx="3" fill="#0f0f1e"/><text x="500" y="212" text-anchor="middle" fill="#4361ee" font-size="10">balance = 1000</text>
    <line x1="305" y1="232" x2="855" y2="232" stroke="#4361ee" stroke-width="1.5" stroke-dasharray="5,3" marker-end="url(#ab)"/>
    <rect x="510" y="219" width="160" height="18" rx="3" fill="#0f0f1e"/><text x="590" y="232" text-anchor="middle" fill="#4361ee" font-size="10">GET id=2 @ts=100</text>
    <line x1="855" y1="249" x2="305" y2="249" stroke="#4361ee" stroke-width="1.5" stroke-dasharray="5,3" marker-end="url(#ab)"/>
    <rect x="510" y="236" width="160" height="18" rx="3" fill="#0f0f1e"/><text x="590" y="249" text-anchor="middle" fill="#4361ee" font-size="10">balance = 500</text>
  </g>`);
  // Step 4: Prewrite banner
  s.push(`<g id="ts4" opacity="0">
    <rect x="15" y="272" width="930" height="22" rx="4" fill="rgba(255,209,102,.06)"/>
    <text x="480" y="287" text-anchor="middle" fill="#ffd166" font-size="12" font-weight="700">━━━ Phase 1: Prewrite (预写) ━━━</text>
  </g>`);
  // Step 5: Prewrite Primary
  s.push(`<g id="ts5" opacity="0">
    <line x1="305" y1="315" x2="675" y2="315" stroke="#ffd166" stroke-width="2" marker-end="url(#ao)"/>
    <rect x="390" y="302" width="200" height="18" rx="3" fill="#0f0f1e"/><text x="490" y="315" text-anchor="middle" fill="#ffd166" font-size="10" font-weight="600">Prewrite id=1 (Primary Key)</text>
    <rect x="635" y="325" width="90" height="48" rx="5" fill="rgba(255,209,102,.08)" stroke="rgba(255,209,102,.25)"/>
    <text x="680" y="340" text-anchor="middle" fill="#ffd166" font-size="9" font-weight="600">Region-A</text>
    <text x="680" y="355" text-anchor="middle" fill="#8892b0" font-size="9">data@100=900</text>
    <text x="680" y="368" text-anchor="middle" fill="#ef476f" font-size="9">lock@100=🔒</text>
  </g>`);
  // Step 6: Prewrite Secondary
  s.push(`<g id="ts6" opacity="0">
    <line x1="305" y1="395" x2="855" y2="395" stroke="#ffd166" stroke-width="2" marker-end="url(#ao)"/>
    <rect x="470" y="382" width="220" height="18" rx="3" fill="#0f0f1e"/><text x="580" y="395" text-anchor="middle" fill="#ffd166" font-size="10" font-weight="600">Prewrite id=2 (Secondary Key)</text>
    <rect x="815" y="405" width="90" height="48" rx="5" fill="rgba(255,209,102,.08)" stroke="rgba(255,209,102,.25)"/>
    <text x="860" y="420" text-anchor="middle" fill="#ffd166" font-size="9" font-weight="600">Region-B</text>
    <text x="860" y="435" text-anchor="middle" fill="#8892b0" font-size="9">data@100=600</text>
    <text x="860" y="448" text-anchor="middle" fill="#ef476f" font-size="9">lock@100=🔒→A</text>
  </g>`);
  // Step 7: Commit banner + get commit_ts
  s.push(`<g id="ts7" opacity="0">
    <rect x="15" y="470" width="930" height="22" rx="4" fill="rgba(6,214,160,.06)"/>
    <text x="480" y="485" text-anchor="middle" fill="#06d6a0" font-size="12" font-weight="700">━━━ Phase 2: Commit (提交) ━━━</text>
    <line x1="305" y1="510" x2="485" y2="510" stroke="#f72585" stroke-width="1.5" marker-end="url(#ap)"/>
    <rect x="345" y="497" width="100" height="18" rx="3" fill="#0f0f1e"/><text x="395" y="510" text-anchor="middle" fill="#f72585" font-size="10">请求 commit_ts</text>
    <line x1="485" y1="530" x2="305" y2="530" stroke="#f72585" stroke-width="1.5" marker-end="url(#ap)"/>
    <rect x="335" y="517" width="115" height="18" rx="3" fill="#0f0f1e"/><text x="393" y="530" text-anchor="middle" fill="#f72585" font-size="10" font-weight="700">commit_ts = 110</text>
    <rect x="460" y="498" width="60" height="38" rx="5" fill="rgba(247,37,133,.15)" stroke="#f72585"/>
    <text x="490" y="514" text-anchor="middle" fill="#f72585" font-size="9" font-weight="700">TSO</text>
    <text x="490" y="530" text-anchor="middle" fill="#fff" font-size="12" font-weight="700">110</text>
  </g>`);
  // Step 8: Commit Primary
  s.push(`<g id="ts8" opacity="0">
    <line x1="305" y1="562" x2="675" y2="562" stroke="#06d6a0" stroke-width="2" marker-end="url(#ac)"/>
    <rect x="400" y="549" width="180" height="18" rx="3" fill="#0f0f1e"/><text x="490" y="562" text-anchor="middle" fill="#06d6a0" font-size="10" font-weight="600">Commit Primary (id=1)</text>
    <rect x="635" y="572" width="90" height="35" rx="5" fill="rgba(6,214,160,.1)" stroke="rgba(6,214,160,.25)"/>
    <text x="680" y="587" text-anchor="middle" fill="#06d6a0" font-size="9">write@110→@100</text>
    <text x="680" y="601" text-anchor="middle" fill="#06d6a0" font-size="9">🔓 unlock</text>
  </g>`);
  // Step 9: Async Commit Secondary
  s.push(`<g id="ts9" opacity="0">
    <line x1="305" y1="625" x2="855" y2="625" stroke="#06d6a0" stroke-width="1.5" stroke-dasharray="5,3" marker-end="url(#ac)"/>
    <rect x="470" y="612" width="220" height="18" rx="3" fill="#0f0f1e"/><text x="580" y="625" text-anchor="middle" fill="#06d6a0" font-size="10">异步 Commit Secondary (id=2)</text>
    <rect x="815" y="635" width="90" height="35" rx="5" fill="rgba(6,214,160,.1)" stroke="rgba(6,214,160,.25)"/>
    <text x="860" y="650" text-anchor="middle" fill="#06d6a0" font-size="9">write@110→@100</text>
    <text x="860" y="664" text-anchor="middle" fill="#06d6a0" font-size="9">🔓 unlock</text>
  </g>`);
  // Step 10: Success
  s.push(`<g id="ts10" opacity="0">
    <line x1="295" y1="690" x2="115" y2="690" stroke="#06d6a0" stroke-width="2" marker-end="url(#ac)"/>
    <rect x="140" y="677" width="130" height="18" rx="3" fill="#0f0f1e"/><text x="205" y="690" text-anchor="middle" fill="#06d6a0" font-size="11" font-weight="700">✅ 事务提交成功</text>
  </g>`);
  return s.join('');
}

function txnNext(){
  if(txnStep>=totalSteps)return;
  txnStep++;
  const g=document.getElementById('ts'+txnStep);
  if(g){g.style.transition='opacity 0.5s';g.style.opacity='1';}
  document.getElementById('txnExpC').innerHTML=stepExp[txnStep]||'';
  document.getElementById('stepInd').textContent=`步骤 ${txnStep} / ${totalSteps}`;
  document.getElementById('txnPB').disabled=txnStep<=0;
  document.getElementById('txnNB').disabled=txnStep>=totalSteps;
}

function txnPrev(){
  if(txnStep<=0)return;
  const g=document.getElementById('ts'+txnStep);
  if(g){g.style.transition='opacity 0.3s';g.style.opacity='0';}
  txnStep--;
  document.getElementById('txnExpC').innerHTML=stepExp[txnStep]||'';
  document.getElementById('stepInd').textContent=`步骤 ${txnStep} / ${totalSteps}`;
  document.getElementById('txnPB').disabled=txnStep<=0;
  document.getElementById('txnNB').disabled=false;
}

function txnReset(){
  for(let i=1;i<=totalSteps;i++){const g=document.getElementById('ts'+i);if(g){g.style.opacity='0';}}
  txnStep=0;
  document.getElementById('txnExpC').innerHTML=stepExp[0];
  document.getElementById('stepInd').textContent=`步骤 0 / ${totalSteps}`;
  document.getElementById('txnPB').disabled=true;
  document.getElementById('txnNB').disabled=false;
}
