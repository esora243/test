# Legacy Placeholder Extraction

This file preserves the pre-removal state of placeholder-only backend and data
surfaces. These entries are not production migration inputs.

## Decision

- Existing campaign, sponsor, activity article, school article, student group,
  study abroad, and FAQ data is placeholder-only.
- No classification/import program is needed.
- The durable backend should be rebuilt from first-class launch domains:
  `jobs`, `school`, `activities`, `contents`, and `profile`.
- Legacy placeholder routes and local static data can be deleted once the new
  domain APIs are in place.

## Extracted Static Data

Source: `lib/data.ts`

```ts
export const allFaqs = [];
export const faqCategories = ["すべて"];
export const studentGroups = [];
export const studyAbroadPrograms = [];
export const activityArticles = [];
export const schoolArticles = [];
export const allCampaigns = [];
export const allSponsors = [];
```

There are no real campaign, sponsor, activity, content, FAQ, group, or program
records to migrate.

## Placeholder Types To Retire

Source: `lib/types.ts`

- `FAQ`
- `StudyAbroadProgram`
- `StudentGroup`
- `Article`
- `Sponsor`
- `Campaign`
- `SavedItemType = "job" | "campaign"`
- `SavedEntry`

These types model deleted/static frontend data shapes, not launch backend DTOs.
Future replacements should live in domain-specific DTO modules such as
`activity-dto.ts`, `content-dto.ts`, and bookmark/inquiry DTO modules.

## Placeholder Routes To Retire

- `/campaign`
- `/campaign/[id]`
- `/sponsors`
- `/school/articles/[id]` if present in a branch
- `/saved` as a standalone destination

Compatibility routes may remain only as redirects or resolvers to canonical
destinations.

## Placeholder Behaviors To Remove

- Activities page reading `studentGroups`, `studyAbroadPrograms`, and
  `activityArticles` from `lib/data.ts`.
- Campaign pages reading `allCampaigns` from `lib/data.ts`.
- Sponsors page reading `allSponsors` from `lib/data.ts`.
- Campaign save state stored in `localStorage`.
- Saved page merging Cloud SQL job bookmarks with local campaign saves.
- User-facing copy instructing maintainers to add production data to
  `lib/data.ts`.

## Replacement Direction

- `activities`: actionable non-job opportunities with apply, sign up, join,
  attend, or inquire behavior.
- `contents`: editorial/read-only articles, guides, stories, sponsor stories,
  and educational FAQ-style content.
- `bookmarks`: replace job-only `bookmarks` plus local campaign saves with
  account-backed domain bookmarks. Prefer separate FK-backed tables for
  `job_bookmarks`, `activity_bookmarks`, and `content_bookmarks`.
- `support_requests` or `inquiries`: persisted contextual support submissions
  from Profile, Jobs, Activities, or Contents.
