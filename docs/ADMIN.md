# ⚙️ Administrator & Operator Manual

> Complete operational manual for hackathon coordinators, university staff, and competition administrators.

---

## 1. Accessing the Admin Console

Navigate to `/admin` in your web browser. You must be authenticated with an account assigned the `'admin'` role for the active competition.

If you are not an administrator, the platform will redirect you to the public homepage or sign-in portal.

---

## 2. Core Operations

### 2.1 Drag-and-Drop Team Board (`/admin/teams`)

The Team Board provides a kanban-style visual interface for managing competition participants:

- **Columns**: Teams are organized into columns, displaying current member counts against the maximum capacity (e.g. `4 / 5 members`).
- **Drag-and-Drop Transfers**: Drag a participant card from one team and drop it onto another team to execute an atomic server transfer.
- **Atomic Capacity Enforcement**: If the destination team has reached maximum capacity, the drop is rejected immediately with an informative notification (`"Team is full. Move rejected."`).
- **Accessible Fallback ("Move Member" Dialog)**: For keyboard navigation and mobile devices, click the **Move** button on any member card to open a modal dialog, select the target team from a dropdown, and confirm the transfer.
- **Team State Badges**: Teams indicate their status: `Confirmed`, `Pending Approval`, `Disabled`, or `Rejected`.

### 2.2 Registration Approval Queue (`/admin/registrations`)

When public registration is enabled, new team leaders register via `/register`. Their applications appear in the queue:

- **Confirm Team**: Approves the team, updates status to `confirmed`, and publishes them to the public teams directory (if enabled).
- **Reject Team**: Rejects the team with an optional administrative reason. The leader is notified upon login.
- **Reopen Application**: Re-evaluates previously rejected or disabled teams.

### 2.3 Roster Directory (`/admin/members`)

A global directory listing all participants across all teams:
- Instant search filter by participant name, email, or role title.
- Direct quick-transfer action to move any member to another team.
- Export roster details for event check-in and badges.

### 2.4 Project Deliverable Submissions (`/admin/submissions`)

Inspect submitted team deliverables before judging:
- Direct link to the team's GitHub repository.
- Embedded Markdown documentation viewer for project architecture readmes.
- Inspection of custom form fields (e.g. video demo links, tech stack details).

---

## 3. Evaluation, Judging & Leaderboard

### 3.0 Judges & Flexible Review Workflows (`/admin/judges` & `/judge`)

Assign reviewers and choose the evaluation workflow that best matches your competition:
- **`quota_consensus`**: Up to `N` independent judges evaluate each team and scores are averaged.
- **`exclusive_claim`**: One judge atomically claims/locks a submission with a configurable expiry timeout.
- **`open_review`**: Any authorized judge can evaluate any submission freely.
- Optional **`blind_reviewing`** masks team names in the judge workspace to reduce bias.
- Judges log in via `/login` and are routed automatically to `/judge`.

### 3.1 Evaluation Criteria Configuration (`/admin/scores/criteria`)

Configure the weighted scoring framework:
1. Click **Create Criterion**.
2. Define:
   - **Name**: e.g., *Technical Execution*, *Innovation & Originality*, *Presentation*. Must be unique per competition.
   - **Weight**: Multiplier for the dimension (e.g. `2.0` for technical excellence, `1.0` for design).
   - **Max Score**: Maximum allowable points (e.g. `100`).
   - **Scoring Guide**: Qualitative guidelines for judges.
3. Save changes. Multipliers are automatically normalized in the final ranking algorithm.

### 3.2 Evaluation Matrix (`/admin/scores`)

Judges and administrators evaluate confirmed teams in an interactive matrix:
- **Matrix View**: Teams on rows, criteria on columns.
- **Score Dialog**: Click any cell to input a numeric score (`0` to `max_score`) and enter qualitative feedback notes.
- **Audit Logging**: Every evaluation records an atomic `SUBMIT_SCORE` or `UPDATE_SCORE` entry in the immutable audit log.

### 3.3 Leaderboard Configuration (`/admin/leaderboard`)

Customize how competition results are displayed to the public:

- **Winner Count Selector**:
  - `1 Champion`: Prominent single gold champion pedestal.
  - `Top 3 Classic`: Classic Olympic 3-tiered podium (🥇 1st Gold, 🥈 2nd Silver, 🥉 3rd Bronze).
  - `Top 5 Finalists`: Top 3 podium plus celebratory laurel cards for 4th and 5th place.
  - `Custom Count`: Define custom number of recognized laureates (e.g. Top 10).
- **Public Visibility Controls**:
  - `Leaderboard Master Switch`: Enable or disable the public `/leaderboard` page.
  - `Display Numerical Scores`: When off, scores are sanitized server-side so raw points never leak to public visitors.
  - `Display Numerical Ranks`: Toggle `#1`, `#2` badges.
  - `Display Team Member Rosters`: Toggle participant names on the public board.

---

## 4. Content Management System (CMS)

### 4.1 Branding & Visual Themes (`/admin/cms/branding`)
- Configure primary, secondary, and accent colors using HSL values.
- Upload light, dark, and SVG logo files. SVG logos are automatically sanitized to strip any malicious scripts or embedded tags.

### 4.2 Official Rules (`/admin/cms/rules`)
- Add, edit, and reorder official competition rules.
- Toggle published state for live display on `/rules`.

### 4.3 Announcements (`/admin/cms/announcements`)
- Broadcast news, timeline updates, or room assignments.
- Set priority levels (`normal`, `important`, `urgent`). Urgent announcements display with elevated banners.

---

## 5. Security & Audit Logging

### 5.1 Cloudflare Turnstile CAPTCHA (`/admin/security/captcha`)
- Enable or disable bot protection for team registrations.
- Configure site key and secret key (stored safely in server environment variables).

### 5.2 Immutable Audit Logs (`/admin/security/audit-logs`)
- Real-time immutable record of every mutation:
  - Actor ID and email
  - Action name (`MOVE_MEMBER`, `UPDATE_SCORE`, `CONFIRM_LEADER`, etc.)
  - Timestamp
  - Target entity ID
- **Visual Diff Inspector**: Click any audit record to expand a side-by-side view with visual attribute diff analysis highlighting added (`+` green), removed (`-` red), and modified (`~` amber) attributes.
