import React from 'react';
import Link from 'next/link';
import {
  Database,
  Calendar,
  Kanban,
  UserCheck,
  UploadCloud,
  Award,
  Layers,
  Shield,
  History,
  Terminal,
  Lock,
  Users,
  Palette,
  Bell,
  Settings,
  ListPlus,
  Sliders,
  Trophy,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Code,
  FileText,
  Key,
  ShieldAlert,
  ExternalLink,
  UserCog,
  CheckCircle,
  HelpCircle,
  BookOpen,
  FolderOpen,
  LayoutDashboard,
} from 'lucide-react';

export interface DocChapter {
  id: string;
  number: string;
  title: string;
  shortTitle: string;
  readTime: string;
  category: 'admin' | 'dev';
  icon: React.ComponentType<{ className?: string }>;
  tags: string[];
  summary: string;
  sections: Array<{
    id: string;
    title: string;
    adminActionUrl?: string;
    adminActionLabel?: string;
    content: React.ReactNode;
  }>;
}

/**
 * Interactive button to navigate directly to an admin panel route from inside the documentation.
 */
export function AdminPageButton({
  href,
  label,
}: {
  href: string;
  label: string;
}) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-primary/15 text-primary hover:bg-primary hover:text-primary-foreground border border-primary/30 transition-all shadow-xs group"
    >
      <span>{label}</span>
      <ExternalLink className="h-3 w-3 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
    </Link>
  );
}

/* =========================================================================
   1. ADMIN OPERATIONS GUIDE (لغير المطورين - إدارة المسابقة بسهولة)
========================================================================= */

