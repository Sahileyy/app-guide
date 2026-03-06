'use client';
import { useState } from 'react';

const modules = [
  {
    id: 'auth', icon: '🔐', name: 'Auth — "The Front Door Lock"',
    sub: 'Login, registration, JWT tokens',
    body: `What it does: Controls who can log in and what they can access. After logging in, the server gives you a JWT token — like a digital ID badge — that your app sends with every future request.`,
    analogy: 'Hotel key card. Check in once (login), get a card (token), use it to open rooms (routes) without going back to reception.',
    steps: ['App sends username + password to backend','Backend checks: is this correct in the database?','Yes → backend creates a JWT token and sends it back','App saves token, sends it with every request from now on'],
    endpoints: ['POST /auth/login','POST /auth/register','POST /auth/refresh'],
  },
  {
    id: 'mid', icon: '🛡️', name: 'Middlewares — "The Checkpoints"',
    sub: 'Code that runs automatically before every request',
    body: `Middleware is code that runs before the actual route handler. Like airport security — every request goes through the same checks regardless of where it's going.`,
    analogy: '',
    sub_items: [
      { label: 'authMiddleware', color: 'text-blue-400', desc: 'Checks: "Does this request have a valid JWT token?" No → reject (401). Yes → let through. Like a bouncer checking your ID.' },
      { label: 'roleMiddleware', color: 'text-pink-400', desc: 'Checks: "Does this user have the right role?" Workers can\'t issue penalties. Supervisors can\'t check in as workers. Like a VIP-only area check.' },
      { label: 'uploadMiddleware', color: 'text-orange-400', desc: 'Handles photo uploads. Takes the image, sends it to AWS S3, replaces the file with just a URL. Built on Multer. Like a luggage handler giving you a ticket number.' },
    ],
    endpoints: ['authMiddleware','roleMiddleware','uploadMiddleware (S3)'],
  },
  {
    id: 'veh', icon: '🚗', name: 'Vehicles — "The Car Registry"',
    sub: 'Database of all customer cars',
    body: `Before a car can be assigned for cleaning, it must exist in the system. Stores model, plate number, owner name, and notes about the car.`,
    analogy: 'Tasks reference a vehicle by its ID. Car details are stored once and reused — not duplicated in every task. This is called a foreign key relationship in databases.',
    endpoints: ['GET /vehicles','POST /vehicles','PUT /vehicles/:id'],
  },
  {
    id: 'task', icon: '📋', name: 'Tasks — "The Job Board"',
    sub: 'Core module — manages every cleaning job',
    body: `Every cleaning job is a task. Links a car to a worker, tracks status, stores before/after photo URLs, and records completion time.`,
    analogy: 'The most important module. Everything else (salary, incentives, penalties) links back to completed tasks.',
    status: ['🆕 Pending','⚙️ In Progress','✅ Done','🏆 Approved'],
    endpoints: ['GET /tasks','POST /tasks','PATCH /tasks/:id/status','POST /tasks/:id/approve'],
  },
  {
    id: 'att', icon: '📍', name: 'Attendance — "The Punch Clock"',
    sub: 'Track when workers arrive and leave',
    body: `Workers check in when they arrive (QR code scan or manual) and check out when they leave. Every record is stored for payroll calculation and performance reviews.`,
    analogy: 'Salary is partly based on attendance. If a worker misses a shift, it\'s recorded. Supervisors can see who\'s present right now.',
    endpoints: ['POST /attendance/checkin','POST /attendance/checkout','GET /attendance/:workerId'],
  },
  {
    id: 'sal', icon: '💰', name: 'Salary — "Payroll Department"',
    sub: 'Monthly pay calculation for all workers',
    body: `At the end of every month, calculates how much each worker earns. Formula: Salary = (Tasks × rate) + Incentives − Penalties. After calculating, Nodemailer automatically emails each worker their salary report.`,
    analogy: 'No one has to manually calculate pay. The system does it all based on data already recorded throughout the month.',
    endpoints: ['GET /salary/:workerId','POST /salary/calculate','GET /salary/report'],
  },
  {
    id: 'pen', icon: '⚠️', name: 'Penalties — "HR Disciplinary"',
    sub: 'Deductions for poor work or missed shifts',
    body: `Supervisors issue fines for bad quality cleaning, missed shifts, or late check-ins. Each penalty has a money value automatically subtracted from the worker's monthly salary.`,
    analogy: 'Only supervisors can issue penalties — enforced by roleMiddleware. Workers can view theirs but cannot delete them.',
    endpoints: ['POST /penalties','GET /penalties/:workerId','DELETE /penalties/:id'],
  },
  {
    id: 'inc', icon: '⭐', name: 'Incentives — "The Bonus System"',
    sub: 'Rewards for hitting performance targets',
    body: `Adds bonus money to a worker's salary for good performance. Two types: Automatic (system detects worker cleaned X cars → bonus added, no human needed) and Manual (supervisor adds a bonus manually).`,
    analogy: 'Balances out Penalties. A good worker who earns incentives can significantly increase their monthly pay beyond the base rate.',
    endpoints: ['POST /incentives','GET /incentives/:workerId','GET /incentives/rules'],
  },
  {
    id: 'feed', icon: '💬', name: 'Feedback — "Customer Reviews"',
    sub: 'Star ratings and comments per cleaning job',
    body: `After a job is approved, customers can leave a star rating and comment. Helps identify which workers consistently do great work and which need improvement.`,
    analogy: 'Connected to incentives: consistently 5-star workers can trigger automatic bonuses. Low ratings → supervisor investigates → potential penalty.',
    endpoints: ['POST /feedback','GET /feedback/task/:taskId','GET /feedback/worker/:workerId'],
  },
];

