AGENTS.md — ServeNext

1. Project Overview

You are developing ServeNext, a modern digital queue management and business service platform designed to help customers and businesses manage waiting times efficiently.

ServeNext connects customers with businesses, allowing customers to join queues remotely or physically, receive digital tickets, monitor their queue positions, communicate with businesses, and receive real-time updates.

Businesses can manage customers, queues, services, employees, announcements, conversations, and business performance through a dedicated dashboard.

The application should be professional, modern, lightweight, responsive, reliable, and easy to use.

The initial target market is Ghana, so consider affordable Android devices, limited data, and unstable internet connections when making design and technical decisions.

Brand Identity

- Official application name: ServeNext
- Primary brand colour: Emerald
- Supporting colour: Dark Forest Green
- Brand personality: Modern, professional, trustworthy, simple and innovative.
- Brand tagline: Smart waiting. Better serving.

Always use ServeNext in application titles, navigation, branding, metadata, page headings, and relevant UI content.

Do not use the previous name QueueFlow.

---

2. Technology Stack

Use the existing project technologies:

- Next.js
- React
- TypeScript
- Supabase Authentication
- Supabase PostgreSQL Database
- Supabase Storage
- Supabase Realtime
- Supabase RPC and PostgreSQL functions
- Existing CSS or Tailwind CSS configuration

Do not introduce unnecessary libraries, frameworks, or external services.

Inspect the existing project before making changes.

Reuse existing components, hooks, utilities, database structures, and project architecture wherever possible.

Do not replace existing working functionality without a good technical reason.

---

3. Complete Brand Colour System

Emerald must remain the primary brand colour throughout the application.

Primary Brand Colours

Colour| Hex| Usage
Dark Forest| #071C17| Main dark theme background
Deep Green| #064E3B| Secondary dark surfaces
Emerald| #059669| Primary buttons and actions
Bright Emerald| #10B981| Active elements
Mint| #34D399| Highlights and accents
Pale Mint| #D1FAE5| Light active backgrounds

Neutral Colours

Colour| Hex| Usage
Main Text| #111827| Primary text
Secondary Text| #64748B| Descriptions
Border| #E2E8F0| Borders and dividers
Light Background| #F8FAFC| Light theme background
White| #FFFFFF| Cards and surfaces
Dark Surface| #102820| Dark theme cards
Dark Border| #245447| Dark theme borders
Dark Secondary Text| #A7F3D0| Dark theme descriptions

Semantic Colours

Use these colours consistently to communicate different statuses.

Status| Colour| Hex
Success / Served| Green| #16A34A
Waiting| Amber| #F59E0B
Serving| Blue| #2563EB
Cancelled / Error| Red| #DC2626
Information| Cyan| #0891B2
Offline / Inactive| Slate| #64748B

Do not use semantic colours as replacements for the primary Emerald brand colour.

---

4. Dark Mode and Light Mode

ServeNext must support both light and dark themes throughout the entire application.

Light Theme

- Background: #F8FAFC
- Cards: #FFFFFF
- Main text: #111827
- Secondary text: #64748B
- Borders: #E2E8F0
- Primary actions: #059669
- Active backgrounds: #D1FAE5

Dark Theme

- Background: #071C17
- Cards: #102820
- Main text: #F8FAFC
- Secondary text: #A7F3D0
- Borders: #245447
- Primary actions: #059669
- Active backgrounds: #064E3B

Theme Requirements

1. Provide a theme switcher in application settings or navigation.
2. Allow users to switch between light and dark modes.
3. Persist the user's selected theme.
4. Prevent flashing of the wrong theme during initial loading.
5. Ensure every component supports both themes.
6. Use CSS variables or the existing theme architecture.
7. Maintain sufficient text and component contrast.
8. Avoid hardcoding colours that prevent theme adaptation.
9. Test all important screens in both themes.

Use the existing theme management solution if one is already implemented.

Suggested CSS Variables

:root {
  --brand-dark: #071C17;
  --brand-deep: #064E3B;
  --brand-primary: #059669;
  --brand-bright: #10B981;
  --brand-accent: #34D399;
  --brand-soft: #D1FAE5;

  --background: #F8FAFC;
  --surface: #FFFFFF;
  --foreground: #111827;
  --muted: #64748B;
  --border: #E2E8F0;

  --success: #16A34A;
  --warning: #F59E0B;
  --info: #2563EB;
  --danger: #DC2626;
}

.dark {
  --background: #071C17;
  --surface: #102820;
  --foreground: #F8FAFC;
  --muted: #A7F3D0;
  --border: #245447;
}

