\# Competition Platform — Goal \& Development Specification



> This document is the source of truth for the AI coding agent.

> Read this file before making architectural, database, UI, UX, security, or feature decisions.



\---



\# 1. Project Goal



Build a professional, reusable, open-source competition platform for:



\- Universities

\- Student clubs

\- Hackathons

\- Programming competitions

\- Innovation competitions

\- University events

\- Other organizations running team-based competitions



The platform must be reusable.



The intended workflow is:



```text

Fork repository

&#x20;     ↓

Create Supabase project

&#x20;     ↓

Configure environment

&#x20;     ↓

Deploy

&#x20;     ↓

Open Admin CMS

&#x20;     ↓

Configure competition

&#x20;     ↓

Run competition

````



The platform must NOT be hard-coded for one specific competition.



Another university or organization should be able to fork the project and configure:



\* Competition name

\* Organization

\* Logo

\* Colors

\* Landing page

\* Rules

\* Registration

\* Deadlines

\* Timezone

\* Team limits

\* Member limits

\* Submission fields

\* Leaderboard

\* Number of winners

\* Languages

\* Features

\* CAPTCHA

\* Announcements



without modifying the core source code.



\---



\# 2. Core Technology



Use:



\* Next.js 16

\* React

\* TypeScript

\* Tailwind CSS

\* shadcn/ui

\* Radix UI where appropriate

\* Turborepo

\* pnpm workspaces

\* Supabase

\* PostgreSQL

\* Supabase Auth

\* Supabase Storage

\* Supabase Row Level Security (RLS)

\* Zod

\* Cloudflare Pages or Cloudflare Workers depending on the most appropriate Next.js 16 deployment path



No VPS should be required.



Prefer free infrastructure where possible.



Do not introduce unnecessary technologies.



\---



\# 3. Turborepo Architecture



Use a clean monorepo.



Recommended structure:



```text

competition-platform/

│

├── apps/

│   └── web/

│       ├── app/

│       ├── components/

│       ├── lib/

│       ├── public/

│       └── ...

│

├── packages/

│   ├── ui/

│   ├── core/

│   ├── database/

│   ├── auth/

│   ├── validation/

│   ├── i18n/

│   ├── config/

│   ├── cms/

│   └── feature-registry/

│

├── supabase/

│   ├── migrations/

│   └── seed/

│

├── docs/

│   ├── ADMIN.md

│   ├── SECURITY.md

│   ├── ARCHITECTURE.md

│   └── DEPLOYMENT.md

│

├── package.json

├── pnpm-workspace.yaml

├── turbo.json

└── goal.md

```



Do not create packages just for the sake of having packages.



Every package must have a clear responsibility.



\---



\# 4. Architecture Principle



The most important architecture principle is:



> Keep the competition core stable and make competition-specific functionality configurable.



Do not solve every future requirement by editing the core.



Prefer:



```text

Core

&#x20; ↓

Configuration

&#x20; ↓

Feature Registry

&#x20; ↓

Optional Features

```



rather than hard-coded competition logic.



\---



\# 5. Competition Configuration



Create a central configuration system.



At minimum support:



```text

competition name

organization name

description

logo

favicon

brand colors

registration status

registration deadline

registration timezone

submission deadline

submission timezone

maximum teams

maximum members per team

leader registration enabled

team editing enabled

leaderboard enabled

number of winners

public teams enabled

rules enabled

announcements enabled

CAPTCHA enabled

submission fields

languages

maintenance mode

```



These settings should be manageable from Admin.



\---



\# 6. Default Competition Limits



Default configuration:



```text

Maximum teams: 20



Maximum members per team: 5



Maximum participants:

20 × 5 = 100