const workflows = [
  {
    icon: '📤', title: 'Flow 1 — Task Assignment', color: 'text-green-400',
    steps: [
      'Supervisor selects a car and worker → taps "Assign Task" in the app',
      'Backend creates a task record in the database with status pending',
      'Backend triggers Expo Push Notifications → worker\'s phone buzzes instantly',
      'Worker opens the Worker App and sees their new task',
    ],
  },
  {
    icon: '🧹', title: 'Flow 2 — The Cleaning Process', color: 'text-blue-400',
    steps: [
      'Worker taps "Start Task" → status changes to in_progress',
      'Worker takes Before photo → uploadMiddleware sends it to AWS S3 → URL saved to task',
      'Worker cleans the car',
      'Worker takes After photo → uploaded to S3 → taps "Mark Done" → status = done',
    ],
  },
  {
    icon: '💰', title: 'Flow 3 — Validation & Payroll', color: 'text-pink-400',
    steps: [
      'Supervisor views before/after photos → taps "Approve"',
      'Backend marks task as approved → calculates task fee + any incentive earned',
      'Worker earnings updated in the database — accumulates all month',
      'End of month → Salary module runs → Nodemailer emails each worker their report',
    ],
  },
];

const tabs = ['intro','monorepo','pieces','modules','apps','workflows','summary'];
const tabLabels = {'intro':'🌍 Intro','monorepo':'📦 Monorepo','pieces':'🏗️ 3 Pieces','modules':'⚙️ Modules','apps':'📱 Apps','workflows':'🔄 Workflows','summary':'🧠 Summary'};

