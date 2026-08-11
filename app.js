const state={rows:[],filtered:[],charts:{},weights:{tech:30,exp:20,teach:20,proj:10,tools:10,edu:5,cv:5}};
const COL={name:'Full Name',email:'Email Address',track:'Track You’re Applying For',sub:'Please specify your track',role:'Current Role / Job Title',tools:'Tools & Technologies',mentor:'Have you mentored',mentorDesc:'If yes, briefly describe',sample:'Please attach or share a sample',cv:'Cv Link'};
const profiles={
'Software Development':['C++','C','Java','C#','Python','OOP','STL','Data Structures','Algorithms','Problem Solving','Backend','Frontend','REST API','Git'],
'Artificial Intelligence':['Python','Machine Learning','Deep Learning','PyTorch','TensorFlow','Scikit-learn','NLP','Computer Vision','LLM','Transformers'],
'Advanced AI':['Python','PyTorch','TensorFlow','Transformers','LLM','RAG','Agents','Fine-tuning','Deep Learning','NLP','Computer Vision'],
'Cyber Security':['Cyber Security','Networking','Linux','Penetration Testing','Ethical Hacking','SOC','SIEM','Web Security','OWASP','Burp Suite','Kali Linux'],
'Data Analysis':['Python','SQL','Excel','Power BI','Tableau','Pandas','NumPy','Statistics','Data Visualization','ETL'],
'Data Engineering':['Python','SQL','ETL','Data Warehouse','Airflow','Spark','Kafka','Cloud','BigQuery','Snowflake'],
'Mobile Development':['Flutter','Dart','Android','Kotlin','Java','Swift','iOS','Firebase','REST API','BLoC','Provider'],
'UI/UX':['Figma','UI/UX','User Research','Wireframe','Prototyping','Design System','Usability','Adobe XD'],
'DevOps':['Linux','Docker','Kubernetes','CI/CD','GitHub Actions','Jenkins','AWS','Azure','Terraform','Ansible'],
'Networks':['CCNA','Networking','TCP/IP','Routing','Switching','Cisco','Linux','Network Security','DNS','DHCP'],
'Cloud Computing':['AWS','Azure','GCP','Cloud','Docker','Kubernetes','Terraform','Serverless','IAM'],
'Other':[]
};
function norm(s){return String(s??'').toLowerCase().trim()}
function get(row,key){const k=Object.keys(row).find(x=>norm(x).replace(/\s+/g,' ').includes(norm(key).replace(/\s+/g,' ')));return k?String(row[k]??''):''}
function sampleStatus(v){
 if(!v.trim()) return {status:'Rejected',reason:'No teaching sample provided'};
 const l=v.toLowerCase();
 if(l.includes('youtube')||l.includes('drive.google')||l.includes('docs.google')||l.includes('slides.google')||l.includes('canva')||l.includes('.pdf')||l.includes('.ppt')||l.includes('.pptx')) return {status:'Passed',reason:''};
 return {status:'Manual Review',reason:'Teaching sample link format needs verification'};
}
function score(row){
 const track=get(row,COL.track)||'Other', sub=get(row,COL.sub), role=get(row,COL.role), tools=get(row,COL.tools), mentor=get(row,COL.mentor), md=get(row,COL.mentorDesc);
 const text=norm([track,sub,role,tools,mentor,md].join(' '));
 const keys=profiles[track]||profiles['Other'];
 const hits=keys.filter(k=>text.includes(norm(k))).length;
 const tech=keys.length?Math.min(100,Math.round(hits/Math.max(1,Math.min(keys.length,6))*100)):50;
 const experience=/(senior|lead|engineer|developer|architect|manager|instructor|trainer|mentor|consultant)/i.test(role)?70:35;
 const teaching=/(yes|mentor|teach|instructor|trainer|ta|teaching|students|juniors)/i.test(mentor+' '+md)?85:25;
 const projects=Math.min(100,30+Math.min(70,hits*10));
 const tool=keys.length?Math.min(100,Math.round(hits/Math.max(1,Math.min(keys.length,5))*100)):50;
 const edu=/(computer|software|engineering|science|technology|cs\b|it\b)/i.test(text)?85:45;
 const cvq=get(row,COL.cv).trim()?80:0;
 const w=state.weights;
 const total=Math.round((tech*w.tech+experience*w.exp+teaching*w.teach+projects*w.proj+tool*w.tools+edu*w.edu+cvq*w.cv)/100);
 let decision=total>=80?'Shortlist':total>=65?'Review':total>=50?'Weak':'Reject';
 return {track,sub,tech,experience,teaching,projects,tool,edu,cvq,total,decision,hits};
}
function enrich(row,i){const sample=sampleStatus(get(row,COL.sample));const s=score(row); if(sample.status!=='Passed'){s.decision=sample.status==='Rejected'?'Reject':'Manual Review';} return {...row,_i:i,_sample:sample,...s};}
function loadRows(rows){state.rows=rows.map(enrich);populateFilters();render();showView('dashboard')}
function populateFilters(){const sel=document.getElementById('trackFilter');const tracks=[...new Set(state.rows.map(r=>r.track||'Other'))].sort();sel.innerHTML='<option value="">All tracks</option>'+tracks.map(x=>`<option>${esc(x)}</option>`).join('')}
function render(){
 const total=state.rows.length, passed=state.rows.filter(r=>r._sample.status==='Passed').length, rej=state.rows.filter(r=>r._sample.status==='Rejected').length;
 const shortlist=state.rows.filter(r=>r._sample.status==='Passed'&&r.decision==='Shortlist').length, review=state.rows.filter(r=>r.decision==='Review').length;
 document.getElementById('kTotal').textContent=total;document.getElementById('kPassed').textContent=passed;document.getElementById('kRejected').textContent=rej;document.getElementById('kShortlist').textContent=shortlist;document.getElementById('kReview').textContent=review;
 document.getElementById('pPassed').textContent=total?Math.round(passed/total*100)+'%':'0%';document.getElementById('pRejected').textContent=total?Math.round(rej/total*100)+'%':'0%';
 renderCharts();renderTop();filterTable();
}
function renderCharts(){
 const d={Shortlist:0,Review:0,Weak:0,Reject:0,'Manual Review':0};state.rows.forEach(r=>d[r.decision]++);
 const tracks={};state.rows.forEach(r=>tracks[r.track]=(tracks[r.track]||0)+1);
 if(state.charts.d)state.charts.d.destroy();if(state.charts.t)state.charts.t.destroy();
 state.charts.d=new Chart(document.getElementById('decisionChart'),{type:'doughnut',data:{labels:Object.keys(d),datasets:[{data:Object.values(d)}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{position:'bottom'}}}});
 state.charts.t=new Chart(document.getElementById('trackChart'),{type:'bar',data:{labels:Object.keys(tracks),datasets:[{label:'Applicants',data:Object.values(tracks)}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{x:{ticks:{maxRotation:50,minRotation:20}},y:{beginAtZero:true}}}});
}
function filterTable(){
 const q=norm(document.getElementById('search').value),tf=document.getElementById('trackFilter').value,sf=document.getElementById('statusFilter').value,sm=document.getElementById('sampleFilter').value;
 state.filtered=state.rows.filter(r=>(!q||norm([get(r,COL.name),get(r,COL.email),r.track,r.sub,get(r,COL.role)].join(' ')).includes(q))&&(!tf||r.track===tf)&&(!sf||r.decision===sf)&&(!sm||r._sample.status===sm));
 document.getElementById('candidateTable').innerHTML=tableHTML(state.filtered);
}
function tableHTML(rows){return `<div class="tableWrap"><table><thead><tr><th>Candidate</th><th>Track</th><th>Sample</th><th>ATS Score</th><th>Decision</th><th>CV</th></tr></thead><tbody>${rows.slice(0,500).map(r=>`<tr><td><div class="name">${esc(get(r,COL.name)||'—')}</div><div class="muted">${esc(get(r,COL.email))}</div></td><td>${esc(r.track)}${r.sub?'<br><span class="muted">'+esc(r.sub)+'</span>':''}</td><td>${badge(r._sample.status)}</td><td class="score">${r._sample.status==='Passed'?r.total:'—'}</td><td>${badge(r.decision)}</td><td>${get(r,COL.cv)?`<a href="${escAttr(get(r,COL.cv))}" target="_blank">Open CV ↗</a>`:'—'}</td></tr>`).join('')}</tbody></table></div>`}
function renderTop(){const rows=state.rows.filter(r=>r._sample.status==='Passed').sort((a,b)=>b.total-a.total).slice(0,10);document.getElementById('topTable').innerHTML=tableHTML(rows)}
function badge(x){const c=x==='Shortlist'?'green':x==='Review'||x==='Manual Review'?'yellow':x==='Passed'?'green':x==='Reject'||x==='Rejected'?'red':'gray';return `<span class="badge ${c}">${esc(x)}</span>`}
function showView(v){document.querySelectorAll('.view').forEach(x=>x.classList.remove('active'));document.getElementById('view-'+v).classList.add('active');document.querySelectorAll('.nav').forEach(x=>x.classList.toggle('active',x.dataset.view===v));document.getElementById('pageTitle').textContent=v==='dashboard'?'Dashboard':v==='candidates'?'Candidates':v==='criteria'?'ATS Criteria':'Import Data'}
function showCandidate(r){document.getElementById('modalBody').innerHTML=`<h2>${esc(get(r,COL.name))}</h2><div class="kv"><b>Track</b><span>${esc(r.track)} / ${esc(r.sub)}</span><b>Teaching Sample</b><span>${badge(r._sample.status)} ${esc(r._sample.reason)}</span><b>ATS Score</b><span>${r.total}/100</span><b>Decision</b><span>${badge(r.decision)}</span><b>Technical</b><span>${r.tech}</span><b>Experience</b><span>${r.experience}</span><b>Teaching</b><span>${r.teaching}</span><b>Tools</b><span>${r.tool}</span><b>Projects</b><span>${r.projects}</span><b>Education</b><span>${r.edu}</span><b>CV</b><span>${get(r,COL.cv)?`<a href="${escAttr(get(r,COL.cv))}" target="_blank">Open CV</a>`:'Missing'}</span></div>`;document.getElementById('modal').classList.remove('hidden')}
function closeModal(){document.getElementById('modal').classList.add('hidden')}
function esc(s){return String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]))}
function escAttr(s){return esc(s).replace(/javascript:/gi,'')}
document.querySelectorAll('.nav').forEach(b=>b.onclick=()=>showView(b.dataset.view));
['search','trackFilter','statusFilter','sampleFilter'].forEach(id=>document.getElementById(id).addEventListener('input',filterTable));
document.getElementById('fileInput').addEventListener('change',e=>{const f=e.target.files[0];if(!f)return;Papa.parse(f,{header:true,skipEmptyLines:true,complete:r=>loadRows(r.data)})});
document.getElementById('demoBtn').onclick=()=>{fetch('sample-data.csv').then(r=>r.text()).then(t=>Papa.parse(t,{header:true,skipEmptyLines:true,complete:r=>loadRows(r.data)})).catch(()=>alert('Put the supplied CSV next to index.html, then use Upload CSV.'))};
document.getElementById('saveCriteria').onclick=()=>{state.weights={tech:+wTech.value,exp:+wExp.value,teach:+wTeach.value,proj:+wProj.value,tools:+wTools.value,edu:+wEdu.value,cv:+wCv.value};if(Object.values(state.weights).reduce((a,b)=>a+b,0)!==100){alert('Weights must add up to 100');return}loadRows(state.rows.map(r=>{const x={};Object.keys(r).filter(k=>!k.startsWith('_')&&!['track','sub','tech','experience','teaching','projects','tool','edu','cvq','total','decision','hits'].includes(k)).forEach(k=>x[k]=r[k]);return x}))};
document.getElementById('exportBtn').onclick=()=>{const out=state.rows.map(r=>({'Full Name':get(r,COL.name),'Email':get(r,COL.email),'Track':r.track,'Sub Track':r.sub,'Teaching Sample Status':r._sample.status,'Teaching Sample Reason':r._sample.reason,'ATS Score':r._sample.status==='Passed'?r.total:'','Decision':r.decision,'Technical':r.tech,'Experience':r.experience,'Teaching':r.teaching,'Projects':r.projects,'Tools':r.tool,'Education':r.edu,'CV Link':get(r,COL.cv)}));const csv=Papa.unparse(out);const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='instructor-ats-results.csv';a.click()};
document.getElementById('drop').addEventListener('dragover',e=>{e.preventDefault()});document.getElementById('drop').addEventListener('drop',e=>{e.preventDefault();const f=e.dataTransfer.files[0];if(f)Papa.parse(f,{header:true,skipEmptyLines:true,complete:r=>loadRows(r.data)})});
document.getElementById('profiles').innerHTML=Object.entries(profiles).map(([k,v])=>`<div class="profile"><b>${esc(k)}</b><div class="chips">${v.map(x=>`<span class="chip">${esc(x)}</span>`).join('')}</div></div>`).join('');
showView('dashboard');
