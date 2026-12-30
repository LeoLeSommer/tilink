# Abuse reports and takedown

How page reports arrive, how to triage them, and what suspension does. The
queue lives at `/admin/reports` for accounts whose email is listed in
`ADMIN_EMAILS`; everyone else gets a 404.

## How reports arrive

Every public page shows a discreet “Report this page” link at the bottom,
whether or not the page carries the Made with Tilink badge. It opens
`/report/{slug}`, a form with:

- a reason: `illegal`, `impersonation`, `harassment`, `spam` or `other`;
- free-text details, 10 to 2,000 characters after trimming;
- an optional reporter email for follow-up.

Submissions are rate-limited to 10 per minute per client and stored in
`abuse_reports` with status `open`. Reports on unknown or suspended slugs are
rejected. There is no automatic email notification to the operator: read the
queue in `/admin/reports` (newest first).

## Triage criteria

Read the reported page before acting. Check the details, the page content, and
whether the owner is identifiable from the page.

| Reason | Look for | Usual action |
| --- | --- | --- |
| `illegal` | Content prohibited by law (child sexual abuse material, credible threats, sale of illegal goods, non-consensual intimate imagery). | Preserve evidence, suspend immediately, escalate to the authority request procedure below. |
| `impersonation` | A page pretending to be another person, band, brand or organisation, especially with misleading links or payment requests. | Suspend when the impersonation is clear; dismiss when it is a fan page or clearly labelled. |
| `harassment` | Targeted abuse, doxxing, threats or repeated unwanted contact. | Suspend when the reported content targets a person; dismiss when it is ordinary criticism or opinion. |
| `spam` | Scams, phishing, deceptive redirects, bulk SEO pages, fake giveaways. | Suspend for scams or phishing; dismiss for merely thin or unpolished pages. |
| `other` | Anything that does not fit the list. | Judge against the terms of use; ask the reporter for details when the report is unintelligible. |

The queue has two actions per open report:

- **Suspend page** sets `pages.suspended_at` when it is empty and marks the
  report plus every other open report for the same page `actioned` with
  `handled_at`. The page is not deleted.
- **Dismiss** marks only that report `dismissed` with `handled_at` and leaves
  the page untouched.

## What suspension does

While `pages.suspended_at` is set:

- `GET /{slug}` answers `451 Unavailable For Legal Reasons` with the standard
  error page, for visitors and for the owner;
- `GET /out/{slug}/{card}` answers `451` and records no link click;
- `PATCH /{slug}` and `POST /{slug}/media` answer `451` with
  `{"error":"suspended"}`, owner included;
- no page view is recorded.

Nothing is deleted: the page document, revision history fields and uploaded
media stay in place. The public page can be restored by clearing `suspended_at`
(see below). Reports remain in `abuse_reports` with their final status.

## Removing uploaded media

Automated media purge is intentionally out of scope. When a page must have its
media removed (confirmed illegal content, or a valid deletion request), remove
the objects from the S3 bucket manually after suspending the page:

1. Find the page id:

   ```sql
   select id, slug from pages where slug = '<slug>';
   ```

2. List the objects under the page prefix using the bucket from `AWS_BUCKET`
   and the endpoint from `AWS_ENDPOINT` (console or `aws` CLI configured for the
   bucket):

   ```sh
   aws s3 ls "s3://$AWS_BUCKET/pages/<page-id>/" --recursive
   ```

3. Delete the objects:

   ```sh
   aws s3 rm "s3://$AWS_BUCKET/pages/<page-id>/" --recursive
   ```

The page document still contains `media:<key>` references; keep the page
suspended so they are never served again, or let the owner replace them. If
the page is later unsuspended, missing media render their designed placeholder
state.

## Unsuspending a page

There is no unsuspend UI. After review (for example a mistaken report or a
successful appeal), clear the timestamp in SQL:

```sql
update pages set suspended_at = null where slug = '<slug>';
```

Re-enable only after checking that the reported content was removed or that the
report was unfounded. Report rows stay as they are.

## Replying to a reporter

Only reply when the report carries a `reporter_email`, and reply from the
support mailbox without disclosing the page owner's personal data or account
details. Confirm receipt, state the outcome in general terms (action taken or
no breach found), and do not forward the report text or attachments to the
page owner. No automated reporter notification is sent.

## Authority requests and preserving data

- Do not delete page data, report rows or media on an informal request; first
  suspend the page if the content requires immediate removal.
- Ask for the request in writing (court order, law-enforcement requisition,
  formal notice) with the requesting authority, case reference, the exact URL
  or slug, and the legal basis.
- Preserve the report rows (`abuse_reports`), page document and media objects
  until the request is answered and any retention obligation ends; take a
  database and bucket snapshot if the volume is at risk of deletion.
- Follow the legal notice procedure in `docs/` and the terms of use; only the
  operator decides whether to disclose data to an authority.
- Never modify report details or timestamps to fit a request; add a note
  outside the database if context is needed.

## Report states and retention

`abuse_reports.status` is one of:

- `open`: waiting in `/admin/reports`;
- `actioned`: the page was suspended from this report (or a sibling report on
  the same page);
- `dismissed`: reviewed and closed without suspension.

`handled_at` is set when a report leaves `open`. Keep report rows for at least
12 months after `handled_at` so moderation decisions can be justified, and
longer when an authority request or legal hold applies. Purge rows older than
that on a regular basis; never keep reporter emails longer than the retention
period. There is no admin UI for history or deletion yet; use SQL for purges.