export const ADMIN_OPS_CHAPTERS: DocChapter[] = [
  {
    id: 'admin-ch01-overview',
    number: 'ADM 01',
    title: 'Executive Overview & Daily Operations',
    shortTitle: 'Executive Overview',
    readTime: '4 min read',
    category: 'admin',
    icon: LayoutDashboard,
    tags: ['Dashboard', 'Operations', 'Metrics', 'Editions'],
    summary:
      'Understanding the platform dashboard, monitoring registration numbers, tracking confirmed teams, and switching between active and past competition editions.',
    sections: [
      {
        id: 'adm-metrics-summary',
        title: '1.1 Platform Dashboard & Real-Time Statistics',
        adminActionUrl: '/admin',
        adminActionLabel: 'Open Executive Dashboard',
        content: (
          <div className="space-y-3 text-xs leading-relaxed text-slate-300">
            <p>
              The Executive Dashboard provides an immediate overview of your competition status:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li><strong className="text-white">Confirmed vs Capacity:</strong> Shows the number of confirmed teams versus the maximum capacity (<code className="font-mono text-primary">max_teams</code>).</li>
              <li><strong className="text-white">Total Participants:</strong> Live count of all team leaders and team members registered across all rosters.</li>
              <li><strong className="text-white">Submission Progress:</strong> Percentage of teams that have successfully uploaded deliverables before the deadline.</li>
            </ul>
            <div className="pt-2">
              <AdminPageButton href="/admin" label="Open Executive Dashboard" />
            </div>
          </div>
        ),
      },
      {
        id: 'adm-switching-editions',
        title: '1.2 Managing Multiple Competition Editions',
        adminActionUrl: '/admin/competition/general',
        adminActionLabel: 'General Configuration',
        content: (
          <div className="space-y-3 text-xs leading-relaxed text-slate-300">
            <p>
              You can run multiple competitions or consecutive annual editions on the same platform:
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li>Use the <strong className="text-white">Edition Switcher dropdown</strong> at the top of the admin sidebar to jump between different editions.</li>
              <li>When creating a new edition, you can automatically archive previous editions and seed fresh settings.</li>
            </ul>
            <div className="pt-2">
              <AdminPageButton href="/admin/competition/general" label="Open Edition Manager" />
            </div>
          </div>
        ),
      },
    ],
  },
  {
    id: 'admin-ch02-registrations',
    number: 'ADM 02',
    title: 'Team Registrations Queue & Approval Workflow',
    shortTitle: 'Registrations Queue',
    readTime: '5 min read',
    category: 'admin',
    icon: UserCheck,
    tags: ['Registrations', 'Approvals', 'Verification', 'Capacity'],
    summary:
      'How to inspect new student signups, confirm eligible teams, reject invalid applications, and manage registration limits.',
    sections: [
      {
        id: 'adm-review-signups',
        title: '2.1 Reviewing and Confirming Teams',
        adminActionUrl: '/admin/registrations',
        adminActionLabel: 'Open Registrations Queue',
        content: (
          <div className="space-y-3 text-xs leading-relaxed text-slate-300">
            <p>
              When candidates sign up via the public registration page, their teams are listed in the <strong className="text-white">Registrations Queue</strong> with a pending status:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>Inspect the leader&apos;s full name, university email, and chosen team name.</li>
              <li>Click <strong className="text-emerald-400">[Confirm]</strong> to validate the team. Confirmed teams gain full access to submit project deliverables.</li>
              <li>Click <strong className="text-rose-400">[Reject]</strong> if the team does not fulfill university eligibility rules.</li>
            </ul>
            <div className="pt-2">
              <AdminPageButton href="/admin/registrations" label="Go to Registrations Queue" />
            </div>
          </div>
        ),
      },
      {
        id: 'adm-registration-capacity',
        title: '2.2 Setting Deadlines and Team Limits',
        adminActionUrl: '/admin/competition/schedule',
        adminActionLabel: 'Edit Schedule & Deadlines',
        content: (
          <div className="space-y-3 text-xs leading-relaxed text-slate-300">
            <p>
              You control registration availability without touching code:
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li><strong className="text-white">Status Toggle:</strong> Switch between <code className="font-mono text-emerald-400">Open</code>, <code className="font-mono text-rose-400">Closed</code>, or <code className="font-mono text-amber-400">Scheduled</code>.</li>
              <li><strong className="text-white">Hard Deadline:</strong> Specify the exact date, hour, and minute when signups lock down automatically.</li>
              <li><strong className="text-white">Max Capacity:</strong> When confirmed teams reach your target capacity, the system automatically closes registration.</li>
            </ul>
            <div className="pt-2">
              <AdminPageButton href="/admin/competition/schedule" label="Configure Deadlines & Capacity" />
            </div>
          </div>
        ),
      },
    ],
  },
  {
    id: 'admin-ch03-team-board',
    number: 'ADM 03',
    title: 'Interactive Team Board & Roster Management',
    shortTitle: 'Team Board & Rosters',
    readTime: '6 min read',
    category: 'admin',
    icon: Kanban,
    tags: ['Drag and Drop', 'Team Board', 'Rosters', 'Rebalancing'],
    summary:
      'Organize team rosters effortlessly using visual Drag & Drop, understand team capacity safeguards, and learn why leaders are locked.',
    sections: [
      {
        id: 'adm-drag-drop',
        title: '3.1 Visual Drag & Drop Rebalancing',
        adminActionUrl: '/admin/teams',
        adminActionLabel: 'Open Team Board',
        content: (
          <div className="space-y-3 text-xs leading-relaxed text-slate-300">
            <p>
              The Team Board allows you to visually view every team as a vertical column:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>Grab any member card and drag it to another team column to rebalance rosters.</li>
              <li>If the target team is full, the board turns red and prevents the drop.</li>
              <li>You can also click the accessible <strong className="text-white">[Move]</strong> button on any member to pick a target team from a dropdown menu.</li>
            </ul>
            <div className="pt-2">
              <AdminPageButton href="/admin/teams" label="Open Team Board (DND)" />
            </div>
          </div>
        ),
      },
      {
        id: 'adm-leader-rules',
        title: '3.2 Why Team Leaders Cannot Be Moved',
        adminActionUrl: '/admin/members',
        adminActionLabel: 'Roster Directory',
        content: (
          <div className="space-y-3 text-xs leading-relaxed text-slate-300">
            <div className="p-3 rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-300 space-y-1">
              <span className="font-bold flex items-center gap-1.5">
                <AlertTriangle className="h-4 w-4" />
                <span>Permanent Team Leader Rule:</span>
              </span>
              <p>
                Every team leader is permanently attached to their team. Their cards have drag handles disabled because their authentication account owns the team. Additional teammates can be freely moved or edited.
              </p>
            </div>
            <div className="pt-2">
              <AdminPageButton href="/admin/members" label="View Roster Directory" />
            </div>
          </div>
        ),
      },
    ],
  },
  {
    id: 'admin-ch04-cms',
    number: 'ADM 04',
    title: 'Landing Page CMS, Guidelines & Announcements',
    shortTitle: 'Landing CMS & Rules',
    readTime: '6 min read',
    category: 'admin',
    icon: Layers,
    tags: ['CMS', 'Landing Page', 'Announcements', 'Rules'],
    summary:
      'Customize website text, hero banners, countdown timers, prize lists, FAQs, and publish urgent announcements directly to participants.',
    sections: [
      {
        id: 'adm-cms-sections',
        title: '4.1 7-Tab Landing Page Editor',
        adminActionUrl: '/admin/cms/landing',
        adminActionLabel: 'Open Landing CMS',
        content: (
          <div className="space-y-3 text-xs leading-relaxed text-slate-300">
            <p>
              You can modify all public homepage content across 7 easy tabs:
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li><strong className="text-white">Hero Banner:</strong> Competition title, subtitle, CTA buttons, and registration badge.</li>
              <li><strong className="text-white">Highlights Bar:</strong> 4 key statistics (prize money, team capacity, participants).</li>
              <li><strong className="text-white">Mission:</strong> Background description and objectives of the competition.</li>
              <li><strong className="text-white">Features:</strong> 3 to 6 highlight cards showcasing hackathon advantages.</li>
              <li><strong className="text-white">Timeline:</strong> Scheduled phases (Kickoff, Mentorship, Submission, Awards).</li>
              <li><strong className="text-white">Rules:</strong> Fast guidelines displayed to visitors.</li>
              <li><strong className="text-white">Footer:</strong> University credits, copyright disclosures, and social links.</li>
            </ul>
            <div className="pt-2">
              <AdminPageButton href="/admin/cms/landing" label="Customize Landing Page" />
            </div>
          </div>
        ),
      },
      {
        id: 'adm-broadcast-announcements',
        title: '4.2 Publishing Live Announcements',
        adminActionUrl: '/admin/cms/announcements',
        adminActionLabel: 'Announcements Manager',
        content: (
          <div className="space-y-3 text-xs leading-relaxed text-slate-300">
            <p>
              Need to notify all participants about a schedule change or workshop link?
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li>Create announcements with titles and rich formatted descriptions.</li>
              <li>Announcements immediately appear on the public portal and participant dashboards.</li>
            </ul>
            <div className="pt-2">
              <AdminPageButton href="/admin/cms/announcements" label="Manage Announcements" />
            </div>
          </div>
        ),
      },
    ],
  },
  {
    id: 'admin-ch05-committee',
    number: 'ADM 05',
    title: 'Organizing Committee & Markdown CV Engine',
    shortTitle: 'Organizing Committee',
    readTime: '5 min read',
    category: 'admin',
    icon: Users,
    tags: ['Committee', 'Organizers', 'Markdown CV', 'Profiles'],
    summary:
      'Manage organizers, upload photos, provide LinkedIn/GitHub links, and format rich Markdown CVs displayed in modern modal popups.',
    sections: [
      {
        id: 'adm-committee-management',
        title: '5.1 Managing Committee Members',
        adminActionUrl: '/admin/cms/committee',
        adminActionLabel: 'Organizing Committee Manager',
        content: (
          <div className="space-y-3 text-xs leading-relaxed text-slate-300">
            <p>
              Highlight the professors, engineers, and student leaders running the event:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>Add member photo, full name, role title (e.g. Lead Organizer, Technical Director).</li>
              <li>Provide social links (LinkedIn, GitHub).</li>
              <li><strong className="text-white">Interactive Markdown CV:</strong> Write or paste a detailed CV using Markdown headings, bullet points, and experience. On the public website, clicking a card opens an elegant modal rendering the CV.</li>
            </ul>
            <div className="pt-2">
              <AdminPageButton href="/admin/cms/committee" label="Open Committee Editor" />
            </div>
          </div>
        ),
      },
    ],
  },
  {
    id: 'admin-ch06-scoring',
    number: 'ADM 06',
    title: 'Deliverables, Scoring Matrix & Leaderboard',
    shortTitle: 'Evaluation & Podium',
    readTime: '6 min read',
    category: 'admin',
    icon: Award,
    tags: ['Submissions', 'Evaluation', 'Judges', 'Podium'],
    summary:
      'Review uploaded deliverables, configure weighted criteria, record judge evaluations, and publish the official podium rankings.',
    sections: [
      {
        id: 'adm-submissions-inspection',
        title: '6.1 Inspecting Team Deliverables',
        adminActionUrl: '/admin/submissions',
        adminActionLabel: 'Submissions Viewer',
        content: (
          <div className="space-y-3 text-xs leading-relaxed text-slate-300">
            <p>
              Inspect all deliverables uploaded by teams:
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li>Direct links to team GitHub repositories.</li>
              <li>Markdown (.md) architecture documentation files.</li>
              <li>Dynamic submission fields (e.g. Demo Video URL, Slide Deck).</li>
            </ul>
            <div className="pt-2">
              <AdminPageButton href="/admin/submissions" label="View Deliverable Submissions" />
            </div>
          </div>
        ),
      },
      {
        id: 'adm-scoring-matrix',
        title: '6.2 Scoring & Publishing the Leaderboard',
        adminActionUrl: '/admin/scores',
        adminActionLabel: 'Evaluation Matrix',
        content: (
          <div className="space-y-3 text-xs leading-relaxed text-slate-300">
            <p>
              The Evaluation Matrix automates score aggregation:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>Configure criteria weights (e.g. Innovation 30%, Code Quality 40%, Presentation 30%).</li>
              <li>Input scores per team in the Evaluation Matrix.</li>
              <li>Keep scores private until the closing ceremony, then click <strong className="text-white">[Publish Leaderboard]</strong> to reveal the podium.</li>
            </ul>
            <div className="pt-2 flex flex-wrap gap-2">
              <AdminPageButton href="/admin/scores/criteria" label="Set Scoring Criteria" />
              <AdminPageButton href="/admin/scores" label="Open Evaluation Matrix" />
              <AdminPageButton href="/admin/leaderboard" label="Leaderboard Settings" />
            </div>
          </div>
        ),
      },
      {
        id: 'adm-judges-and-reviews',
        title: '6.3 Review Modes, Judge Claiming & Consensus Locking',
        adminActionUrl: '/admin/judges',
        adminActionLabel: 'Review Workflow Engine',
        content: (
          <div className="space-y-3 text-xs leading-relaxed text-slate-300">
            <p>
              The platform provides a flexible, multi-paradigm review engine tailored for competitive hackathons and academic challenges:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong className="text-white">Consensus Quota (quota_consensus):</strong> Requires <em>N</em> distinct evaluations per team. Final score is computed automatically from the consensus average.
              </li>
              <li>
                <strong className="text-white">Exclusive Claim (exclusive_claim):</strong> Projects are locked exclusively by one evaluator at a time, preventing duplicate grading. Locks auto-expire after a configurable timeout (e.g. 60 minutes) if left unfinished.
              </li>
              <li>
                <strong className="text-white">Open Evaluation (open_review):</strong> Open scoring where any judge can review any team without claiming restrictions.
              </li>
              <li>
                <strong className="text-white">Blind Reviewing:</strong> Anonymizes team names and university identities to guarantee unbiased scoring.
              </li>
              <li>
                <strong className="text-white">Judge Accounts:</strong> Direct referee provisioning from the admin dashboard with dedicated access to the <code className="text-emerald-400 font-mono">/judge</code> portal.
              </li>
            </ul>
            <div className="pt-2 flex flex-wrap gap-2">
              <AdminPageButton href="/admin/judges" label="Configure Review Rules & Judges" />
              <AdminPageButton href="/judge" label="Open Judge Portal (/judge)" />
            </div>
          </div>
        ),
      },
    ],
  },
  {
    id: 'admin-ch07-settings',
    number: 'ADM 07',
    title: 'Security, Themes & Platform Controls',
    shortTitle: 'Security & Branding',
    readTime: '5 min read',
    category: 'admin',
    icon: Shield,
    tags: ['Security', 'Branding', 'CAPTCHA', 'Feature Flags'],
    summary:
      'Enable bot protection with Cloudflare Turnstile, customize branding colors and logos, and review the immutable audit trail.',
    sections: [
      {
        id: 'adm-branding-themes',
        title: '7.1 Live Theming & Brand Customization',
        adminActionUrl: '/admin/cms/branding',
        adminActionLabel: 'Branding & Themes',
        content: (
          <div className="space-y-3 text-xs leading-relaxed text-slate-300">
            <p>
              Change the look and feel of the competition in real time:
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li>Select primary brand colors using the color picker. Changes take effect instantly without restarting the site.</li>
              <li>Upload official competition logo and favicon.</li>
            </ul>
            <div className="pt-2">
              <AdminPageButton href="/admin/cms/branding" label="Open Brand Customizer" />
            </div>
          </div>
        ),
      },
      {
        id: 'adm-audit-logs',
        title: '7.2 Compliance & Activity Audit Trail',
        adminActionUrl: '/admin/security/audit-logs',
        adminActionLabel: 'Immutable Audit Logs',
        content: (
          <div className="space-y-3 text-xs leading-relaxed text-slate-300">
            <p>
              The platform records an immutable chronological history of all operations:
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li>Filter movements by Administrator, Team Leader, or System.</li>
              <li>Click <strong className="text-white">[Export (.md)]</strong> to download an official audit report.</li>
              <li>Safely purge historical logs with administrative confirmation.</li>
            </ul>
            <div className="pt-2">
              <AdminPageButton href="/admin/security/audit-logs" label="Inspect Audit Logs" />
            </div>
          </div>
        ),
      },
    ],
  },
];