---

5. Typography and Design Guidelines

Preferred font: Inter.

Other acceptable options:

- Plus Jakarta Sans
- Manrope

Recommended typography:

- Page headings: 28–32px
- Section headings: 20–24px
- Body text: 14–16px
- Labels: 12–13px
- Buttons: 14–15px, semibold

Design principles:

- Clean layouts.
- Consistent spacing.
- Rounded cards.
- Subtle shadows.
- Clear visual hierarchy.
- Professional dashboard layouts.
- Simple and consistent icons.
- Smooth but lightweight transitions.
- Accessible buttons and forms.
- Responsive mobile-first interfaces.

Recommended border radii:

- Small: 6px
- Medium: 10px
- Large: 16px
- Extra large: 24px

Avoid excessive gradients, unnecessary animations, crowded layouts, and excessive card nesting.

---

6. Main Application Modules

Organise ServeNext into these main modules:

1. Customer Application
2. Business Dashboard
3. Queue Management
4. Communication and Chat
5. Notifications and Announcements
6. Analytics and Reports
7. Platform Administration

Each module must have a clear responsibility.

---

7. Customer Application

Account Management

Customers should be able to:

- Register and log in.
- Manage their profiles.
- Update contact information.
- View their activity history.

Business Discovery

Customers should be able to:

- Search businesses by name.
- Discover businesses by category.
- Discover nearby businesses using location permission.
- View business profiles.
- View business opening hours.
- View services and prices.
- View queue availability.

Do not unnecessarily block customers from browsing public business information when location permission is denied.

Queue Joining

Customers should be able to:

- Join a queue remotely.
- Join through a business QR code.
- Select an available service.
- Receive a digital ticket.
- View their ticket number.
- View their current queue position.
- View estimated waiting time.
- Leave or cancel their ticket when permitted.

Queue Tracking

Display:

- Ticket number.
- Queue position.
- Number of customers ahead.
- Currently serving ticket.
- Estimated waiting time.
- Queue status.
- Business information.

Use Supabase Realtime for live updates.

Queue History

Allow customers to view:

- Previous tickets.
- Completed services.
- Cancelled tickets.
- Business names.
- Service dates.

Customer Feedback

After a completed service, customers should be able to:

- Rate their experience.
- Submit feedback.
- Review the service received.

Prevent duplicate reviews for the same completed ticket.

---

8. Business Dashboard

Business owners should have a dedicated dashboard to manage their operations.

Business Profile

Allow business owners to:

- Register a business.
- Update business information.
- Upload business logos.
- Upload gallery images.
- Set business locations.
- Configure opening hours.
- Manage service categories.

Service Management

Business owners should be able to:

- Create services.
- Edit services.
- Delete services.
- Set service prices.
- Add service descriptions.
- Upload service images.
- Enable or disable services.

Queue Management

Authorised business owners and staff should be able to:

- Open a queue.
- Pause a queue.
- Close a queue.
- View waiting customers.
- View customers currently being served.
- Call the next customer.
- Mark a customer as serving.
- Mark a customer as served.
- Skip a customer.
- Cancel a ticket when authorised.
- Add walk-in customers manually.
- View the entire queue.

Queue Statuses

Use these statuses consistently:

- waiting
- serving
- served
- skipped
- cancelled

Walk-in Customer Registration

ServeNext must support customers who do not have smartphones or internet access.

Provide a staff-assisted registration feature.

Staff should be able to:

1. Enter the customer's name or optional identifier.
2. Select the requested service.
3. Generate a queue ticket.
4. Give the customer a physical ticket number.
5. Add the customer to the same queue as online customers.

Do not create a separate queue for walk-in customers unless the business explicitly configures one.

Queue Capacity

Allow businesses to:

- Set maximum queue capacity.
- Temporarily stop accepting customers.
- Control remote joining.
- Control walk-in registration.

Staff Management

Business owners should be able to:

- Invite staff members.
- Assign staff roles.
- Manage staff permissions.
- Remove staff members.
- View authorised staff activity.

Staff must only access businesses they are authorised to manage.

---

9. Chat and Communication System

Chat is an important feature of ServeNext.

It should support useful communication between customers, businesses, staff, and platform administrators.

Do not turn ServeNext into a general social media or public messaging platform.

A. Customer-to-Business Chat

Customers should be able to open conversations with businesses.

Possible uses:

