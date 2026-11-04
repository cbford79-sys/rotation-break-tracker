/* Rotation Break Tracker - Versatility and cross-training v1 */
(function(){
  'use strict';
  const KEY='rotationVersatilityV1';
  const ATTENDANCE_KEY='rotationAttendanceV1';
  const today=()=>localDateKey();
  let data;
  try { data=JSON.parse(localStorage.getItem(KEY)||'null')||{}; } catch(e){data={};}
  if(!Array.isArray(data.jobs))data.jobs=[];
  if(!data.skills||typeof data.skills!=='object'||Array.isArray(data.skills))data.skills={};
  if(!data.coverage||typeof data.coverage!=='object'||Array.isArray(data.coverage))data.coverage={};
  if(!Array.isArray(data.ignoredJobs))data.ignoredJobs=[];
  function persist(){localStorage.setItem(KEY,JSON.stringify(data));}
  function cleanName(x){return String(x||'').trim().replace(/\s+/g,' ');}
  function same(a,b){return cleanName(a).toLowerCase()===cleanName(b).toLowerCase();}
  function safe(x){return escapeHtml(x);}
  function roster(){return team.filter(m=>m.active!==false && m.crew!=='B' && m.crew!=='C');}
  function statusOf(id){let a={};try{a=JSON.parse(localStorage.getItem(ATTENDANCE_KEY)||'{}')||{};}catch(e){}return a[today()]?.[id]||'Present';}
  function available(m){return m.active!==false&&statusOf(m.id)==='Present'&&!activeBreaks[m.id];}
  function assignedJob(m){return data.jobs.find(j=>same(j.name,m.job));}
  function skill(m,j){return data.skills[m.id]?.[j.id]||'';}
  function importTeamJobs(){
    let changed=false;
    roster().forEach(m=>{
      const name=cleanName(m.job);
      if(name&&!data.jobs.some(j=>same(j.name,name))&&!data.ignoredJobs.some(j=>same(j,name))){
        data.jobs.push({id:crypto.randomUUID(),name});changed=true;
      }
    });
    if(changed)persist();
  }
  importTeamJobs();

  const style=document.createElement('style');
  style.textContent='nav{grid-template-columns:repeat(6,minmax(0,1fr))}#versatility .vers-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px}#versatility .vers-card{background:var(--panel2);border:1px solid var(--border);border-radius:14px;padding:13px}#versatility .vers-card h3{margin:0 0 8px;font-size:1rem}#versatility .vers-tags{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}#versatility .vers-tag{border-radius:999px;padding:5px 9px;font-size:.75rem;font-weight:800;background:#243049;color:#dbeafe}#versatility .vers-tag.ready{background:#14532d;color:#bbf7d0}#versatility .vers-tag.learning{background:#78350f;color:#fde68a}#versatility .vers-tag.target{background:#312e81;color:#c7d2fe}#versatility .vers-tools{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}#versatility .vers-tools input{flex:1;min-width:170px}#versatility .vers-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:9px;margin:12px 0}#versatility .vers-stat{background:#0f172a;border:1px solid #334155;border-radius:12px;padding:11px}#versatility .vers-stat b{font-size:1.4rem;display:block}#versatility .vers-stat span{font-size:.76rem;color:var(--muted)}#versatility .vers-coverage{display:grid;gap:9px}#versatility .vers-alert{color:#fcd34d;font-size:.85rem}#versatility .vers-confirm{color:#86efac;font-weight:800}#versatility .vers-row{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}#versatility .vers-select{margin-top:8px}#versatility .vers-muted{font-size:.83rem;color:var(--muted)}#versatility .vers-risk{color:#fcd34d;font-weight:800;font-size:.82rem}#versatility .vers-edit-grid{display:grid;gap:9px}#versatility .vers-edit-row{display:grid;grid-template-columns:minmax(100px,1fr) minmax(145px,1fr);align-items:center;gap:10px}#versatility button{cursor:pointer}#versatility .vers-job-row{display:inline-flex;align-items:center;gap:5px;background:#1e293b;border-radius:12px;padding:5px;margin:3px}#versatility .vers-job-row button{padding:4px 8px;border-radius:8px}@media(max-width:650px){nav{grid-template-columns:repeat(3,minmax(0,1fr))}nav button{font-size:.73rem}#versatility .vers-stats{grid-template-columns:repeat(3,minmax(0,1fr))}#versatility .vers-edit-row{grid-template-columns:1fr}}';
  document.head.appendChild(style);

  const nav=$('nav');
  const btn=document.createElement('button');
  btn.textContent='Versatility';
  btn.dataset.tab='versatility';
  const manageTab=nav.querySelector('[data-tab="manage"]');
  nav.insertBefore(btn,manageTab);
  const sec=document.createElement('section');
  sec.id='versatility';sec.className='section';
  sec.innerHTML='<div class="panel"><div class="panel-title"><div><h2>Job Versatility</h2><div class="muted small">Track qualifications by worker. Assignments alone do not prove qualification.</div></div></div><div id="versStats" class="vers-stats"></div><div class="vers-tools"><input id="versNewJob" placeholder="Add job / station name" aria-label="New job or station"><button class="primary" onclick="addVersJob()">+ Add Job</button></div><div id="versJobCatalog"></div><h3>Team Skills</h3><div id="versMembers" class="vers-grid"></div></div><div class="panel"><div class="panel-title"><div><h2>Coverage Today</h2><div class="muted small">Based on today\'s absences, qualifications and active breaks</div></div></div><div id="versCoverage" class="vers-coverage"></div><p class="vers-muted">Coverage plans are for today only. If a replacement has another assignment, confirm who will cover that station too.</p></div><div class="panel"><div class="panel-title"><div><h2>Cross-Training Planner</h2><div class="muted small">Look for jobs with only one or no qualified backup</div></div><button class="secondary" onclick="exportVersatilityCSV()">Export CSV</button></div><div id="versTraining" class="vers-grid"></div></div>';
  const manageSection=$('#manage');
  manageSection.parentNode.insertBefore(sec,manageSection);
  btn.onclick=function(){
    $$('nav button').forEach(x=>x.classList.remove('active'));
    btn.classList.add('active');
    $$('.section').forEach(x=>x.classList.remove('active'));
    sec.classList.add('active');
    renderVersatility();
  };
  function renderCatalog(){
    $('#versJobCatalog').innerHTML=data.jobs.length?data.jobs.map(j=>'<span class="vers-job-row"><span>'+safe(j.name)+'</span><button class="danger" aria-label="Remove '+safe(j.name)+'" onclick="removeVersJob(\''+j.id+'\')">×</button></span>').join(''):'<p class="vers-muted">Add a job above or enter a worker\'s station under Manage.</p>';
  }
  function renderMembers(){
    $('#versMembers').innerHTML=roster().map(m=>{
      const good=data.jobs.filter(j=>skill(m,j)==='qualified');
      const learning=data.jobs.filter(j=>skill(m,j)==='training');
      const target=data.jobs.filter(j=>skill(m,j)==='target');
      const tags=good.map(j=>'<span class="vers-tag ready">'+safe(j.name)+'</span>').concat(learning.map(j=>'<span class="vers-tag learning">Training: '+safe(j.name)+'</span>'),target.map(j=>'<span class="vers-tag target">Goal: '+safe(j.name)+'</span>')).join('');
      return '<div class="vers-card"><div class="vers-row"><h3>'+safe(m.name)+'</h3><span class="vers-muted">'+safe(crewLabel(m.crew))+'</span></div><div class="vers-muted">Currently assigned: '+safe(m.job||'Not assigned')+'</div><div class="vers-tags">'+(tags||'<span class="vers-muted">No qualifications recorded yet</span>')+'</div><button class="secondary" onclick="editVersSkills(\''+m.id+'\')">Edit Skills</button></div>';
    }).join('')||'<div class="empty">Add workers under Manage to begin tracking versatility.</div>';
  }
  function todaysAbsences(){return roster().filter(m=>statusOf(m.id)!=='Present');}
  function plan(){return data.coverage[today()]||{};}
  function choices(job,m,coverage){
    const used=new Set(Object.entries(coverage).filter(([absentId,workerId])=>absentId!==m.id&&todaysAbsences().some(x=>x.id===absentId)).map(([,workerId])=>workerId));
    return roster().filter(x=>x.id!==m.id&&available(x)&&!used.has(x.id)&&skill(x,job)==='qualified').sort((a,b)=>{
      const cost=x=>same(x.job,job.name)?0:!cleanName(x.job)?1:2;
      return cost(a)-cost(b)||a.name.localeCompare(b.name);
    });
  }
  function renderCoverage(){
    const absent=todaysAbsences(),coverage=plan();
    if(!absent.length){$('#versCoverage').innerHTML='<div class="vers-confirm">All active roster members are marked present. No absence coverage needed.</div>';return;}
    $('#versCoverage').innerHTML=absent.map(m=>{
      const job=assignedJob(m);
      if(!job)return '<div class="vers-card"><b>'+safe(m.name)+'</b> · '+safe(statusOf(m.id))+'<div class="vers-alert">No matching catalog job for '+safe(m.job||'this worker')+'. Add the station above to plan coverage.</div></div>';
      const candidates=choices(job,m,coverage),selected=coverage[m.id]||'',selectedMember=candidates.find(x=>x.id===selected);
      const opts='<option value="">Choose qualified coverage...</option>'+candidates.map(x=>'<option value="'+x.id+'" '+(selected===x.id?'selected':'')+'>'+safe(x.name)+' · '+safe(x.job||'Unassigned')+'</option>').join('');
      const current=selectedMember?'<div class="vers-confirm">Covered by '+safe(selectedMember.name)+'</div>'+(!same(selectedMember.job,job.name)&&selectedMember.job?'<div class="vers-alert">Reassigned from '+safe(selectedMember.job)+'. Check that station too.</div>':''):selected?'<div class="vers-alert">Previous cover is no longer available or qualified. Choose another.</div>':'';
      return '<div class="vers-card"><div class="vers-row"><h3>'+safe(job.name)+'</h3><span class="vers-tag">'+safe(statusOf(m.id))+'</span></div><div class="vers-muted">Absent: '+safe(m.name)+'</div>'+current+'<select class="vers-select" aria-label="Coverage for '+safe(m.name)+'" onchange="assignVersCover(\''+m.id+'\',this.value)">'+opts+'</select>'+(candidates.length?'':'<div class="vers-alert">No available qualified worker. Review skills and attendance.</div>')+'</div>';
    }).join('');
  }
  function renderTraining(){
    const jobs=data.jobs.map(j=>{
      const qualified=roster().filter(m=>skill(m,j)==='qualified');
      const training=roster().filter(m=>skill(m,j)==='training');
      const target=roster().filter(m=>skill(m,j)==='target');
      return {j,qualified,training,target};
    }).sort((a,b)=>a.qualified.length-b.qualified.length||a.j.name.localeCompare(b.j.name));
    $('#versTraining').innerHTML=jobs.map(x=>{
      const risk=x.qualified.length===0?'No qualifications recorded':x.qualified.length===1?'Only one qualified worker recorded':'';
      const names=arr=>arr.length?arr.map(m=>safe(m.name)).join(', '):'None';
      return '<div class="vers-card"><h3>'+safe(x.j.name)+'</h3>'+(risk?'<div class="vers-risk">'+risk+'</div>':'')+'<div class="vers-muted">Qualified ('+x.qualified.length+'): '+names(x.qualified)+'</div><div class="vers-muted">In training ('+x.training.length+'): '+names(x.training)+'</div><div class="vers-muted">Training targets ('+x.target.length+'): '+names(x.target)+'</div></div>';
    }).join('')||'<div class="empty">Add jobs to see your training gaps.</div>';
  }

  function syncShiftOverview(){
    const countCovered=$('#coveredCount'),countUncovered=$('#uncoveredCount'),list=$('#coverageList');
    if(!countCovered||!countUncovered||!list)return;
    const missing=todaysAbsences(),coverage=plan();
    const outcomes=missing.map(m=>{
      const job=assignedJob(m);
      const replacement=job?choices(job,m,coverage).find(x=>x.id===coverage[m.id]):null;
      const options=job?choices(job,m,coverage):[];
      return {m,job,replacement,options};
    });
    countCovered.textContent=outcomes.filter(x=>x.replacement).length;
    countUncovered.textContent=outcomes.filter(x=>!x.replacement).length;
    list.innerHTML=outcomes.length?outcomes.map(({m,job,replacement,options})=>
      '<div class="coverage-card"><div><b>'+safe(job?.name||m.job||'Unassigned job')+'</b><div class="muted small">'+safe(m.name)+' · '+safe(statusOf(m.id))+'</div></div><div class="'+(replacement?'vers-confirm':'vers-alert')+'">'+
      (replacement?'Qualified coverage: '+safe(replacement.name):options.length?options.length+' qualified option(s) · not assigned':'No qualified coverage available')+
      '</div></div>'
    ).join(''):'<div class="muted small">Full crew present. No coverage changes needed.</div>';
    const note=$('#shiftOverview .panel-title .muted.small');
    if(note)note.textContent='Skills-based coverage · '+new Date().toLocaleDateString(undefined,{weekday:'long',month:'short',day:'numeric'});
  }
  function renderVersatility(){
    importTeamJobs();
    const qualifiedWorkers=roster().filter(m=>data.jobs.some(j=>skill(m,j)==='qualified')).length;
    const atRisk=data.jobs.filter(j=>roster().filter(m=>skill(m,j)==='qualified').length<2).length;
    $('#versStats').innerHTML='<div class="vers-stat"><b>'+data.jobs.length+'</b><span>Jobs tracked</span></div><div class="vers-stat"><b>'+qualifiedWorkers+'</b><span>Workers with skills</span></div><div class="vers-stat"><b>'+atRisk+'</b><span>Jobs needing backup</span></div>';
    renderCatalog();renderMembers();renderCoverage();renderTraining();syncShiftOverview();
  }
  window.addVersJob=function(){
    const el=$('#versNewJob'),name=cleanName(el.value);
    if(!name)return alert('Enter a job or station.');
    if(data.jobs.some(j=>same(j.name,name)))return alert('This job is already on the list.');
    data.ignoredJobs=data.ignoredJobs.filter(x=>!same(x,name));
    data.jobs.push({id:crypto.randomUUID(),name});
    el.value='';persist();renderVersatility();
  };
  window.removeVersJob=function(id){
    const j=data.jobs.find(x=>x.id===id);if(!j)return;
    if(!confirm('Remove "'+j.name+'" from versatility? All recorded skills for this job will be removed. Break and team records are unchanged.'))return;
    data.jobs=data.jobs.filter(x=>x.id!==id);
    data.ignoredJobs.push(j.name);
    Object.values(data.skills).forEach(skills=>delete skills[id]);
    persist();renderVersatility();
  };
  window.editVersSkills=function(id){
    const m=getMember(id);if(!m)return;
    if(!data.jobs.length)return alert('Add at least one job first.');
    const html='<p class="vers-muted">Mark Qualified only after confirming the worker can perform the job independently. Training and Target do not qualify for coverage.</p><div class="vers-edit-grid">'+data.jobs.map(j=>'<div class="vers-edit-row"><label for="versSkill_'+j.id+'">'+safe(j.name)+'</label><select id="versSkill_'+j.id+'" data-vers-job="'+j.id+'"><option value="" '+(!skill(m,j)?'selected':'')+'>Not recorded</option><option value="target" '+(skill(m,j)==='target'?'selected':'')+'>Training goal</option><option value="training" '+(skill(m,j)==='training'?'selected':'')+'>In training</option><option value="qualified" '+(skill(m,j)==='qualified'?'selected':'')+'>Qualified</option></select></div>').join('')+'</div><div class="actions"><button class="secondary" onclick="closeModal()">Cancel</button><button class="primary" onclick="saveVersSkills(\''+id+'\')">Save Skills</button></div>';
    openModal('Versatility · '+m.name,html);
  };
  window.saveVersSkills=function(id){
    const m=getMember(id);if(!m)return;
    const result={};
    $$('#modalContent [data-vers-job]').forEach(sel=>{if(['qualified','training','target'].includes(sel.value))result[sel.dataset.versJob]=sel.value;});
    data.skills[id]=result;persist();closeModal();renderVersatility();
  };
  window.assignVersCover=function(absentId,coverId){
    const absent=getMember(absentId),job=absent&&assignedJob(absent);
    if(!absent||!job)return;
    const coverage=plan();
    if(coverId&&!choices(job,absent,coverage).some(m=>m.id===coverId)){alert('That worker is not currently available and qualified.');renderVersatility();return;}
    const worker=getMember(coverId);
    if(worker&&worker.job&&!same(worker.job,job.name)){
      if(!confirm(worker.name+' is currently assigned to '+worker.job+'. Confirm coverage for '+job.name+' and review their original station?')){renderVersatility();return;}
    }
    data.coverage[today()]=data.coverage[today()]||{};
    if(coverId)data.coverage[today()][absentId]=coverId;
    else delete data.coverage[today()][absentId];
    persist();renderVersatility();
  };
  window.exportVersatilityCSV=function(){
    const rows=[['Team Member','Crew','Current Station','Job','Qualification']];
    roster().forEach(m=>data.jobs.forEach(j=>{
      const s=skill(m,j);
      rows.push([m.name,crewLabel(m.crew),m.job||'',j.name,s==='qualified'?'Qualified':s==='training'?'In training':s==='target'?'Training goal':'Not recorded']);
    }));
    downloadBlob(makeCSV(rows),'rotation-versatility-matrix.csv','text/csv');
  };
  const priorBackup=exportBackup;
  exportBackup=function(){
    const attendance=JSON.parse(localStorage.getItem(ATTENDANCE_KEY)||'{}');
    downloadBlob(JSON.stringify({version:10,team,breaks,activeBreaks,repairs,attendance,versatility:data},null,2),'rotation-break-backup.json','application/json');
  };
  const previousRender=render;
  render=function(){previousRender();renderVersatility();};
  $('#versNewJob').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();addVersJob();}});
  function installStrengthRatingV2(){
  // Preserve previous assessments without falsely labeling a training goal as an ability.
  let migrated=false;
  Object.values(data.skills).forEach(skills=>{
    if(!skills||typeof skills!=='object')return;
    Object.keys(skills).forEach(id=>{
      const old=skills[id],next=old==='qualified'?4:old==='training'?2:old;
      if(next!==old){skills[id]=next;migrated=true;}
    });
  });
  if(migrated)persist();
  skill=function(m,j){return data.skills[m.id]?.[j.id]??'';};
  function strength(m,j){
    const n=Number(skill(m,j));
    return Number.isInteger(n)&&n>=1&&n<=5?n:0;
  }
  function label(n){
    return {1:'Beginner',2:'Learning',3:'Developing',4:'Proficient',5:'Very proficient'}[n]||'Not rated';
  }
  function canCover(m,j){return strength(m,j)>=4;}
  function ratingOptions(value){
    const current=String(value??'');
    return [['','Not rated'],['target','Training goal (not rated)'],['1','1 - Beginner'],['2','2 - Learning'],['3','3 - Developing'],['4','4 - Proficient'],['5','5 - Very proficient']]
      .map(([value,text])=>'<option value="'+value+'" '+(current===value?'selected':'')+'>'+text+'</option>').join('');
  }
  style.textContent+='#versatility .vers-job-matrix{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px;margin-bottom:14px}#versatility .vers-strength-row{display:flex;align-items:center;justify-content:space-between;gap:8px;border-top:1px solid var(--border);padding:9px 0}#versatility .vers-strength{font-size:.76rem;white-space:nowrap;font-weight:900;border-radius:999px;padding:6px 9px;background:#334155;color:#e2e8f0}#versatility .vers-strength.s4,#versatility .vers-strength.s5{background:#14532d;color:#bbf7d0}#versatility .vers-strength.s1,#versatility .vers-strength.s2,#versatility .vers-strength.s3{background:#78350f;color:#fde68a}#versatility .vers-skill-note{line-height:1.6;margin-bottom:12px}';
  $('#versMembers').insertAdjacentHTML('beforebegin','<h3>Strength by Job</h3><p class="vers-muted vers-skill-note">1 Beginner · 2 Learning · 3 Developing · 4 Proficient · 5 Very proficient. Levels 4–5 may be considered for independent coverage only with official qualification and supervisor approval.</p><div id="versByJob" class="vers-job-matrix"></div>');
  function renderByJob(){
    $('#versByJob').innerHTML=data.jobs.map(j=>{
      const entries=roster().map(m=>({m,n:strength(m,j),goal:skill(m,j)==='target'}))
        .filter(x=>x.n||x.goal).sort((a,b)=>b.n-a.n||a.m.name.localeCompare(b.m.name));
      const rows=entries.map(({m,n,goal})=>
        '<div class="vers-strength-row"><span><b>'+safe(m.name)+'</b><div class="vers-muted">'+safe(crewLabel(m.crew))+'</div></span><span class="vers-strength '+(n?'s'+n:'')+'">'+(goal?'Training goal':n+'/5 · '+label(n))+'</span></div>'
      ).join('')||'<div class="vers-muted">No ratings recorded yet.</div>';
      return '<div class="vers-card"><div class="vers-row"><h3>'+safe(j.name)+'</h3><button class="secondary" onclick="editVersJobRatings(&quot;'+j.id+'&quot;)">Rate Team</button></div>'+rows+'</div>';
    }).join('')||'<div class="empty">Add a job or station to begin rating your team.</div>';
  }
  renderMembers=function(){
    $('#versMembers').innerHTML=roster().map(m=>{
      const entries=data.jobs.map(j=>({j,n:strength(m,j),goal:skill(m,j)==='target'}))
        .filter(x=>x.n||x.goal).sort((a,b)=>b.n-a.n||a.j.name.localeCompare(b.j.name));
      const tags=entries.map(({j,n,goal})=>
        '<span class="vers-tag '+(goal?'target':n>=4?'ready':'learning')+'">'+safe(j.name)+': '+(goal?'Goal':n+'/5')+'</span>'
      ).join('');
      return '<div class="vers-card"><div class="vers-row"><h3>'+safe(m.name)+'</h3><span class="vers-muted">'+safe(crewLabel(m.crew))+'</span></div><div class="vers-muted">Currently assigned: '+safe(m.job||'Not assigned')+'</div><div class="vers-tags">'+(tags||'<span class="vers-muted">No strength ratings recorded</span>')+'</div><button class="secondary" onclick="editVersSkills(&quot;'+m.id+'&quot;)">Edit Strengths</button></div>';
    }).join('')||'<div class="empty">Add workers under Manage to track versatility.</div>';
  };
  choices=function(job,m,coverage){
    const used=new Set(Object.entries(coverage).filter(([absentId])=>absentId!==m.id&&todaysAbsences().some(x=>x.id===absentId)).map(([,workerId])=>workerId));
    return roster().filter(x=>x.id!==m.id&&available(x)&&!used.has(x.id)&&canCover(x,job))
      .sort((a,b)=>strength(b,job)-strength(a,job)||
        (same(a.job,job.name)?0:!cleanName(a.job)?1:2)-(same(b.job,job.name)?0:!cleanName(b.job)?1:2)||
        a.name.localeCompare(b.name));
  };
  renderCoverage=function(){
    const absent=todaysAbsences(),coverage=plan();
    if(!absent.length){$('#versCoverage').innerHTML='<div class="vers-confirm">Everyone on the active roster is marked present. No absence coverage needed.</div>';return;}
    $('#versCoverage').innerHTML=absent.map(m=>{
      const job=assignedJob(m);
      if(!job)return '<div class="vers-card"><b>'+safe(m.name)+'</b> · '+safe(statusOf(m.id))+'<div class="vers-alert">No matching job in the catalog for '+safe(m.job||'this worker')+'.</div></div>';
      const candidates=choices(job,m,coverage),selected=coverage[m.id]||'',replacement=candidates.find(x=>x.id===selected);
      const opts='<option value="">Choose proficient coverage...</option>'+candidates.map(x=>'<option value="'+x.id+'" '+(selected===x.id?'selected':'')+'>'+safe(x.name)+' · '+strength(x,job)+'/5 · '+safe(x.job||'Unassigned')+'</option>').join('');
      const current=replacement?'<div class="vers-confirm">Covered by '+safe(replacement.name)+' · '+strength(replacement,job)+'/5</div>'+(!same(replacement.job,job.name)&&replacement.job?'<div class="vers-alert">Reassigned from '+safe(replacement.job)+'. Review coverage for that station too.</div>':''):selected?'<div class="vers-alert">Previous coverage is no longer available or proficient. Choose another.</div>':'';
      return '<div class="vers-card"><div class="vers-row"><h3>'+safe(job.name)+'</h3><span class="vers-tag">'+safe(statusOf(m.id))+'</span></div><div class="vers-muted">Absent: '+safe(m.name)+'</div>'+current+'<select class="vers-select" aria-label="Coverage for '+safe(m.name)+'" onchange="assignVersCover(&quot;'+m.id+'&quot;,this.value)">'+opts+'</select>'+(candidates.length?'':'<div class="vers-alert">No available workers rated 4–5. Confirm qualifications and training needs.</div>')+'</div>';
    }).join('');
  };
  renderTraining=function(){
    const jobs=data.jobs.map(j=>({
      j,ready:roster().filter(m=>canCover(m,j)),
      learning:roster().filter(m=>strength(m,j)>=1&&strength(m,j)<=3),
      goals:roster().filter(m=>skill(m,j)==='target')
    })).sort((a,b)=>a.ready.length-b.ready.length||a.j.name.localeCompare(b.j.name));
    $('#versTraining').innerHTML=jobs.map(x=>{
      const risk=x.ready.length===0?'No proficient workers recorded':x.ready.length===1?'Only one proficient worker recorded':'';
      const names=arr=>arr.length?arr.map(m=>safe(m.name)+' ('+strength(m,x.j)+'/5)').join(', '):'None';
      return '<div class="vers-card"><h3>'+safe(x.j.name)+'</h3>'+(risk?'<div class="vers-risk">'+risk+'</div>':'')+'<div class="vers-muted">Proficient 4–5 ('+x.ready.length+'): '+names(x.ready)+'</div><div class="vers-muted">Developing 1–3 ('+x.learning.length+'): '+names(x.learning)+'</div><div class="vers-muted">Training goals ('+x.goals.length+'): '+(x.goals.length?x.goals.map(m=>safe(m.name)).join(', '):'None')+'</div></div>';
    }).join('')||'<div class="empty">Add jobs to see training gaps.</div>';
  };
  renderVersatility=function(){
    importTeamJobs();
    const rated=roster().filter(m=>data.jobs.some(j=>strength(m,j)>0)).length;
    const atRisk=data.jobs.filter(j=>roster().filter(m=>canCover(m,j)).length<2).length;
    $('#versStats').innerHTML='<div class="vers-stat"><b>'+data.jobs.length+'</b><span>Jobs tracked</span></div><div class="vers-stat"><b>'+rated+'</b><span>Workers rated</span></div><div class="vers-stat"><b>'+atRisk+'</b><span>Jobs needing backup</span></div>';
    renderCatalog();renderByJob();renderMembers();renderCoverage();renderTraining();syncShiftOverview();
  };
  function showVersSaveStatus(message){
  let status=document.querySelector('#versSaveStatus');
  if(!status){
    status=document.createElement('div');
    status.id='versSaveStatus';
    status.setAttribute('role','status');
    status.setAttribute('aria-live','polite');
    status.style.cssText='margin:12px 0;padding:12px;border:1px solid #16a34a;background:#052e16;color:#bbf7d0;border-radius:12px;font-weight:800';
    const target=document.querySelector('#versStats');
    target?.insertAdjacentElement('beforebegin',status);
  }
  status.textContent=message;
  status.hidden=false;
}
    function commitStrengths(nextSkills, message){
  const oldSkills=data.skills;
  try {
    data.skills=nextSkills;
    persist();
    const check=JSON.parse(localStorage.getItem(KEY)||'null');
    if(!check || JSON.stringify(check.skills)!==JSON.stringify(nextSkills)){
      throw new Error('The saved ratings could not be verified on this device');
    }
  } catch(e){
    data.skills=oldSkills;
    alert('Could not save strength ratings: '+(e?.message||'Storage error')+'. Your previous ratings were kept.');
    return false;
  }
  closeModal();
  renderVersatility();
  showVersSaveStatus('✓ Saved: '+message);
  return true;
}
    window.editVersJobRatings=function editRatingsByJob(id) {
  const job=data.jobs.find(j=>j.id===id);
  if(!job)return alert('Job not found. Refresh and try again.');
  const rows=roster().map(m=>'<div class="vers-edit-row"><label for="versWorker_'+m.id+'">'+safe(m.name)+'</label><select id="versWorker_'+m.id+'" data-vers-worker="'+m.id+'">'+ratingOptions(skill(m,job))+'</select></div>').join('');
  openModal('Job Strength · '+job.name,'<p class="vers-muted">1 Beginner · 2 Learning · 3 Developing · 4 Proficient · 5 Very proficient</p><div class="vers-edit-grid">'+rows+'</div><div class="actions"><button type="button" class="secondary" id="versCancelChanges">Cancel</button><button type="button" class="primary" id="versSaveChanges">Save Changes</button></div>');
  document.querySelector('#versCancelChanges').addEventListener('click',closeModal);
  document.querySelector('#versSaveChanges').addEventListener('click',()=>window.saveVersJobRatings(id));
};
    window.saveVersJobRatings=function saveRatingsByJob(id){
  const job=data.jobs.find(j=>j.id===id);
  if(!job)return alert('That job no longer exists. Please reopen the editor.');
  const fields=[...document.querySelectorAll('#modalContent [data-vers-worker]')];
  if(!fields.length)return alert('No workers found to save. Close and reopen this editor.');
  const next={...data.skills};
  for(const field of fields){
    const member=getMember(field.dataset.versWorker);
    if(!member)continue;
    const ratings={...(next[member.id]||{})};
    if(field.value==='target')ratings[id]='target';
    else if(/^[1-5]$/.test(field.value))ratings[id]=Number(field.value);
    else delete ratings[id];
    next[member.id]=ratings;
  }
  commitStrengths(next,'team ratings for '+job.name);
};
    window.editVersSkills=function editRatingsByPerson(id){
  const member=getMember(id);
  if(!member)return alert('Team member not found. Refresh and try again.');
  if(!data.jobs.length)return alert('Add at least one job first.');
  const rows=data.jobs.map(j=>'<div class="vers-edit-row"><label for="versSkill_'+j.id+'">'+safe(j.name)+'</label><select id="versSkill_'+j.id+'" data-vers-job="'+j.id+'">'+ratingOptions(skill(member,j))+'</select></div>').join('');
  openModal('Team Edit · '+member.name,'<p class="vers-muted">1 Beginner · 2 Learning · 3 Developing · 4 Proficient · 5 Very proficient</p><div class="vers-edit-grid">'+rows+'</div><div class="actions"><button type="button" class="secondary" id="versCancelChanges">Cancel</button><button type="button" class="primary" id="versSaveChanges">Save Changes</button></div>');
  document.querySelector('#versCancelChanges').addEventListener('click',closeModal);
  document.querySelector('#versSaveChanges').addEventListener('click',()=>window.saveVersSkills(id));
};
    window.saveVersSkills=function saveRatingsByPerson(id){
  const member=getMember(id);
  if(!member)return alert('Team member not found. Close and reopen the editor.');
  const fields=[...document.querySelectorAll('#modalContent [data-vers-job]')];
  if(!fields.length)return alert('No job ratings found to save. Close and reopen this editor.');
  const ratings={...(data.skills[id]||{})};
  for(const field of fields){
    const job=data.jobs.find(j=>j.id===field.dataset.versJob);
    if(!job)continue;
    if(field.value==='target')ratings[job.id]='target';
    else if(/^[1-5]$/.test(field.value))ratings[job.id]=Number(field.value);
    else delete ratings[job.id];
  }
  commitStrengths({...data.skills,[id]:ratings},'strength levels for '+member.name);
};
    window.exportVersatilityCSV=function(){
    const rows=[['Team Member','Crew','Current Station','Job','Strength (1-5)','Level','Suggested for independent coverage']];
    roster().forEach(m=>data.jobs.forEach(j=>{
      const n=strength(m,j);
      rows.push([m.name,crewLabel(m.crew),m.job||'',j.name,n||'',skill(m,j)==='target'?'Training goal':label(n),canCover(m,j)?'Yes':'No']);
    }));
    downloadBlob(makeCSV(rows),'rotation-versatility-matrix.csv','text/csv');
  };
  exportBackup=function(){
    let attendance={};
    try{attendance=JSON.parse(localStorage.getItem(ATTENDANCE_KEY)||'{}')||{};}catch(e){}
    downloadBlob(JSON.stringify({version:11,team,breaks,activeBreaks,repairs,attendance,versatility:data},null,2),'rotation-break-backup.json','application/json');
  };
}
  installStrengthRatingV2();
  const versVersion=document.createElement('div');
  versVersion.className='vers-muted';
  versVersion.textContent='Strength Editor v6 · Home crew only · Save confirmation enabled';
  sec.querySelector('.panel-title')?.appendChild(versVersion);
  renderVersatility();
})();