```



These values must NOT be hard-coded.



Admin must be able to change them.



\---



\# 7. Roles



\## Admin



Admin has full control.



Admin can:



\* Manage competition

\* Manage CMS

\* Manage teams

\* Manage members

\* Move members between teams

\* Add members

\* Remove members

\* Edit members

\* Edit teams

\* Create teams

\* Disable/delete teams where appropriate

\* Confirm leaders

\* Reject leaders

\* Open registration

\* Close registration

\* Schedule registration

\* Manage deadlines

\* Manage submissions

\* Manage scores

\* Manage leaderboard

\* Configure number of winners

\* Manage rules

\* Manage announcements

\* Manage branding

\* Manage languages

\* Manage CAPTCHA

\* Manage feature flags

\* View audit logs

\* View admin documentation



\---



\# 8. Team Leader



Only the Team Leader has an authentication account.



The leader can:



\* Register a team

\* View team status

\* Add team members

\* Edit allowed member information

\* Remove members

\* Read rules

\* Read announcements

\* Submit project

\* Edit submission before deadline

\* View submission status



Leader MUST NOT be able to:



\* Access other teams

\* Edit other teams

\* Change scores

\* Change leaderboard

\* Change competition configuration

\* Access Admin



\---



\# 9. Team Members



Normal team members do NOT need accounts.



They are database records.



Example:



```text

Team Alpha



Leader:

Ahmed Ben Ali



Members:

Mohamed Trabelsi

Youssef Jaziri

Ali Mansour

```



Do NOT create passwords or authentication accounts for normal members unless a future feature explicitly requires it.



\---



\# 10. Authentication



Use Supabase Auth.



Only:



```text

Admin

Team Leader

```



need authenticated accounts.



Never manually store passwords.



Never trust authorization values sent from the browser.



For example, do NOT trust:



```text

team\_id

user\_id

role

admin\_id

```



from client input.



Authorization must be derived from authenticated identity and database relationships.



Use Supabase RLS.



\---



\# 11. Database



Use PostgreSQL through Supabase.



Recommended entities:



```text

organizations

competitions

profiles

teams

team\_members

submissions

submission\_fields

scores

score\_criteria

rules

announcements

cms\_pages

competition\_settings

feature\_flags

leaderboard\_settings

audit\_logs

```



Use:



\* Foreign keys

\* Unique constraints

\* Proper indexes

\* Timestamps

\* Status fields

\* RLS policies



Do not duplicate data unnecessarily.



\---



\# 12. Supabase MCP — IMPORTANT



When Supabase MCP is available, USE IT.



Before changing the database:



1\. Inspect the existing Supabase project.

2\. Inspect tables.

3\. Inspect relationships.

4\. Inspect existing migrations.

5\. Inspect RLS policies.

6\. Inspect indexes and constraints.

7\. Understand the current schema.



Do not guess the database structure.



Use Supabase MCP to help with:



\* Schema inspection

\* Table inspection

\* Relationships

\* Migrations

\* RLS inspection

\* Database validation

\* Storage inspection

\* Database troubleshooting



The database is the source of truth.



Never bypass RLS just because a feature is easier to implement without it.



Do not expose the Supabase service role key to the browser.



\---



\# 13. Admin Dashboard



The Admin Dashboard is a major part of the product.



It must feel like a professional competition management system, not a generic CRUD dashboard.



Suggested navigation:



```text

Dashboard

Teams

Members

Registrations

Submissions

Scores

Leaderboard



CMS

&#x20;├── Landing Page

&#x20;├── Rules

&#x20;├── Announcements

&#x20;└── Branding



Competition

&#x20;├── General

&#x20;├── Registration

&#x20;├── Deadlines

&#x20;├── Submission

&#x20;├── Leaderboard

&#x20;└── Features



Security

&#x20;├── CAPTCHA

&#x20;└── Audit Logs



Languages



Documentation

```



\---



\# 14. Admin Dashboard Overview



Show operational information.



Example:



```text

Teams

12 / 20



Participants

57 / 100



Registration

OPEN



Submissions

12 submitted

8 pending



Leaderboard

ENABLED



Registration closes

3d 4h



Submission closes

7d 2h

```



The dashboard should answer:



> "What is the current state of my competition?"



Do not fill the dashboard with useless analytics.



\---



\# 15. ADMIN TEAM MANAGEMENT — CRITICAL



This is one of the most important features.



Admin must have a dedicated Teams management interface.



Example:



```text