export default function Home() {
  const [tab, setTab] = useState('intro');
  const [open, setOpen] = useState({});

  const toggle = (id) => setOpen(p => ({ ...p, [id]: !p[id] }));

  return (
    <div className="bg-gray-950 text-gray-300 min-h-screen">
      {/* NAV */}
      <div className="sticky top-0 z-50 bg-gray-950/95 backdrop-blur-sm border-b border-gray-800 px-4 py-3">
        <div className="flex items-center gap-2 mb-3">
          <span className="text-lg">🧱</span>
          <span className="text-white font-semibold text-sm">Brick by Brick</span>
          <span className="text-gray-600 text-xs">— Car Cleaning Service</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {tabs.map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={`text-xs px-3 py-1.5 rounded-full border transition-all ${tab === t ? 'bg-gray-800 border-gray-600 text-white' : 'border-gray-800 text-gray-400 hover:text-white hover:border-gray-600'}`}>
              {tabLabels[t]}
            </button>
          ))}
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-8 space-y-5">

        {/* ── INTRO ── */}
        {tab === 'intro' && (
          <>
            <div>
              <p className="text-xs text-green-400 font-semibold tracking-widest mb-1">INTRODUCTION</p>
              <h1 className="text-xl font-bold text-white mb-2">What is this project?</h1>
              <p className="text-gray-400 text-sm leading-relaxed">A software system for a <strong className="text-white">car cleaning company</strong>. It manages everything — who cleans what car, who showed up to work, how much each worker gets paid, and whether jobs were done properly.</p>
            </div>
            <div className="bg-gray-900 border border-yellow-900/40 rounded-xl p-4">
              <p className="text-yellow-400 text-xs font-bold mb-1">💡 Simple Analogy</p>
              <p className="text-sm text-gray-400 leading-relaxed">Think of it like <strong className="text-white">Uber — but for car cleaning.</strong> Workers are the drivers. Supervisors are the fleet managers. The backend is the Uber central system tracking everything automatically.</p>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {[['👷','WORKERS','text-blue-400','Cleaning staff. Get tasks on their phone, take photos, mark jobs done.'],['👔','SUPERVISORS','text-pink-400','Managers. Assign tasks, review work, issue bonuses or fines.'],['💻','THE SYSTEM','text-green-400','Backend + apps that tie everything together automatically.']].map(([icon,label,color,desc]) => (
                <div key={label} className="bg-gray-900 border border-gray-800 rounded-xl p-4">
                  <div className="text-2xl mb-2">{icon}</div>
                  <p className={`${color} text-xs font-bold mb-1`}>{label}</p>
                  <p className="text-gray-400 text-xs leading-relaxed">{desc}</p>
                </div>
              ))}
            </div>
            <div className="flex justify-end"><button onClick={() => setTab('monorepo')} className="text-xs bg-gray-800 hover:bg-gray-700 text-white px-4 py-2 rounded-lg transition-all">Next: Monorepo →</button></div>
          </>
        )}

        {/* ── MONOREPO ── */}
        {tab === 'monorepo' && (
          <>
            <div>
              <p className="text-xs text-blue-400 font-semibold tracking-widest mb-1">CONCEPT</p>
              <h1 className="text-xl font-bold text-white mb-2">What is a Monorepo?</h1>
              <p className="text-gray-400 text-sm leading-relaxed">A <strong className="text-white">monorepo</strong> puts ALL the code — backend, mobile, web — in <strong className="text-white">one single folder</strong>, managed together with <strong className="text-white">pnpm workspaces</strong>.</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-gray-900 border border-red-900/30 rounded-xl p-4">
                <p className="text-red-400 text-xs font-bold mb-3">❌ Without Monorepo</p>
                <div className="font-mono text-xs text-gray-500 space-y-1">
                  <p>📁 backend-repo/</p><p>📁 worker-app-repo/</p><p>📁 supervisor-repo/</p><p>📁 web-repo/</p>
                  <p className="text-red-400 mt-2">Hard to keep in sync</p><p className="text-red-400">Shared code duplicated</p>
                </div>
              </div>
              <div className="bg-gray-900 border border-green-900/30 rounded-xl p-4">
                <p className="text-green-400 text-xs font-bold mb-3">✅ With Monorepo</p>
                <div className="font-mono text-xs space-y-1">
                  <p className="text-white">📁 car-cleaning-service/</p>
                  <p className="text-blue-400">├── backend/</p>
                  <p className="text-pink-400">├── apps/mobile/</p>
                  <p className="text-teal-400">├── web/</p>
                  <p className="text-yellow-400">└── package.json</p>
                  <p className="text-green-400 mt-2">Easy to sync</p><p className="text-green-400">No duplication</p>
                </div>
              </div>
            </div>
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
              <p className="text-yellow-400 text-xs font-bold mb-1">💡 Why pnpm?</p>
              <p className="text-sm text-gray-400 leading-relaxed">pnpm is faster and lighter than regular npm. Shared packages are stored once and linked — not copied to every sub-project. Saves disk space and speeds up installs.</p>
            </div>
            <div className="flex justify-between"><button onClick={() => setTab('intro')} className="text-xs bg-gray-800 hover:bg-gray-700 text-white px-4 py-2 rounded-lg">← Back</button><button onClick={() => setTab('pieces')} className="text-xs bg-gray-800 hover:bg-gray-700 text-white px-4 py-2 rounded-lg">Next: 3 Pieces →</button></div>
          </>
        )}

        {/* ── 3 PIECES ── */}
        {tab === 'pieces' && (
          <>
            <div>
              <p className="text-xs text-purple-400 font-semibold tracking-widest mb-1">OVERVIEW</p>
              <h1 className="text-xl font-bold text-white mb-2">The 3 Big Pieces</h1>
              <p className="text-gray-400 text-sm leading-relaxed">Every part of this project falls into one of three categories.</p>
            </div>
            <div className="space-y-3">
              {[
                { border:'border-blue-500', icon:'🖥️', title:'The Backend — "The Brain"', sub:'Node.js + Express + TypeScript + PostgreSQL', desc:'The server running 24/7 in the cloud. Every action in every app goes through here. It stores data in PostgreSQL and photos in AWS S3. Nothing happens without the backend knowing about it.' },
                { border:'border-pink-500', icon:'📱', title:'Mobile Apps — "The Field Tools"', sub:'React Native + Expo + NativeWind', desc:'Two separate apps — one for workers, one for supervisors. React Native = same code works on iPhone and Android. Expo = easier development. NativeWind = Tailwind CSS for mobile.' },
                { border:'border-teal-500', icon:'🌐', title:'Web App — "The Admin Panel"', sub:'React + Vite', desc:'A website for admins at a desk. React = popular UI framework. Vite = build tool that starts up almost instantly, much faster than older Webpack.' },
              ].map(p => (
                <div key={p.title} className={`bg-gray-900 border-l-4 ${p.border} rounded-xl p-4`}>
                  <div className="flex items-center gap-3 mb-2">
                    <span className="text-2xl">{p.icon}</span>
                    <div><p className="text-white font-semibold text-sm">{p.title}</p><p className="text-xs text-gray-500">{p.sub}</p></div>
                  </div>
                  <p className="text-sm text-gray-400 leading-relaxed">{p.desc}</p>
                </div>
              ))}
            </div>
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
              <p className="text-xs text-gray-500 font-semibold mb-3">FULL TECH STACK</p>
              <div className="flex flex-wrap gap-2">
                {[['Node.js + Express','blue'],['React Native + Expo','pink'],['React + Vite','teal'],['PostgreSQL (Neon)','purple'],['AWS S3','orange'],['pnpm workspaces','yellow'],['TypeScript','green'],['JWT Auth','indigo']].map(([name, c]) => (
                  <span key={name} className={`text-xs bg-${c}-500/10 text-${c}-400 border border-${c}-500/20 px-3 py-1 rounded-full`}>{name}</span>
                ))}
              </div>
            </div>
            <div className="flex justify-between"><button onClick={() => setTab('monorepo')} className="text-xs bg-gray-800 hover:bg-gray-700 text-white px-4 py-2 rounded-lg">← Back</button><button onClick={() => setTab('modules')} className="text-xs bg-gray-800 hover:bg-gray-700 text-white px-4 py-2 rounded-lg">Next: Modules →</button></div>
          </>
        )}

        {/* ── MODULES ── */}
        {tab === 'modules' && (
          <>
            <div>
              <p className="text-xs text-orange-400 font-semibold tracking-widest mb-1">BACKEND</p>
              <h1 className="text-xl font-bold text-white mb-2">The 9 Backend Modules</h1>
              <p className="text-gray-400 text-sm leading-relaxed mb-2">Each module = one department of the company. Click any to read the full explanation.</p>
            </div>
            {modules.map(m => (
              <div key={m.id} className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
                <button onClick={() => toggle(m.id)} className="w-full flex items-center gap-3 p-4 hover:bg-gray-800/40 text-left transition-all">
                  <span className="text-xl">{m.icon}</span>
                  <div className="flex-1">
                    <p className="text-white text-sm font-semibold">{m.name}</p>
                    <p className="text-gray-500 text-xs">{m.sub}</p>
                  </div>
                  <span className="text-gray-600 text-xs">{open[m.id] ? '▲' : '▼'}</span>
                </button>
                {open[m.id] && (
                  <div className="border-t border-gray-800 p-4 space-y-3">
                    <p className="text-sm text-gray-400 leading-relaxed"><strong className="text-white">What it does: </strong>{m.body}</p>
                    {m.analogy && <p className="text-xs text-gray-500 leading-relaxed bg-gray-800/50 rounded-lg p-3"><strong className="text-gray-300">💡 Key insight: </strong>{m.analogy}</p>}
                    {m.sub_items && (
                      <div className="space-y-2">
                        {m.sub_items.map(si => (
                          <div key={si.label} className="bg-gray-800/50 rounded-lg p-3">
                            <p className={`${si.color} text-xs font-bold mb-1`}>{si.label}</p>
                            <p className="text-xs text-gray-400 leading-relaxed">{si.desc}</p>
                          </div>
                        ))}
                      </div>
                    )}
                    {m.status && (
                      <div className="bg-gray-800/50 rounded-lg p-3">
                        <p className="text-xs text-gray-500 font-semibold mb-2">STATUS FLOW</p>
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          {m.status.map((s, i) => (<span key={s} className="flex items-center gap-2"><span className="bg-gray-700 px-2 py-1 rounded-lg text-gray-300">{s}</span>{i < m.status.length - 1 && <span className="text-gray-600">→</span>}</span>))}
                        </div>
                      </div>
                    )}
                    <div className="flex flex-wrap gap-2 pt-1">
                      {m.endpoints.map(e => <code key={e}>{e}</code>)}
                    </div>
                  </div>
                )}
              </div>
            ))}
            <div className="flex justify-between pt-2"><button onClick={() => setTab('pieces')} className="text-xs bg-gray-800 hover:bg-gray-700 text-white px-4 py-2 rounded-lg">← Back</button><button onClick={() => setTab('apps')} className="text-xs bg-gray-800 hover:bg-gray-700 text-white px-4 py-2 rounded-lg">Next: Apps →</button></div>
          </>
        )}

        {/* ── APPS ── */}
        {tab === 'apps' && (
          <>
            <div>
              <p className="text-xs text-pink-400 font-semibold tracking-widest mb-1">MOBILE</p>
              <h1 className="text-xl font-bold text-white mb-2">The Two Mobile Apps</h1>
              <p className="text-gray-400 text-sm leading-relaxed">Two completely separate Expo apps, each for a different type of user.</p>
            </div>
            {[
              { border:'border-blue-900/30', color:'text-blue-400', accentBg:'bg-blue-500/10', accentBorder:'border-blue-500/20', icon:'👷', role:'WORKER APP', title:'Tool for cleaning staff on the ground',
                screens:[['Homepage / Dashboard','Today\'s tasks, how many completed, and earnings so far. One-glance overview.'],['Attendance Screen','QR code scanner to check in. Manual option if QR fails. Shows today\'s check-in time.'],['Task List','All assigned cars. Tap a task to see car details, take before/after photos, and update status.'],['Profile','Personal info, salary breakdown, performance history, penalties, and incentives.']]},
              { border:'border-pink-900/30', color:'text-pink-400', accentBg:'bg-pink-500/10', accentBorder:'border-pink-500/20', icon:'👔', role:'SUPERVISOR APP', title:'Control room for managers',
                screens:[['Team Overview','Live view of all workers. Who is checked in, what task they\'re on, who\'s idle.'],['Quality Inspection','View before/after photos. Approve or reject. Rejected → worker must redo the job.'],['Penalty Management','Issue a penalty from the phone. Set reason + amount. Auto-deducts from salary.'],['Real-time Analytics','Charts showing task completion rates, attendance, and team performance for the day.']]},
            ].map(app => (
              <div key={app.role} className={`bg-gray-900 border ${app.border} rounded-xl overflow-hidden`}>
                <div className="p-4 border-b border-gray-800">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{app.icon}</span>
                    <div>
                      <p className={`${app.color} text-xs font-bold tracking-widest`}>{app.role}</p>
                      <p className="text-white font-semibold text-sm">{app.title}</p>
                    </div>
                  </div>
                </div>
                <div className="divide-y divide-gray-800/60">
                  {app.screens.map(([name, desc], i) => (
                    <div key={name} className="flex gap-3 p-4">
                      <span className={`${app.accentBg} ${app.color} border ${app.accentBorder} w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5`}>{i+1}</span>
                      <div><p className="text-white text-sm font-medium">{name}</p><p className="text-gray-500 text-xs mt-0.5 leading-relaxed">{desc}</p></div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
            <div className="flex justify-between"><button onClick={() => setTab('modules')} className="text-xs bg-gray-800 hover:bg-gray-700 text-white px-4 py-2 rounded-lg">← Back</button><button onClick={() => setTab('workflows')} className="text-xs bg-gray-800 hover:bg-gray-700 text-white px-4 py-2 rounded-lg">Next: Workflows →</button></div>
          </>
        )}

        {/* ── WORKFLOWS ── */}
        {tab === 'workflows' && (
          <>
            <div>
              <p className="text-xs text-teal-400 font-semibold tracking-widest mb-1">END-TO-END</p>
              <h1 className="text-xl font-bold text-white mb-2">How Everything Works Together</h1>
              <p className="text-gray-400 text-sm leading-relaxed">3 core flows showing how all modules connect in real usage.</p>
            </div>
            {workflows.map((wf, wi) => (
              <div key={wf.title} className="bg-gray-900 border border-gray-800 rounded-xl p-5 space-y-3">
                <div className="flex items-center gap-2">
                  <span className="text-lg">{wf.icon}</span>
                  <p className="text-white font-semibold">{wf.title}</p>
                </div>
                <div className="space-y-2">
                  {wf.steps.map((step, i) => (
                    <div key={i} className="flex gap-3">
                      <span className={`${wf.color} font-bold text-xs w-4 flex-shrink-0 mt-0.5`}>{i+1}</span>
                      <p className="text-sm text-gray-400">{step}</p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
            <div className="flex justify-between"><button onClick={() => setTab('apps')} className="text-xs bg-gray-800 hover:bg-gray-700 text-white px-4 py-2 rounded-lg">← Back</button><button onClick={() => setTab('summary')} className="text-xs bg-gray-800 hover:bg-gray-700 text-white px-4 py-2 rounded-lg">Next: Summary →</button></div>
          </>
        )}

        {/* ── SUMMARY ── */}
        {tab === 'summary' && (
          <>
            <div>
              <p className="text-xs text-yellow-400 font-semibold tracking-widest mb-1">CHEAT SHEET</p>
              <h1 className="text-xl font-bold text-white mb-2">Summary — Everything at a Glance</h1>
            </div>
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
              <p className="text-xs text-gray-500 font-semibold mb-3">🗺️ HOW EVERYTHING CONNECTS</p>
              <div className="font-mono text-xs text-gray-400 leading-loose">
                <p><span className="text-blue-400">[Worker App]</span> ──┐</p>
                <p><span className="text-pink-400">[Supervisor App]</span> ┼──→ <span className="text-white font-bold">[Backend API]</span> ──→ <span className="text-purple-400">[PostgreSQL DB]</span></p>
                <p><span className="text-teal-400">[Web App]</span> ────┘{'       '}│</p>
                <p>{'                    '}├──→ <span className="text-orange-400">[AWS S3]</span> (photos)</p>
                <p>{'                    '}├──→ <span className="text-green-400">[Expo Push]</span> (notifications)</p>
                <p>{'                    '}└──→ <span className="text-yellow-400">[Nodemailer]</span> (emails)</p>
              </div>
              <p className="text-xs text-gray-600 mt-3">Every app talks to the Backend. The Backend talks to everything else. No app ever talks directly to another app.</p>
            </div>
            <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
              <p className="text-xs text-gray-500 font-semibold p-4 border-b border-gray-800">⚙️ MODULE QUICK REFERENCE</p>
              <table className="w-full text-xs">
                <thead><tr className="border-b border-gray-800 bg-gray-800/30"><th className="text-left p-3 text-gray-500">Module</th><th className="text-left p-3 text-gray-500">Think of it as</th><th className="text-left p-3 text-gray-500 hidden sm:table-cell">Does what</th></tr></thead>
                <tbody className="divide-y divide-gray-800/50">
                  {[['🔐 Auth','Front door lock','Login, tokens, access control'],['🛡️ Middlewares','Security checkpoints','Validate token, check role, handle uploads'],['🚗 Vehicles','Car registry','Store car details, link to tasks'],['📋 Tasks','Job board','Assign, track, approve cleaning jobs'],['📍 Attendance','Punch clock','Record check-in and check-out'],['💰 Salary','Payroll','Calculate and email monthly pay'],['⚠️ Penalties','HR disciplinary','Deductions for poor work'],['⭐ Incentives','Bonus system','Rewards for good performance'],['💬 Feedback','Customer reviews','Star ratings per cleaning job']].map(([mod, think, does]) => (
                    <tr key={mod} className="hover:bg-gray-800/30"><td className="p-3">{mod}</td><td className="p-3 text-gray-400">{think}</td><td className="p-3 text-gray-500 hidden sm:table-cell">{does}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 space-y-2">
              <p className="text-xs text-gray-500 font-semibold mb-1">🛠️ KEY TECH — EXPLAINED SIMPLY</p>
              {[['🔑','JWT Token','A secure string the server gives you after login. You send it with every request to prove who you are. Expires after a set time for security.'],['📸','AWS S3','Amazon\'s file storage. Photos live here, not in the database. DB only stores the URL. Keeps the database fast and lightweight.'],['🔔','Expo Push Notifications','Service that sends phone notifications to React Native apps. Makes the worker\'s phone buzz when a task is assigned.'],['📧','Nodemailer','A Node.js library that sends emails from code. Used for monthly salary reports and password resets.'],['🗄️','PostgreSQL on Neon','A relational database like a structured spreadsheet for apps. Neon hosts it in the cloud — no need to set up your own server.']].map(([icon, name, desc]) => (
                <div key={name} className="flex gap-3 p-3 bg-gray-800/40 rounded-lg">
                  <span className="text-sm">{icon}</span>
                  <p className="text-xs text-gray-400 leading-relaxed"><strong className="text-white">{name} — </strong>{desc}</p>
                </div>
              ))}
            </div>
            <div className="flex justify-start"><button onClick={() => setTab('workflows')} className="text-xs bg-gray-800 hover:bg-gray-700 text-white px-4 py-2 rounded-lg">← Back</button></div>
          </>
        )}

      </div>
    </div>
  );
}