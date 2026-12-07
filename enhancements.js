/* Rotation Break Tracker enhancements v10: individual history and off-crew activation */
(()=>{
  const ATTENDANCE_KEY='rotationAttendanceV1';
  const STATUSES=['Present','Out Today','AWOL','Vacation','Personal','Call-In','FMLA','Training','Early Out','Other'];
  let attendance=JSON.parse(localStorage.getItem(ATTENDANCE_KEY)||'{}');
  const baseSave=save;
  save=function(){baseSave();localStorage.setItem(ATTENDANCE_KEY,JSON.stringify(attendance));};

  const css=`
  .shift-overview{margin-bottom:14px}.overview-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:9px}.overview-item{background:#0f172a;border:1px solid #334155;border-radius:14px;padding:10px}.overview-item b{display:block;font-size:1.25rem}.overview-item span{font-size:.72rem;color:var(--muted)}
  .member.absent{border-color:#7f1d1d;background:#291719}.coverage{background:#0f172a;border:1px solid #334155;border-radius:14px;padding:10px;line-height:1.4}.coverage strong{color:#fcd34d}.coverage-list{display:grid;gap:8px;margin-top:12px}.coverage-card{background:var(--panel2);border:1px solid var(--border);border-radius:14px;padding:11px;display:flex;justify-content:space-between;gap:10px}.coverage-card .arrow{color:#fcd34d;font-weight:900}.order-badge{min-width:34px;height:34px;border-radius:10px;display:inline-grid;place-items:center;background:#0f172a;border:1px solid #334155;font-weight:900;margin-right:8px}.removed{opacity:.6}.attendance-label{font-size:.72rem;color:var(--muted);font-weight:800}.manage-row button:disabled{opacity:.35}.member select{margin-top:0}@media(max-width:650px){.overview-grid{grid-template-columns:1fr 1fr}.coverage-card{flex-direction:column}}
  `;
  const style=document.createElement('style');style.textContent=css;document.head.appendChild(style);

  const teamSection=$('#team');
  if(teamSection && !$('#shiftOverview')){
    const wrap=document.createElement('div');wrap.id='shiftOverview';wrap.className='panel shift-overview';
    wrap.innerHTML=`<div class="panel-title"><div><h2>Shift Overview</h2><div class="muted small" id="attendanceDateLabel"></div></div></div><div class="overview-grid"><div class="overview-item"><span>Active Today</span><b id="presentCount">0</b></div><div class="overview-item"><span>Out Today</span><b id="absentCount">0</b></div><div class="overview-item"><span>Jobs Covered</span><b id="coveredCount">0</b></div><div class="overview-item"><span>Need Coverage</span><b id="uncoveredCount">0</b></div></div><div id="coverageList" class="coverage-list"></div>`;
    teamSection.prepend(wrap);
  }

  const outPanel=document.createElement('div');outPanel.className='panel';outPanel.id='outTodayPanel';outPanel.innerHTML='<div class="panel-title"><h2>Out Today</h2></div><div class="muted small">Saved on your roster. Automatically available again next workday.</div><div id="outTodayList" class="coverage-list"></div>';teamSection.appendChild(outPanel);
  const managePanel=$('#manage .panel');
  if(managePanel){
    const h2=managePanel.querySelector('h2');
    if(h2 && !managePanel.querySelector('.roster-note')){
      const note=document.createElement('div');note.className='muted small roster-note';note.textContent='Roster order controls automatic coverage order.';h2.insertAdjacentElement('afterend',note);
    }
  }

  function isOffCrew(m){return m.crew==='B'||m.crew==='C';}
  function onRoster(m,date=localDateKey()){return m.active!==false&&(!isOffCrew(m)||m.offCrewDate===date||!!activeBreaks[m.id]);}
  function activeTeam(){return team.filter(m=>onRoster(m));}
  window.bringUpOffCrew=function(id){const m=getMember(id);if(!m||!isOffCrew(m)||m.active===false)return;m.offCrewDate=localDateKey();window.setAttendance(id,'Present');};
  window.sendBackOffCrew=function(id){const m=getMember(id);if(!m||!isOffCrew(m))return;if(activeBreaks[id])return alert('Record the break return before sending this worker back.');delete m.offCrewDate;save();render();};
  const baseSaveCrew=saveMemberCrew;
  saveMemberCrew=function(id){const m=getMember(id),crew=$('#editMemberCrew').value;if(!m||!['','B','C'].includes(crew))return;if(activeBreaks[id]&&m.crew!==crew)return alert('Record the break return before changing crew.');if(m.crew!==crew)delete m.offCrewDate;baseSaveCrew(id);};
  function getAttendance(id,date=localDateKey()){return attendance[date]?.[id]||'Present';}
  function isAvailable(id,date=localDateKey()){const m=getMember(id);return !!m&&onRoster(m,date)&&(!!activeBreaks[id]||getAttendance(id,date)==='Present');}
  function nextAvailableOperator(id){const roster=activeTeam(),start=roster.findIndex(m=>m.id===id);if(start<0||roster.length<2)return null;for(let n=1;n<roster.length;n++){const c=roster[(start+n)%roster.length];if(isAvailable(c.id))return c;}return null;}
  window.setAttendance=function(id,status){if(!STATUSES.includes(status))status='Present';if(status!=='Present'&&activeBreaks[id]){alert('Record this worker’s break return before marking them Out Today.');render();return;}const date=localDateKey();attendance[date]=attendance[date]||{};attendance[date][id]=status;save();render();};
  function attendanceSelect(m){const current=getAttendance(m.id);return `<div><div class="attendance-label">TODAY'S ATTENDANCE</div><select onchange="setAttendance('${m.id}',this.value)">${STATUSES.map(s=>`<option ${s===current?'selected':''}>${s}</option>`).join('')}</select></div>`;}

  const originalStartBreak=startBreak;
  startBreak=function(id){const m=getMember(id);if(!isAvailable(id))return alert(`${m?.name||'This team member'} is marked ${getAttendance(id)} and cannot be started on break.`);originalStartBreak(id);};

  window.moveMember=function(id,dir){const idx=team.findIndex(m=>m.id===id);if(idx<0)return;let target=idx+dir;while(target>=0&&target<team.length&&!onRoster(team[target]))target+=dir;if(target<0||target>=team.length)return;[team[idx],team[target]]=[team[target],team[idx]];save();render();};
  window.removeMember=function(id){const m=getMember(id);if(!m)return;if(activeBreaks[id])return alert('Record the break return before removing this worker.');if(confirm(`Remove ${m.name} from the active roster? Their old history will be kept.`)){m.active=false;delete m.offCrewDate;save();render();}};
  window.restoreMember=function(id){const m=getMember(id);if(!m)return;m.active=true;delete m.offCrewDate;save();render();};

  renderTeam=function(){
    $('#teamGrid').innerHTML=activeTeam().filter(m=>isAvailable(m.id)).map(m=>{const a=activeBreaks[m.id],att=getAttendance(m.id),present=att==='Present',next=present?null:nextAvailableOperator(m.id);return `<div class="member ${present?'':'absent'}"><div class="member-top"><div class="name">${escapeHtml(m.name)}</div><span class="status">${a?'OUT':present?'AVAILABLE':escapeHtml(att).toUpperCase()}</span></div>${m.crew?crewBadge(m.crew):''}<div class="job-badge">Job: ${escapeHtml(m.job||'Not assigned')}</div>${attendanceSelect(m)}<button class="secondary" onclick="setAttendance('${m.id}','Out Today')">Out Today</button><button class="secondary" onclick="viewMemberHistory('${m.id}')">View History</button>${present?(a?`<div class="rot">Left rotation: <b>${a.startRotation}</b></div>`:'<div class="muted">Ready</div>'):`<div class="coverage"><div>${escapeHtml(att)}</div><strong>${next?'Next operator: '+escapeHtml(next.name):'No available operator'}</strong></div>`}${present?`<button class="primary" onclick="${a?`endBreak('${m.id}')`:`startBreak('${m.id}')`}">${a?'RETURN':'START BREAK'}</button>`:''}</div>`;}).join('')||'<div class="empty">'+(activeTeam().length?'Everyone is Out Today. Restore a worker below.':'Add team members under Manage.')+'</div>';
    const absent=activeTeam().filter(m=>!isAvailable(m.id));
    $('#outTodayPanel').hidden=!absent.length;
    $('#outTodayList').innerHTML=absent.map(m=>`<div class="manage-row"><b>${escapeHtml(m.name)}</b>${m.crew?crewBadge(m.crew):''}<div class="muted small">Job: ${escapeHtml(m.job||'Not assigned')}</div>${attendanceSelect(m)}<div class="toolbar" style="margin-top:8px"><button class="primary" onclick="setAttendance('${m.id}','Present')">Return to Team</button><button class="secondary" onclick="viewMemberHistory('${m.id}')">View History</button></div></div>`).join('');
  };

  function renderOverview(){const roster=activeTeam(),present=roster.filter(m=>isAvailable(m.id)),absent=roster.filter(m=>!isAvailable(m.id)),coverage=absent.map(m=>({m,next:nextAvailableOperator(m.id)}));$('#presentCount').textContent=present.length;$('#absentCount').textContent=absent.length;$('#coveredCount').textContent=coverage.filter(x=>x.next).length;$('#uncoveredCount').textContent=coverage.filter(x=>!x.next).length;$('#attendanceDateLabel').textContent='Attendance · '+new Date().toLocaleDateString(undefined,{weekday:'long',month:'short',day:'numeric'});$('#coverageList').innerHTML=coverage.length?coverage.map(({m,next})=>`<div class="coverage-card"><div><b>${escapeHtml(m.job||'Unassigned job')}</b><div class="muted small">${escapeHtml(m.name)} · ${escapeHtml(getAttendance(m.id))}</div></div><div class="arrow">${next?`Next: ${escapeHtml(next.name)} ➜`:'NO AVAILABLE OPERATOR'}</div></div>`).join(''):'<div class="muted small">Full crew available. No coverage changes needed.</div>';}

  renderManage=function(){const roster=activeTeam(),parked=team.filter(m=>m.active!==false&&isOffCrew(m)&&!onRoster(m)),removed=team.filter(m=>m.active===false);$('#memberList').innerHTML=roster.map((m,i)=>`<div class="manage-row"><div><span class="order-badge">${i+1}</span><b>${escapeHtml(m.name)}</b>${m.crew?crewBadge(m.crew):''}</div><div class="muted small" style="margin-top:5px">Job: ${escapeHtml(m.job||'Not assigned')} · Today: ${escapeHtml(getAttendance(m.id))}</div><div class="toolbar" style="margin-top:8px"><button class="secondary" onclick="moveMember('${m.id}',-1)" ${i===0?'disabled':''}>↑ Up</button><button class="secondary" onclick="moveMember('${m.id}',1)" ${i===roster.length-1?'disabled':''}>↓ Down</button><button class="secondary" onclick="changeCrew('${m.id}')">Change Crew</button><button class="secondary" onclick="changeJob('${m.id}')">Change Job</button><button class="secondary" onclick="setAttendance('${m.id}','${isAvailable(m.id)?'Out Today':'Present'}')">${isAvailable(m.id)?'Out Today':'Return to Team'}</button><button class="secondary" onclick="viewMemberHistory('${m.id}')">View History</button>${isOffCrew(m)?`<button class="secondary" onclick="sendBackOffCrew('${m.id}')">Send Back to Off Crew</button>`:''}<button class="danger" onclick="removeMember('${m.id}')">Delete</button></div></div>`).join('')+(parked.length?`<div class="muted small" style="margin:14px 0 4px">OFF CREW · AVAILABLE TO BRING UP</div><div class="muted small">Saved here until needed. Bring up for today only.</div>${parked.map(m=>`<div class="manage-row"><b>${escapeHtml(m.name)}</b>${crewBadge(m.crew)}<div class="muted small">Job: ${escapeHtml(m.job||'Not assigned')}</div><div class="toolbar" style="margin-top:8px"><button class="primary" onclick="bringUpOffCrew('${m.id}')">Bring Up Today</button><button class="secondary" onclick="viewMemberHistory('${m.id}')">View History</button><button class="secondary" onclick="changeCrew('${m.id}')">Change Crew</button><button class="secondary" onclick="changeJob('${m.id}')">Change Job</button><button class="danger" onclick="removeMember('${m.id}')">Delete</button></div></div>`).join('')}`:'')+(removed.length?`<div class="muted small" style="margin:14px 0 4px">REMOVED TEAM MEMBERS</div>${removed.map(m=>`<div class="manage-row removed"><b>${escapeHtml(m.name)}</b>${m.crew?crewBadge(m.crew):''}<div class="muted small">History retained</div><div class="toolbar" style="margin-top:8px"><button class="secondary" onclick="restoreMember('${m.id}')">Restore</button><button class="secondary" onclick="viewMemberHistory('${m.id}')">View History</button></div></div>`).join('')}`:'');};

  window.exportAttendanceCSV=function(){const rows=[['Date','Team Member','Job','Attendance']];Object.keys(attendance).sort().forEach(date=>team.forEach(m=>rows.push([date,m.name,m.job,attendance[date]?.[m.id]||'Present'])));downloadBlob(makeCSV(rows),'rotation-attendance-history.csv','text/csv');};
  exportBackup=function(){downloadBlob(JSON.stringify({version:10,team,breaks,activeBreaks,repairs,attendance},null,2),'rotation-break-backup.json','application/json');};

  const toolbar=$('#manage .panel:last-child .toolbar');
  if(toolbar&&!$('#attendanceExportBtn')){const b=document.createElement('button');b.id='attendanceExportBtn';b.className='secondary';b.textContent='Export Attendance CSV';b.onclick=exportAttendanceCSV;toolbar.insertBefore(b,toolbar.children[1]||null);}

  // History filters use member IDs, including parked and removed workers.
  const filters=document.createElement('div');filters.className='filters';
  filters.innerHTML='<div><label for="historyMember">Team member</label><select id="historyMember"></select></div><div><label for="historyDate">Date (optional)</label><input type="date" id="historyDate"></div><div><button type="button" class="secondary" id="clearHistoryFilters">Clear Filters</button></div><div id="historySummary" class="muted small" aria-live="polite"></div>';
  $('#historyList').before(filters);
  const historyMember=$('#historyMember'),historyDate=$('#historyDate');
  function refreshHistoryOptions(){
    const selected=historyMember.value,people=new Map();
    team.forEach(m=>people.set(String(m.id),m.name+(isOffCrew(m)?' · '+m.crew+' Crew':'')+(m.active===false?' · Removed':'')));
    breaks.forEach(r=>{if(r.memberId!=null&&!people.has(String(r.memberId)))people.set(String(r.memberId),'Unknown worker · '+String(r.memberId).slice(0,8));});
    historyMember.replaceChildren(new Option('All team members',''));
    [...people].sort((a,b)=>a[1].localeCompare(b[1])).forEach(([id,name])=>historyMember.add(new Option(name,id)));
    historyMember.value=people.has(selected)?selected:'';
  }
  renderHistory=function(){refreshHistoryOptions();const member=historyMember.value,date=historyDate.value,records=breaks.filter(r=>(!member||String(r.memberId)===member)&&(!date||r.date===date));$('#historySummary').textContent=records.length+' completed break'+(records.length===1?'':'s')+' · '+(typeof totalDurationLabel==='function'?totalDurationLabel(records):'Time not available')+' total break time';$('#historyList').innerHTML=records.map(r=>`<div class="repair-card"><div class="member-top"><div>${r.date} · <b>${escapeHtml(getMember(r.memberId)?.name||'Unknown')}</b></div><span class="job-badge">Job: ${escapeHtml(r.job||'Not assigned')}</span></div>${breakRotationDetails(r)}${r.edited?'<div class="edited" style="margin-top:6px">EDITED</div>':''}${r.notes?`<div class="muted small" style="margin-top:6px">${escapeHtml(r.notes)}</div>`:''}<div class="toolbar" style="margin-top:12px"><button class="secondary" onclick="editBreak('${r.id}')">Edit</button><button class="danger" onclick="deleteBreak('${r.id}')">Delete</button></div></div>`).join('')||'<div class="empty">No matching break records.</div>'};
  historyMember.onchange=historyDate.onchange=()=>renderHistory();
  $('#clearHistoryFilters').onclick=()=>{historyMember.value='';historyDate.value='';renderHistory();};
  window.viewMemberHistory=function(id){refreshHistoryOptions();historyMember.value=String(id);historyDate.value='';const tab=$('nav button[data-tab="history"]');if(tab)tab.click();renderHistory();};
  const baseRender=render;
  render=function(){baseRender();renderOverview();};
  let displayedDate=localDateKey();
  function refreshDay(){const date=localDateKey();if(date!==displayedDate){displayedDate=date;render();}}
  setInterval(refreshDay,1000);document.addEventListener('visibilitychange',refreshDay);window.addEventListener('focus',refreshDay);
  render();
})();