Team Alpha

4 / 5 members



Ahmed — Leader

Mohamed

Ali

Youssef

```



Multiple teams must be visible.



\---



\# 16. Drag \& Drop Team Management



Admins MUST be able to move a member from one team to another using drag-and-drop.



Example:



```text

Team A

────────────────

Ahmed

Mohamed   ← drag

Ali

Youssef





Team B

────────────────

Sami

Karim

Omar

```



Admin drags:



```text

Mohamed

```



from Team A to Team B.



After dropping:



```text

Team A

────────────────

Ahmed

Ali

Youssef





Team B

────────────────

Sami

Karim

Omar

Mohamed

```



\---



\# 17. Drag \& Drop Must Work With MANY Teams



This is extremely important.



Do NOT create a drag-and-drop implementation that works only when there are 3–4 teams visible.



The competition may have:



```text

10 teams

20 teams

50 teams

100 teams

```



depending on configuration.



The Teams interface must remain usable when many teams exist.



\---



\# 18. Team Board Layout



Use a professional board/list layout.



For example:



```text

┌──────────────┐ ┌──────────────┐ ┌──────────────┐

│ Team A       │ │ Team B       │ │ Team C       │

│ 4 / 5        │ │ 5 / 5 FULL   │ │ 3 / 5        │

│              │ │              │ │              │

│ Ahmed        │ │ Ali          │ │ Sara         │

│ Mohamed      │ │ Youssef      │ │ Karim        │

│ Omar         │ │ Sami         │ │              │

│              │ │              │ │              │

└──────────────┘ └──────────────┘ └──────────────┘

```



The board must support:



\* Horizontal scrolling

\* Vertical scrolling

\* Sticky useful controls

\* Search

\* Filtering

\* Team capacity indicators



\---



\# 19. Dragging With Scroll



This is a HIGH PRIORITY UX requirement.



When the admin drags a member while many teams exist:



\* The page must NOT become impossible to navigate.

\* The dragged item must remain accessible.

\* The board should support horizontal scrolling.

\* The board should support vertical scrolling.

\* Dragging near an edge should trigger auto-scroll where appropriate.

\* The system should avoid the dragged item disappearing below the viewport.

\* The user must be able to reach teams that are outside the initial viewport.

\* Scroll should feel smooth.

\* The dragged item should remain visually attached to the pointer.

\* Do not let the browser's default drag behavior break the experience.



If necessary, use a mature drag-and-drop library that supports:



\* Sensors

\* Collision detection

\* Drag overlays

\* Auto scrolling

\* Keyboard accessibility

\* Touch support



Do not implement a fragile custom drag system if a reliable library is available.



\---



\# 20. Drag Overlay



When dragging:



Do NOT move the original DOM element in a way that causes layout jumps.



Use a visual drag overlay where appropriate.



Example:



```text

&#x20;       ┌─────────────────────┐

&#x20;       │  👤 Mohamed         │

&#x20;       │  Team A             │

&#x20;       └─────────────────────┘

&#x20;                   ↓

&#x20;            \[ Team B ]

```



The admin should clearly know what is being moved.



\---



\# 21. Drop Zones



Drop zones must become visually clear during drag.



Example:



```text

Team B

4 / 5 members



┌─────────────────────────┐

│                         │

│   Drop member here      │

│                         │

└─────────────────────────┘

```



If team is full:



```text

Team C

5 / 5 members



FULL



Cannot move another member here.

```



The UI should make this clear before the user drops.



\---



\# 22. Team Capacity Validation



When moving a member:



```text

destination\_members < maximum\_team\_size

```



must be true.



If not:



```text

Move rejected.



Team C is full.

Maximum: 5 members.

```



The backend MUST validate this too.



Do not trust frontend validation.



\---



\# 23. Drag \& Drop Must Have Accessible Alternative



Drag-and-drop must NOT be the only way to move members.



Provide:



```text

⋮

Move member

```



or:



```text

\[ Move ]

```



on every member.



Clicking it opens:



```text

Move member



Member:

Mohamed Trabelsi



