# Seabird × Cookham design system

Pinned [Cookham v0.4.0](https://github.com/rollowenlock/cookham-platform/tree/fa7986ccfba26c0574d115d0ca2ca549dad607ad/design), static web adapter. The exact upstream CSS, JSON and SVG are local, versioned assets; see cookham-design.lock.json. Load shared CSS before Seabird's existing styles and the app-owned adapter last. Both new stylesheets are screen-only. No dependency on a live CDN, package authentication, or shared executable JS.

The adapter consumes shared spacing, radius, touch-target and text role variables, retaining DM Sans, neutral paper and the existing moss accent #526b43. Muted text #64675f is already used by mobile-polish.css; the base value now agrees. Existing dark ink remains text. The application primary action uses one moss accent; stage and status colours convey programme data rather than a second brand. The legacy --line border variable is explicitly remapped because the shared CSS uses that name for line height.

Preserve portfolio/programme geometry, project edit/chat workflows, document and agreement layout, client versions and PDF generation. No changes to app logic, authentication or data. The full-width timeline item list remains the alternative to compact chart stage targets. Existing agreement/PDF CSS and generator are not migrated. All local document-specific styles remain authoritative.

Use the [Cookham Standard](https://github.com/rollowenlock/cookham-platform/blob/main/docs/STANDARD.md) for future work. Test at 320px/390px and desktop, with zoom, keyboard and touch. Automated distribution is not enrolled: the static adapter needs a tested channel. Review the next compatible release and update managed files together.