/* =========================================================================
   2. DEVELOPER & TECHNICAL ARCHITECTURE GUIDE (للمطورين - الهندسة البرمجية)
========================================================================= */

export const DEV_TECH_CHAPTERS: DocChapter[] = [
  {
    id: 'dev-ch01-architecture',
    number: 'DEV 01',
    title: 'Relational Schema & Multi-Tenancy Architecture',
    shortTitle: 'Schema & Multi-Tenancy',
    readTime: '8 min read',
    category: 'dev',
    icon: Database,
    tags: ['PostgreSQL', 'Multi-Tenancy', 'RLS', 'Foreign Keys'],
    summary:
      '18 PostgreSQL tables directory, foreign key cascades, tenant partitioning via competition_id, and Row Level Security isolation.',
    sections: [
      {
        id: 'dev-tables-directory',
        title: '1.1 The Relational Schema Directory (18 Core Tables)',
        adminActionUrl: '/admin/security/audit-logs',
        adminActionLabel: 'Audit Logs Console',
        content: (
          <div className="space-y-4 text-xs leading-relaxed text-slate-300">
            <p>
              The Competition Platform is engineered on PostgreSQL (via Supabase) with strict multi-tenancy partitioning. Every entity belongs to a designated <code className="font-mono text-primary font-bold">competition_id</code> tenant, ensuring total isolation between editions, seasons, or hackathons.
            </p>
            <div className="overflow-x-auto rounded-lg border border-slate-800 bg-slate-900/80">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-800/60 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                  <tr>
                    <th className="py-2.5 px-3">Table Name</th>
                    <th className="py-2.5 px-3">Primary Key</th>
                    <th className="py-2.5 px-3">Key Foreign Keys</th>
                    <th className="py-2.5 px-3">Tenant Boundary</th>
                    <th className="py-2.5 px-3">Action Link</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 font-mono text-[11px]">
                  <tr>
                    <td className="py-2 px-3 font-bold text-white">competitions</td>
                    <td className="py-2 px-3">id (uuid)</td>
                    <td className="py-2 px-3">-</td>
                    <td className="py-2 px-3 text-slate-400 font-sans">Root Tenant</td>
                    <td className="py-2 px-3 font-sans"><AdminPageButton href="/admin/competition/general" label="Config" /></td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 font-bold text-white">competition_roles</td>
                    <td className="py-2 px-3">id (uuid)</td>
                    <td className="py-2 px-3">competition_id, user_id</td>
                    <td className="py-2 px-3 text-slate-400 font-sans">Scoped RLS</td>
                    <td className="py-2 px-3 font-sans"><AdminPageButton href="/admin" label="Overview" /></td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 font-bold text-white">competition_settings</td>
                    <td className="py-2 px-3">competition_id</td>
                    <td className="py-2 px-3">competition_id (1:1)</td>
                    <td className="py-2 px-3 text-slate-400 font-sans">Scoped</td>
                    <td className="py-2 px-3 font-sans"><AdminPageButton href="/admin/competition/schedule" label="Deadlines" /></td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 font-bold text-white">teams</td>
                    <td className="py-2 px-3">id (uuid)</td>
                    <td className="py-2 px-3">competition_id, leader_id</td>
                    <td className="py-2 px-3 text-slate-400 font-sans">Scoped</td>
                    <td className="py-2 px-3 font-sans"><AdminPageButton href="/admin/teams" label="Teams Board" /></td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 font-bold text-white">team_members</td>
                    <td className="py-2 px-3">id (uuid)</td>
                    <td className="py-2 px-3">team_id</td>
                    <td className="py-2 px-3 text-slate-400 font-sans">Via team</td>
                    <td className="py-2 px-3 font-sans"><AdminPageButton href="/admin/members" label="Roster" /></td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 font-bold text-white">submissions</td>
                    <td className="py-2 px-3">id (uuid)</td>
                    <td className="py-2 px-3">team_id, competition_id</td>
                    <td className="py-2 px-3 text-slate-400 font-sans">Scoped</td>
                    <td className="py-2 px-3 font-sans"><AdminPageButton href="/admin/submissions" label="Submissions" /></td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 font-bold text-white">criteria</td>
                    <td className="py-2 px-3">id (uuid)</td>
                    <td className="py-2 px-3">competition_id</td>
                    <td className="py-2 px-3 text-slate-400 font-sans">Scoped</td>
                    <td className="py-2 px-3 font-sans"><AdminPageButton href="/admin/scores/criteria" label="Criteria" /></td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 font-bold text-white">scores</td>
                    <td className="py-2 px-3">id (uuid)</td>
                    <td className="py-2 px-3">competition_id, team_id, criteria_id</td>
                    <td className="py-2 px-3 text-slate-400 font-sans">Scoped</td>
                    <td className="py-2 px-3 font-sans"><AdminPageButton href="/admin/scores" label="Scores" /></td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 font-bold text-white">evaluation_assignments</td>
                    <td className="py-2 px-3">id (uuid)</td>
                    <td className="py-2 px-3">competition_id, team_id, judge_id</td>
                    <td className="py-2 px-3 text-slate-400 font-sans">Scoped (Locks & Quotas)</td>
                    <td className="py-2 px-3 font-sans"><AdminPageButton href="/admin/judges" label="Judges & Reviews" /></td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 font-bold text-white">cms_pages</td>
                    <td className="py-2 px-3">id (uuid)</td>
                    <td className="py-2 px-3">competition_id</td>
                    <td className="py-2 px-3 text-slate-400 font-sans">Scoped</td>
                    <td className="py-2 px-3 font-sans"><AdminPageButton href="/admin/cms/landing" label="Landing" /></td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 font-bold text-white">organizing_members</td>
                    <td className="py-2 px-3">id (uuid)</td>
                    <td className="py-2 px-3">competition_id</td>
                    <td className="py-2 px-3 text-slate-400 font-sans">Scoped</td>
                    <td className="py-2 px-3 font-sans"><AdminPageButton href="/admin/cms/committee" label="Committee" /></td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 font-bold text-white">audit_logs</td>
                    <td className="py-2 px-3">id (uuid)</td>
                    <td className="py-2 px-3">competition_id</td>
                    <td className="py-2 px-3 text-slate-400 font-sans">Scoped</td>
                    <td className="py-2 px-3 font-sans"><AdminPageButton href="/admin/security/audit-logs" label="Audit Logs" /></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        ),
      },
    ],
  },
  {
    id: 'dev-ch02-concurrency',
    number: 'DEV 02',
    title: 'Drag & Drop Concurrency & Row Locking Engine',
    shortTitle: 'DND Concurrency & Locks',
    readTime: '7 min read',
    category: 'dev',
    icon: Kanban,
    tags: ['PostgreSQL', 'Locks', 'Deadlock', 'FOR UPDATE', 'RPC'],
    summary:
      'Mechanics of fn_move_team_member, deadlock prevention via sorted row locks, and table-level capacity triggers.',
    sections: [
      {
        id: 'dev-deadlock-algorithm',
        title: '2.1 Deadlock Prevention Algorithm (ORDER BY id ASC FOR UPDATE)',
        adminActionUrl: '/admin/teams',
        adminActionLabel: 'Open Team Board',
        content: (
          <div className="space-y-3 text-xs leading-relaxed text-slate-300">
            <p>
              When concurrent administrators perform roster drag-and-drop operations between pairs of teams, circular wait deadlocks can occur unless lock acquisition order is guaranteed.
            </p>
            <div className="p-3.5 rounded-lg border border-slate-800 bg-slate-900 font-mono text-[11px] text-primary whitespace-pre-wrap">
{`-- Acquire deterministic locks on both teams in ascending ID order
PERFORM id 
FROM teams 
WHERE id IN (p_source_team_id, p_dest_team_id)
ORDER BY id ASC
FOR UPDATE;`}
            </div>
            <p>
              This guarantees that concurrent transactions always lock resources in the identical order, provably eliminating circular wait conditions at the database engine level.
            </p>
            <div className="pt-2">
              <AdminPageButton href="/admin/teams" label="Test Live Team Board" />
            </div>
          </div>
        ),
      },
    ],
  },
  {
    id: 'dev-ch03-leader-invariant',
    number: 'DEV 03',
    title: 'Team Provisioning & Permanent Leader Invariant',
    shortTitle: 'Leader Invariant & Auth',
    readTime: '8 min read',
    category: 'dev',
    icon: Lock,
    tags: ['Auth', 'Compensation', 'Immutability', 'Triggers'],
    summary:
      'Multi-step transactional compensation signup protocol, uq_team_single_leader, tr_guard_team_leader, and anti-tampering guards.',
    sections: [
      {
        id: 'dev-permanent-leader-invariants',
        title: '3.1 Database Invariants & Guard Triggers',
        adminActionUrl: '/admin/members',
        adminActionLabel: 'Inspect Members Directory',
        content: (
          <div className="space-y-3 text-xs leading-relaxed text-slate-300">
            <ul className="list-disc pl-5 space-y-1.5">
              <li><strong className="text-white">Partial Unique Index:</strong> <code className="font-mono text-primary">CREATE UNIQUE INDEX uq_team_single_leader ON team_members(team_id) WHERE is_leader = TRUE;</code></li>
              <li><strong className="text-white">Leader Guard Trigger:</strong> <code className="font-mono text-primary">tr_guard_team_leader</code> rejects any UPDATE altering <code className="font-mono text-primary">is_leader</code> or <code className="font-mono text-primary">team_id</code> on a leader, and completely blocks DELETE.</li>
              <li><strong className="text-white">Anti-Tampering Trigger:</strong> <code className="font-mono text-primary">tr_guard_team_immutability</code> ensures regular users cannot manipulate <code className="font-mono text-primary">teams.status</code> or <code className="font-mono text-primary">teams.leader_id</code> via direct REST endpoints.</li>
            </ul>
            <div className="pt-2">
              <AdminPageButton href="/admin/members" label="View Roster Directory" />
            </div>
          </div>
        ),
      },
    ],
  },
  {
    id: 'dev-ch04-deliverables-storage',
    number: 'DEV 04',
    title: 'Project Deliverables Engine & Storage Hardening',
    shortTitle: 'Deliverables & Storage',
    readTime: '6 min read',
    category: 'dev',
    icon: UploadCloud,
    tags: ['Storage', 'GitHub RegEx', 'Submissions', 'RLS'],
    summary:
      'GitHub repository RegEx validation, Markdown (.md) upload protocols, Supabase private storage policies, and dynamic custom fields.',
    sections: [
      {
        id: 'dev-storage-policies',
        title: '4.1 Private Storage Bucket Policies',
        adminActionUrl: '/admin/submissions',
        adminActionLabel: 'Submissions Viewer',
        content: (
          <div className="space-y-3 text-xs leading-relaxed text-slate-300">
            <p>
              Deliverables are stored in the private <code className="font-mono text-primary font-bold">submissions</code> Supabase Storage bucket under partition <code className="font-mono text-white">submissions/&lt;team_id&gt;/*</code>.
            </p>
            <p>
              Storage RLS policies verify that the authenticated user is the verified leader of the specified <code className="font-mono text-primary">team_id</code> before allowing file uploads or reads. Direct public access is denied; admins view deliverables through signed URLs.
            </p>
            <div className="pt-2">
              <AdminPageButton href="/admin/submissions" label="Inspect Submissions Viewer" />
            </div>
          </div>
        ),
      },
    ],
  },
  {
    id: 'dev-ch05-security-defense',
    number: 'DEV 05',
    title: 'Security Architecture, Bot Defense & Rate Limiting',
    shortTitle: 'Security & Bot Defense',
    readTime: '7 min read',
    category: 'dev',
    icon: ShieldAlert,
    tags: ['Cloudflare Turnstile', 'Rate Limiting', 'Sanitization', 'XSS'],
    summary:
      'Cloudflare Turnstile CAPTCHA bot mitigation, in-memory sliding window rate limits, SVG sanitization, and RLS audit.',
    sections: [
      {
        id: 'dev-rate-limiters',
        title: '5.1 Rate Limiting & Bot Defense Configurations',
        adminActionUrl: '/admin/security/captcha',
        adminActionLabel: 'CAPTCHA Settings',
        content: (
          <div className="space-y-3 text-xs leading-relaxed text-slate-300">
            <p>
              Memory-safe sliding window rate limiters protect all sensitive endpoints:
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li><strong className="text-white">Registration:</strong> 5 attempts / 10 minutes / IP.</li>
              <li><strong className="text-white">Login:</strong> 10 attempts / 15 minutes / IP.</li>
              <li><strong className="text-white">Submission:</strong> 20 updates / 60 minutes / team/IP.</li>
              <li><strong className="text-white">SVG Sanitization:</strong> Strips scripts, event handlers, and dangerous foreign objects.</li>
            </ul>
            <div className="pt-2">
              <AdminPageButton href="/admin/security/captcha" label="Configure CAPTCHA Protection" />
            </div>
          </div>
        ),
      },
    ],
  },
  {
    id: 'dev-ch06-audit-trail',
    number: 'DEV 06',
    title: 'Immutable Audit Logs & Activity Tracing',
    shortTitle: 'Audit Logs & Purge',
    readTime: '6 min read',
    category: 'dev',
    icon: History,
    tags: ['Audit Logs', 'Compliance', 'Export .md', 'Purging'],
    summary:
      'Complete trace of all administrative and team leader actions, actor identification, Markdown export, and compliance purge.',
    sections: [
      {
        id: 'dev-audit-ledger',
        title: '6.1 Action Ledger & Compliance Export',
        adminActionUrl: '/admin/security/audit-logs',
        adminActionLabel: 'Audit Logs Console',
        content: (
          <div className="space-y-3 text-xs leading-relaxed text-slate-300">
            <p>
              Audit records capture <code className="font-mono text-primary font-bold">actor_id</code> (strictly derived from <code className="font-mono text-white">auth.uid()</code>), action tag, entity, entity ID, old state, new mutated state, and timestamp.
            </p>
            <div className="pt-2">
              <AdminPageButton href="/admin/security/audit-logs" label="Open Audit Logs Console" />
            </div>
          </div>
        ),
      },
    ],
  },
  {
    id: 'dev-ch07-action-matrix',
    number: 'DEV 07',
    title: 'Master UI Button, Route & Server Action Reference Matrix',
    shortTitle: 'Button & Route Matrix',
    readTime: '9 min read',
    category: 'dev',
    icon: Terminal,
    tags: ['Directory', 'Buttons', 'Server Actions', 'RPCs', 'Matrix'],
    summary:
      'Master directory of all admin pages, interactive buttons, Server Actions, target RPCs, and database tables affected.',
    sections: [
      {
        id: 'dev-matrix-table',
        title: '7.1 Complete Reference Directory',
        content: (
          <div className="space-y-4 text-xs leading-relaxed text-slate-300">
            <p>
              Directly launch any tool in the admin suite using the action buttons in the rightmost column:
            </p>
            <div className="overflow-x-auto rounded-lg border border-slate-800 bg-slate-900/80">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-800/60 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                  <tr>
                    <th className="py-2.5 px-3">Page Route</th>
                    <th className="py-2.5 px-3">Button / Control</th>
                    <th className="py-2.5 px-3">Server Action / RPC</th>
                    <th className="py-2.5 px-3">Database Mutation</th>
                    <th className="py-2.5 px-3">Launch Link</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 font-mono text-[11px]">
                  <tr>
                    <td className="py-2 px-3 text-white font-semibold">/admin/teams</td>
                    <td className="py-2 px-3 font-sans">Drag & Drop Card / [Move]</td>
                    <td className="py-2 px-3 text-primary">fn_move_team_member</td>
                    <td className="py-2 px-3 font-sans text-xs">UPDATE team_members</td>
                    <td className="py-2 px-3 font-sans"><AdminPageButton href="/admin/teams" label="Open Board" /></td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 text-white font-semibold">/admin/registrations</td>
                    <td className="py-2 px-3 font-sans">[Confirm / Reject]</td>
                    <td className="py-2 px-3 text-primary">confirmTeamAction</td>
                    <td className="py-2 px-3 font-sans text-xs">UPDATE teams.status</td>
                    <td className="py-2 px-3 font-sans"><AdminPageButton href="/admin/registrations" label="Open Queue" /></td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 text-white font-semibold">/admin/cms/landing</td>
                    <td className="py-2 px-3 font-sans">[Save Changes]</td>
                    <td className="py-2 px-3 text-primary">updateCmsPageAction</td>
                    <td className="py-2 px-3 font-sans text-xs">UPSERT cms_pages</td>
                    <td className="py-2 px-3 font-sans"><AdminPageButton href="/admin/cms/landing" label="Open CMS" /></td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 text-white font-semibold">/admin/cms/committee</td>
                    <td className="py-2 px-3 font-sans">[Save Organizer]</td>
                    <td className="py-2 px-3 text-primary">upsertOrganizerAction</td>
                    <td className="py-2 px-3 font-sans text-xs">UPSERT organizing_members</td>
                    <td className="py-2 px-3 font-sans"><AdminPageButton href="/admin/cms/committee" label="Open Team" /></td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 text-white font-semibold">/admin/competition/general</td>
                    <td className="py-2 px-3 font-sans">[Create Edition]</td>
                    <td className="py-2 px-3 text-primary">createCompetitionAction</td>
                    <td className="py-2 px-3 font-sans text-xs">INSERT competitions + seed</td>
                    <td className="py-2 px-3 font-sans"><AdminPageButton href="/admin/competition/general" label="Open Config" /></td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 text-white font-semibold">/admin/scores</td>
                    <td className="py-2 px-3 font-sans">[Save Scores]</td>
                    <td className="py-2 px-3 text-primary">submitScoreAction</td>
                    <td className="py-2 px-3 font-sans text-xs">UPSERT scores</td>
                    <td className="py-2 px-3 font-sans"><AdminPageButton href="/admin/scores" label="Open Matrix" /></td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 text-white font-semibold">/admin/security/audit-logs</td>
                    <td className="py-2 px-3 font-sans">[Export (.md)]</td>
                    <td className="py-2 px-3 text-primary">Client Markdown Blob</td>
                    <td className="py-2 px-3 font-sans text-xs">Browser download generation</td>
                    <td className="py-2 px-3 font-sans"><AdminPageButton href="/admin/security/audit-logs" label="Audit Logs" /></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        ),
      },
    ],
  },
];