Current team:

Team A



Move to:

\[ Team B ▼ ]



\[ Cancel ] \[ Move member ]

```



This is required for:



\* Accessibility

\* Keyboard users

\* Mobile users

\* Users who dislike drag-and-drop



\---



\# 24. Move Member Operation



When a member is moved:



1\. Validate authenticated admin.

2\. Validate member exists.

3\. Validate source team.

4\. Validate destination team.

5\. Validate destination capacity.

6\. Update database transactionally.

7\. Create audit log.

8\. Update UI.

9\. Show success message.



Example:



```text

Member moved successfully.



Mohamed Trabelsi

Team A → Team B

```



\---



\# 25. Optimistic UI



For drag-and-drop, use optimistic UI only if implemented safely.



Preferred behavior:



```text

Drag

&#x20;↓

Drop

&#x20;↓

UI immediately shows new position

&#x20;↓

Server request

&#x20;↓

Success → keep state

Failure → rollback

```



If the server rejects:



```text

Could not move member.



Team B is full.



The member was returned to Team A.

```



Never leave the UI showing a state that the database rejected.



\---



\# 26. Audit Log For Member Movement



Every member move must create an audit record.



Example:



```text

Admin:

Haithem



Action:

MOVE\_MEMBER



Member:

Mohamed Trabelsi



From:

Team Alpha



To:

Team Beta



Time:

2026-10-07 19:42

Africa/Tunis

```



Audit logs should not expose unnecessary sensitive data.



\---



\# 27. Search and Filters in Team Management



When there are many teams/members, provide:



```text

Search member

Search team

Filter full teams

Filter available teams

Filter pending teams

```



Example:



```text

Search:

\[ Mohamed................ ]



Teams:

\[ All ▼ ]



Capacity:

\[ All ▼ ]



Status:

\[ All ▼ ]

```



\---



\# 28. Team Management Actions



Admin can:



\* Create team

\* Edit team

\* Rename team

\* Add member

\* Remove member

\* Edit member

\* Move member

\* Change leader where allowed

\* Confirm team

\* Reject team

\* Disable team where appropriate



Destructive actions require confirmation.



\---



\# 29. Team Leader Registration



Registration must have states:



```text

CLOSED

OPEN

SCHEDULED

```



Admin controls registration.



Admin can:



\* Open registration

\* Close registration

\* Schedule registration

\* Set deadline

\* Set timezone



\---



\# 30. Registration Confirmation



After a leader registers:



```text

Pending Confirmation

```



Admin can:



```text

Confirm

Reject

Reopen

```



A confirmed leader gets access to the team dashboard.



\---



\# 31. Registration Deadline



Admin can set:



```text

Registration:

Open



Closes:

20 October 2026

23:59

Africa/Tunis

```



The frontend must automatically stop accepting registrations after the deadline.



The backend must enforce the deadline too.



\---



\# 32. Submission Deadline



Admin can configure:



```text

Submission deadline:

30 October 2026

22:00

Africa/Tunis

```



After the deadline:



```text

Submission closed.

```



The backend must enforce this.



Do not rely only on frontend timers.



\---



\# 33. Timezone Handling



Never assume browser timezone.



Every important competition time must store:



```text

datetime

timezone

```



Use timezone-aware handling.



Default timezone can be:



```text

Africa/Tunis

```



but it must be configurable.



\---



\# 34. Submission System



Default required fields:



```text

GitHub Repository URL

Project Documentation (.md)

```



Example:



```text

GitHub Repository