- Ask about available services.
- Ask about prices.
- Ask about opening hours.
- Ask questions about queue tickets.
- Report service problems.
- Request additional information.
- Communicate special service requirements.

Allow customers to access chat from the business profile or relevant ticket.

B. Business-to-Customer Chat

Business owners and authorised staff should be able to:

- Reply to customer messages.
- Contact customers about queue-related issues.
- Explain service delays.
- Request clarification.
- Respond to complaints.
- Communicate important service information.

Business staff must only access conversations belonging to their authorised business.

C. Platform Support Chat

Create a separate support system between:

- ServeNext administrators.
- Business owners.

Business owners should be able to contact platform administrators about:

- Account problems.
- Business verification.
- Technical difficulties.
- Payment or subscription questions, if introduced.
- General platform assistance.

Administrators should be able to manage and respond to support conversations.

D. Business Team Chat

Allow business owners and authorised staff to communicate internally.

Possible features:

- Owner-to-staff messages.
- Staff-to-owner messages.
- Work-related announcements.
- Queue management discussions.

Keep this feature separate from customer conversations.

Chat Functionality

The chat system should support:

- One-to-one conversations.
- Text messages.
- Image attachments.
- Message timestamps.
- Message read status.
- Unread message counts.
- Conversation lists.
- Latest message previews.
- Real-time message delivery.
- Conversation history.
- Message pagination.
- Loading states.
- Empty states.
- Error states.
- Message sending indicators.

Use Supabase Realtime to receive new messages and relevant message updates.

Suggested Chat Database Structure

Use a relational database design.

conversations

- id
- conversation_type
- business_id, where applicable
- created_at

conversation_members

- id
- conversation_id
- user_id
- membership_role
- joined_at

messages

- id
- conversation_id
- sender_id
- content
- attachment_path, optional
- created_at

message_reads

- id
- message_id
- user_id
- read_at

Do not create one read-status column for every user.

Each user must have an independent read status.

Use proper foreign keys, indexes, unique constraints, and suitable deletion behaviour.

Chat Security

- Only conversation members can read messages.
- Only authorised members can send messages.
- Users must not impersonate another sender.
- Business staff can only access authorised business conversations.
- Platform support conversations must be restricted to the relevant business and administrators.
- Validate uploaded attachments.
- Restrict file sizes and permitted file types.
- Protect private conversation attachments using appropriate Storage policies.

---

10. Notifications and Announcements

Create a notification centre.

Customer Notifications

Customers should receive notifications for:

- Queue ticket creation.
- Queue position changes where appropriate.
- Turn approaching.
- Being called.
- Queue cancellation.
- Business announcements.
- New chat messages.

Business Notifications

Business owners and staff should receive notifications for:

- New queue customers.
- New customer messages.
- Customer cancellations.
- New support messages.
- Important platform announcements.

Broadcast Announcements

Administrators should be able to send platform-wide announcements.

Businesses should be able to send announcements to their customers where appropriate.

Support:

- Text announcements.
- Optional image attachments.
- Created timestamps.
- Target audience.
- Read status where needed.

Store announcement attachments in Supabase Storage and their paths in the database.

Use Supabase Realtime for live updates.

Realtime alone does not guarantee delivery when users are offline. Keep the notification architecture extensible for future email or push notification integrations.

---

11. Analytics and Reports

Provide useful business analytics.

Display:

- Total customers served.
- Total waiting customers.
- Total cancelled tickets.
- Average waiting time.
- Average service time.
- Daily customer statistics.
- Weekly statistics.
- Monthly statistics.
- Popular services.
- Peak business hours.
- Staff performance where appropriate.

Use lightweight charts.

All statistics must come from actual database records.

Never generate fake analytics data in production.

---

12. Supabase Architecture

Use Supabase as the primary backend.

Authentication

Use Supabase Auth for:

- Customers.
- Business owners.
- Staff.
- Platform administrators.

Use a secure role and permission system.

Never trust role information supplied directly by the browser.

Database

Use PostgreSQL for:

- User profiles.
- Businesses.
- Services.
- Queues.
- Queue tickets.
- Staff memberships.
- Conversations.
- Conversation members.
- Messages.
- Message reads.
- Notifications.
- Announcements.
- Reviews.
- Analytics-related records.

Use UUIDs for primary identifiers where appropriate.

Add foreign keys, indexes, unique constraints, and appropriate deletion behaviour.

Storage

Use Supabase Storage for:

- Business logos.
- Business gallery images.
- Service images.
- Chat attachments.
- Announcement attachments.
- Other permitted business files.