\[ https://github.com/team/project ]



Project Documentation

\[ Upload .md ]

```



\---



\# 35. Configurable Submission Fields



Admin must be able to add/remove fields.



Example:



```text

Submission Fields



✓ GitHub Repository

✓ Project Documentation

○ Demo URL

○ Video URL

○ Figma URL



\[ + Add Field ]

```



Supported field types:



```text

URL

Text

Textarea

File

```



Do not hard-code the submission form.



\---



\# 36. Markdown Upload



The project documentation should support:



```text

.md

```



Validate:



\* Extension

\* File type

\* Maximum file size

\* Filename

\* Upload status



Store files in Supabase Storage.



Never expose private files publicly unless intentionally configured.



\---



\# 37. GitHub URL Validation



Validate that repository input is a valid GitHub repository URL.



Do not blindly trust arbitrary URLs.



\---



\# 38. Admin CMS



Admin must have a real CMS.



Admin should be able to modify the website without editing code.



\---



\# 39. Landing Page CMS



Admin can edit:



\* Hero title

\* Hero description

\* CTA text

\* Competition name

\* Organization

\* Dates

\* Sections

\* Feature cards

\* Sponsors

\* Footer

\* Social links

\* Announcements

\* Rules

\* Branding



\---



\# 40. Branding CMS



Admin can configure:



```text

Logo

SVG logo

PNG logo

Favicon

Light logo

Dark logo



Primary color

Secondary color

Accent color



Background

```



SVG uploads must be sanitized or handled safely.



Do not allow arbitrary unsafe SVG injection.



\---



\# 41. Rules CMS



Admin can create/edit/reorder/publish rules.



Example:



```text

Competition Rules



1\. Eligibility

2\. Team composition

3\. Submission requirements

4\. Evaluation

5\. Deadlines

6\. Code of conduct

```



Rules should appear on:



\* Public website

\* Team Leader dashboard



depending on configuration.



\---



\# 42. Announcements CMS



Admin can create:



```text

Title

Content

Status

Publish date

Priority

```



Announcements should be displayed in the leader dashboard when appropriate.



\---



\# 43. Admin Documentation System



Every important Admin setting should have a documentation button.



Example:



```text

Registration



\[ ON ]



ⓘ

```



Clicking:



```text

Registration



Controls whether new team leaders can register.



When OFF:

\- New registrations are disabled.

\- Existing teams remain unchanged.

\- Existing submissions are not deleted.



Recommended:

Keep registration OFF after the deadline.

```



\---



\# 44. Global Admin Documentation



Admin should have:



```text

Documentation

```



with:



```text

Getting Started

Competition Settings

Registration

Teams

Members

Submissions

Scoring

Leaderboard

CMS

Branding

Languages

CAPTCHA

Security

Deadlines

Deployment

Troubleshooting

```



The documentation must explain what each setting does.



\---



\# 45. Leaderboard



Build a polished modern leaderboard.



Admin controls:



```text

Leaderboard:

ON/OFF



Public:

ON/OFF



Number of winners:

1

3

Custom



Show scores:

ON/OFF



Show ranking:

ON/OFF



Show team members:

ON/OFF

```



Do NOT hard-code Top 3.



\---



\# 46. Winner Configuration



Admin can select:



```text

1 winner

3 winners

5 winners

Custom number

```



The leaderboard UI must adapt automatically.



Example:



```text

🥇 Team Alpha

🥈 Team Beta

🥉 Team Gamma

```



If configured for one winner:



```text

🥇 Team Alpha

```



\---



\# 47. Scoring



Admin can manage scores.



Recommended model:



```text

Teams

Criteria

Scores

Notes

```



Design the schema so criteria can be added later.



Do not hard-code one scoring formula.



\---



\# 48. Feature Registry



Create a lightweight feature registry.



Example:



```text

registration

teamEditing

leaderboard

rules

announcements

githubSubmission

documentSubmission

captcha

publicTeams

```



Each feature can be:



```text

enabled

disabled

```



The backend must enforce feature status.



Frontend hiding alone is NOT enough.



\---



\# 49. Future Modules



Architecture should make future features possible.



Potential future modules:



```text

Sponsors

Certificates

Judges

Advanced scoring

Notifications

Email

Check-in

Attendance

Team invitations

Custom forms

```



Do NOT implement all of these now.



Just make the architecture extensible.



\---



\# 50. Internationalization



Default language:



```text

English

```



Do not hard-code UI strings directly into components.



Use i18n keys.



Example:



```text

t("admin.teams.moveMember")

t("registration.closed")

t("submission.deadlinePassed")

```



Future languages:



```text

French

Arabic

Tunisian Arabic

```



Arabic must support RTL correctly.



Adding a new language should not require rewriting UI components.



\---



\# 51. Theme



Support:



```text

Light

Dark

System

```



Brand colors must work in both themes.



Maintain accessible contrast.



\---



\# 52. UI / UX Quality



The platform must look modern and professional.



Avoid:



\* Generic admin template appearance

\* Excessive gradients

\* Huge empty cards

\* Childish gamification

\* Clutter

\* Excessive animations

\* Tiny controls

\* Poor contrast



Prefer:



\* Strong typography

\* Excellent spacing

\* Clear hierarchy

\* Subtle motion

\* Professional tables

\* Good empty states

\* Good loading states

\* Good error states

\* Clear status badges

\* Responsive layouts

\* Keyboard accessibility

\* Dark mode

\* Light mode



\---



\# 53. Public Website



The public website should contain:



```text

Landing

About Competition

Teams

Rules

Announcements

Leaderboard

Registration

```



Only expose information configured as public.



\---



\# 54. Responsive Design



Support:



\* Desktop

\* Laptop

\* Tablet

\* Mobile



Leader dashboard should be especially good on mobile.



Admin can prioritize desktop for complex management, but mobile must remain usable.



\---



\# 55. Drag \& Drop Mobile Behavior



On mobile, do NOT force the user to perform difficult drag-and-drop.



Provide:



```text

Move member

```



as the primary fallback.



If drag-and-drop is implemented on mobile, it must support touch correctly.



\---



\# 56. Loading / Empty / Error States



Every major feature must have:



```text

Loading

Empty

Error

Success

Disabled

Permission denied

Deadline passed

```



Examples:



```text

No teams yet.



No submissions yet.



Registration is closed.



Submission deadline has passed.



You do not have permission to perform this action.

```



\---



\# 57. Confirmation Dialogs



Require confirmation for destructive actions:



```text

Remove member?

Delete team?

Reject registration?

Close registration?

Delete rule?

Delete announcement?

Delete submission?

```



Dialogs must explain consequences.



\---



\# 58. Security



Security is more important than scalability.



The competition may only have around 100 participants, but the application must be secure.



Implement:



\* Supabase Auth

\* RLS

\* Server-side authorization

\* Zod validation

\* Rate limiting

\* Cloudflare protection

\* CAPTCHA for appropriate public actions

\* Secure file upload validation

\* Security headers

\* Audit logs

\* Safe error handling

\* IDOR protection

\* Mass-assignment protection

\* Oversized-upload protection

\* URL validation

\* Authorization checks on member movement

\* Authorization checks on score changes



Never trust the browser.



\---



\# 59. CAPTCHA



Create Admin settings for CAPTCHA.



Support Cloudflare Turnstile-compatible implementation.



Admin can configure:



```text

CAPTCHA enabled

Site key

```



Secret keys must remain server-side.



Never expose:



```text

CAPTCHA\_SECRET\_KEY

```



to the browser.



CAPTCHA can protect:



\* Registration

\* Login when appropriate

\* Submission

\* Other abuse-prone public forms



Do not add CAPTCHA to every action.



\---



\# 60. Environment Variables



Use environment variables.



Example:



```text

NEXT\_PUBLIC\_SUPABASE\_URL

NEXT\_PUBLIC\_SUPABASE\_ANON\_KEY



SUPABASE\_SERVICE\_ROLE\_KEY



NEXT\_PUBLIC\_TURNSTILE\_SITE\_KEY

TURNSTILE\_SECRET\_KEY

```



Only expose variables publicly when they are actually safe.



Never commit secrets.



\---



\# 61. Audit Logs



Important Admin actions must be logged.



At minimum:



```text

actor

action

entity

entity\_id

old\_value

new\_value

timestamp

```



Examples:



```text

MOVE\_MEMBER

UPDATE\_TEAM

REMOVE\_MEMBER

CONFIRM\_LEADER

REJECT\_LEADER

OPEN\_REGISTRATION

CLOSE\_REGISTRATION

UPDATE\_SETTINGS

UPDATE\_BRANDING

UPDATE\_RULE

UPDATE\_ANNOUNCEMENT

UPDATE\_SCORE

```



\---



\# 62. Admin Search



Admin should have useful search capabilities.



Teams:



```text

Search team

```



Members:



```text

Search name

Search email

```



Submissions:



```text

Search team

Filter submitted/pending

```



\---



\# 63. Core Data Integrity



Important operations must be atomic.



Especially:



```text

Move member between teams

Remove member

Add member

Confirm leader

Change leader

Submit project

Change scores

```



Do not allow race conditions to bypass maximum team size.



For example:



Two admins should not be able to simultaneously move two members into a team with only one available slot.



The database/backend must enforce the invariant.



\---



\# 64. Team Invariants



Always maintain:



```text

team members <= maximum\_team\_size

```



Also ensure:



```text

one leader per team

```



and:



```text

a member belongs to one active team

```



unless future requirements explicitly change this.



\---



\# 65. Admin Team Board Performance



The team board must remain usable with many teams.



Consider:



\* Virtualization when necessary

\* Efficient rendering

\* Drag overlay

\* Memoized team/member cards

\* Search/filter

\* Pagination or virtualization if dataset grows

\* Horizontal scrolling

\* Vertical scrolling

\* Auto-scroll



Do not render unnecessary UI for thousands of records.



\---



\# 66. Code Quality



Use:



\* Strict TypeScript

\* Reusable components

\* Server/client boundary discipline

\* Zod schemas

\* Clean naming

\* Small components

\* Clear domain logic

\* No giant files

\* No duplicated logic

\* No unnecessary abstractions



Do not create abstractions before they are needed.



\---



\# 67. AI Agent Rules



This repository will be developed using AI coding agents such as Antigravity.



Before changing anything:



1\. Read `goal.md`.

2\. Inspect the existing repository.

3\. Inspect Supabase using MCP.

4\. Understand existing architecture.

5\. Reuse existing components.

6\. Do not invent APIs.

7\. Do not invent database tables.

8\. Do not rewrite working features unnecessarily.



When adding features:



1\. Check whether a reusable core already exists.

2\. Extend the existing system.

3\. Keep configuration separate from business logic.

4\. Keep authorization server-side.

5\. Keep RLS intact.

6\. Add migrations for database changes.

7\. Add validation.

8\. Test important domain behavior.

9\. Run lint.

10\. Run typecheck.

11\. Run build.

12\. Update documentation.



\---



\# 68. Do Not Bypass Supabase Security



NEVER solve a permission problem by:



```text

disabling RLS

using service role in client

trusting client-provided team\_id

trusting client-provided role

removing authorization checks

```



If privileged server-side operations are required, implement them through a controlled server-side boundary.



\---



\# 69. MCP Development Workflow



When implementing a database-related feature:



```text

Read goal.md

&#x20;     ↓

Inspect Supabase MCP

&#x20;     ↓

Inspect schema

&#x20;     ↓

Inspect RLS

&#x20;     ↓

Plan migration

&#x20;     ↓

Implement

&#x20;     ↓

Validate database

&#x20;     ↓

Implement UI

&#x20;     ↓

Test authorization

&#x20;     ↓

Test UX

```



Do not skip database inspection.



\---



\# 70. Deployment



Target architecture:



```text

GitHub

&#x20;  ↓

Cloudflare

&#x20;  ↓

Next.js 16

&#x20;  ↓

Supabase

```



No VPS.



Deployment documentation must explain:



1\. Create Supabase project.

2\. Run migrations.

3\. Configure Auth.

4\. Configure Storage.

5\. Configure environment variables.

6\. Deploy to Cloudflare.

7\. Create first admin.

8\. Open Admin.

9\. Configure competition.

10\. Test registration.

11\. Test submission.

12\. Test leaderboard.



\---



\# 71. Open Source



The repository should be open source if ownership/permission allows.



README should communicate:



> Open-source competition platform for universities, clubs, hackathons, and student events.



Main concept:



```text

Fork

&#x20;↓

Configure

&#x20;↓

Deploy

&#x20;↓

Run your competition

```



Document:



\* Architecture

\* Setup

\* Supabase

\* Authentication

\* RLS

\* Deployment

\* Admin

\* CMS

\* Security

\* Internationalization

\* Feature system

\* Customization



Do not publish private competition data.



\---



\# 72. Documentation



Maintain:



```text

README.md

docs/ARCHITECTURE.md

docs/ADMIN.md

docs/SECURITY.md

docs/DEPLOYMENT.md

```



Keep documentation synchronized with actual implementation.



\---



\# 73. Implementation Order



Do not implement everything randomly.



Use these phases.



\## Phase 1 — Foundation



\* Turborepo

\* Next.js 16

\* TypeScript

\* Tailwind

\* shadcn/ui

\* Supabase

\* Auth

\* Database

\* RLS

\* i18n foundation

\* Theme

\* Design system



\## Phase 2 — Public Website



\* Landing

\* Rules

\* Announcements

\* Branding

\* Registration



\## Phase 3 — Leader



\* Authentication

\* Registration

\* Team creation

\* Member management

\* Dashboard

\* Submission



\## Phase 4 — Admin



\* Dashboard

\* Teams

\* Members

\* Drag/drop

\* Member movement

\* Registration controls

\* Submissions

\* CMS

\* Settings



\## Phase 5 — Competition



\* Scores

\* Criteria

\* Leaderboard

\* Winners

\* Deadlines

\* Timezones



\## Phase 6 — Security



\* RLS audit

\* Authorization audit

\* Rate limiting

\* CAPTCHA

\* Upload validation

\* Audit logs

\* Security headers

\* Abuse testing



\## Phase 7 — UX Polish



\* Responsive QA

\* Mobile

\* Accessibility

\* Dark mode

\* Loading states

\* Error states

\* Empty states

\* Animations

\* Documentation



\---



\# 74. Definition of Done



The platform is complete when:



\* Fresh Supabase project can be configured.

\* Migrations work.

\* RLS works.

\* Admin can configure competition.

\* Admin can open/close registration.

\* Admin can configure registration deadline.

\* Admin can configure submission deadline.

\* Admin can configure timezone.

\* Leader can register.

\* Admin can confirm leader.

\* Leader can manage members.

\* Admin can manage teams.

\* Admin can move members between teams.

\* Drag-and-drop works with many teams.

\* Horizontal scrolling works while managing many teams.

\* Vertical scrolling works.

\* Drag auto-scroll works where needed.

\* Drag overlay works.

\* Full teams reject drops.

\* Accessible "Move member" action exists.

\* Member movement is audited.

\* Leader can submit GitHub URL.

\* Leader can upload `.md`.

\* Admin can configure submission fields.

\* Admin can edit landing page.

\* Admin can edit branding.

\* Admin can manage rules.

\* Admin can manage announcements.

\* Admin can configure leaderboard.

\* Admin can configure number of winners.

\* Admin can manage scores.

\* CAPTCHA can be configured.

\* Security is enforced server-side.

\* RLS is tested.

\* Audit logs exist.

\* English is complete.

\* Adding another language does not require rewriting components.

\* Dark mode works.

\* Light mode works.

\* Mobile works.

\* Cloudflare deployment works.

\* No VPS required.

\* Another organization can fork and configure the platform without modifying core source code.



\---



\# 75. Final Principle



This is NOT just a website.



Build it as a:



> Professional, reusable Competition Management Platform.



The public website should be beautiful.



The Team Leader dashboard should be simple.



The Admin dashboard should be powerful.



The CMS should make the platform configurable.



The database should be relational and secure.



The team management system should be excellent.



The drag-and-drop member management must feel polished even when many teams exist.



The architecture should remain understandable.



The platform should be reusable.



Always prefer:



```text

Simple

Secure

Configurable

Reusable

Accessible

Professional

```



over:



```text

Over-engineered

Hard-coded

Fragile

Difficult to maintain

```



\# END OF GOAL