Use secure Storage policies.

Do not expose private files through unrestricted public URLs.

Realtime

Use Supabase Realtime for:

- Live queue updates.
- Ticket status changes.
- New messages.
- Read status updates.
- New notifications.
- Relevant business dashboard updates.

Enable Realtime only on necessary tables.

Always protect underlying data with RLS.

RPC and PostgreSQL Functions

Use PostgreSQL functions for operations requiring database-level atomicity.

Examples:

- Joining a queue.
- Generating unique ticket numbers.
- Calling the next customer.
- Changing ticket status.
- Managing queue capacity.
- Other sensitive multi-step database operations.

Do not generate queue ticket numbers only in frontend JavaScript.

Prevent duplicate ticket numbers when multiple customers join simultaneously.

Row Level Security

Enable and configure RLS for all tables containing protected user or business data.

Customers must not:

- Read other customers' private information.
- Change their own ticket to served.
- Access private business records.
- Read conversations they do not belong to.

Business owners and staff must not access another business's protected information.

Only authorised platform administrators should manage platform-wide administrative actions.

Never expose the Supabase service-role key in frontend code.

---

13. Application Navigation

Use navigation based on the authenticated user's role.

Customer Navigation

Suggested sections:

- Home
- Explore
- My Queues
- Messages
- Notifications
- Profile

Business Navigation

Suggested sections:

- Overview
- Queue Management
- Customers
- Services
- Messages
- Notifications
- Analytics
- Staff
- Business Settings

Administrator Navigation

Suggested sections:

- Overview
- Businesses
- Customers
- Support Messages
- Announcements
- Reports
- Platform Settings

Only display navigation items the authenticated user is authorised to access.

---

14. Performance and Responsiveness

ServeNext must perform well on affordable Android devices and slower internet connections.

Requirements:

- Mobile-first responsive design.
- Optimised images.
- Lazy-load images where appropriate.
- Avoid unnecessary Realtime subscriptions.
- Clean up subscriptions when components unmount.
- Paginate long lists.
- Avoid fetching unnecessary database columns.
- Avoid unnecessary React re-renders.
- Use server-side rendering where appropriate.
- Use loading skeletons for important loading states.
- Provide useful empty states.
- Handle network failures gracefully.
- Avoid excessive animations.
- Keep bundle size small.

Do not make the application dependent on a fast internet connection.

---

15. Security and Data Integrity

Security must be considered in every feature.

- Validate all user inputs.
- Enforce permissions on the server and database.
- Use RLS for protected records.
- Keep API keys and secrets server-side.
- Do not trust frontend-supplied user IDs or roles.
- Prevent duplicate queue tickets.
- Prevent unauthorised queue status changes.
- Validate uploaded files.
- Protect private customer information.
- Apply appropriate rate limits to sensitive operations.
- Handle authentication expiration.
- Avoid leaking sensitive database errors to users.

---

16. Development Rules for the Coding Agent

Follow these rules throughout development.

1. Inspect the existing project before making changes.
2. Understand the existing folder structure and coding conventions.
3. Reuse existing components and functions where possible.
4. Do not duplicate existing functionality.
5. Use TypeScript types correctly.
6. Keep components reusable and maintainable.
7. Separate business logic from UI components.
8. Validate user input.
9. Handle Supabase errors properly.
10. Never expose secret API keys.
11. Never bypass authentication or RLS to make a feature work.
12. Do not invent database columns or tables without checking the existing schema.
13. Do not break existing routes or authentication flows.
14. Use accessible forms, buttons, and navigation.
15. Ensure every interactive button performs its intended action.
16. Do not use placeholder functionality in completed production features.
17. Test important functionality after implementation.
18. Check both light and dark themes whenever creating or updating components.
19. Preserve existing working features.
20. Avoid unnecessary dependencies and oversized packages.
21. Use consistent naming conventions.
22. Provide useful error messages and loading indicators.
23. Do not hardcode production data.
24. Do not assume that Realtime replaces database security.
25. Keep the application fast, clean, and maintainable.

---

17. Final Product Vision

ServeNext should become a reliable platform where customers can access services without unnecessary waiting and businesses can organise their customer service efficiently.

The experience should make it easy to:

- Discover a business.
- Select a service.
- Join a queue.
- Receive a ticket.
- Monitor queue progress.
- Communicate with the business.
- Get notified when the turn approaches.
- Receive service.
- Provide feedback.

Businesses should be able to manage both online and walk-in customers through one organised system.

ServeNext — Smart waiting. Better serving.