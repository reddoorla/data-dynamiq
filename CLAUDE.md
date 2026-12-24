# CLAUDE.md

The Data Dynamiq site: SvelteKit 3 / Svelte 5 / Tailwind 4 / Prismic, pnpm,
deployed on Netlify. It was forked in 2024 from Reddoor's pre-starter
wireframer scaffold and brought onto the fleet stack in June–July 2026 — the
migration is written up in [docs/UPGRADE_NOTES.md](docs/UPGRADE_NOTES.md).

What an agent working here needs to know:

- **Commands.** `pnpm dev` (Vite), `pnpm build`,
  `pnpm lint` (prettier + eslint), `pnpm check` (svelte-check), `pnpm test` →
  `pnpm test:smoke` (Playwright). There is no `verify` script; CI is the
  fleet's shared reusable workflow, `.github/workflows/ci.yml`.
- **`src/lib/slices/index.ts` and `prismicio-types.d.ts` are generated** by
  the Prismic CLI (`pnpm prismic:gen`; Slice Machine is gone, deprecated by
  Prismic 2026-09-18). Edit a model's JSON, regenerate, commit both; the
  `prismic-codegen` job fails a PR whose generated files are stale. Both are in
  `.prettierignore`. The types file sits at the project root, outside SvelteKit's
  `src/**` include, so `src/app.d.ts` imports it. Run by an agent, the CLI
  refuses without `--task-id` and `--user-intent`, so an agent runs
  `pnpm exec prismic task-id` once, then
  `pnpm exec prismic gen types --task-id <id> --user-intent "<the ask>"` and the
  same for `gen slice-index`. Never `prismic push` or `prismic pull`: both
  delete to match, and this site's repository is shared (next point).
- **Where things live.** Most of the UI is plain components under
  `src/lib/components/`, not slices — `src/lib/slices/` holds exactly one,
  `RichText`. The homepage is hand-built at
  `src/routes/[[preview=preview]]/+page.svelte`; Prismic drives `[uid]`.
- **The fork still shows.** `README.md` is the wireframer's, not this site's,
  and `prismic.config.json` still names the `reddoor-wireframer`
  repository, Reddoor's SHARED wireframe repository: other projects use it too,
  so it can hold models this repo does not have. The fleet's Prismic drift sweep
  treats that name as a placeholder and skips this site by design.
  `/slice-simulator` is server-rendered (`prerender = false`) so
  `src/hooks.server.ts` can drop netlify.toml's `X-Frame-Options` there and let
  Prismic frame it. The scaffold's fourteen gallery routes (`/navs`, `/plans`,
  `/teams` and the rest) and the components only they used were deleted on
  2026-12-24; `tests/smoke/scaffold-gone.spec.ts` fails if one answers again.
- **`docs/UPGRADE_NOTES.md` is a snapshot, not current state.** Its "remaining
  work" section lists things that were finished in the same PR it describes.

## The work journal

**Every working session appends a dated entry to `docs/workJournal.md`** — what
was done and **why**, newest at the bottom, never corrected in place. Write it
as the last act of the session, not the first act of the next one.

The journal is the history of executing the build. Code says what the system
does now; the journal says what it used to do, what it cost to change, and
which beliefs turned out to be wrong. Nearly everything expensive to rediscover
lives there and nowhere else.

An entry is headed with the date, a short title, and where it landed:

```markdown
## 2026-09-04 — Both runway stages render their final frame without JS (#51, `ce46ae0`)
```

Then prose — not a bullet list of file names, which the diff already tells you.
What to put in, in rough order of value:

- **Why, over what.** The reason a thing was done survives; the diff does not
  need restating.
- **Measured numbers, exactly.** "The comp's open mask is 2696×2352 on an 860px
  band — 2.735× the band's height, so a 390×664 phone needs ~534%" is worth
  keeping. "Fixed the hero on mobile" is not.
- **Defects, named.** What broke, what it looked like, and what made it
  invisible until it wasn't.
- **What was tried and abandoned**, and what it would take to revive it. A dead
  end nobody wrote down gets walked twice.
- **Beliefs corrected on contact.** The design assumption that turned out false
  is usually the most valuable line in the entry.
- **Honest accounting.** If a win came from somewhere other than the change
  that claimed it, say so — that is exactly what someone will otherwise
  over-invest in next.

**History is never edited to be right.** An entry that stops being true is not
rewritten; a later entry corrects it, and says which one it corrects. The
journal is a record of what was believed at the time, and that record is most
useful precisely where it was wrong. Fixing the past in place destroys the only
evidence of how the mistake was made.

The one edit an old entry may take is a **forward pointer**: one line directly
under its heading naming the entry that overturned it — `> Superseded in part by
2026-10-14 — <that entry's title>.` It asserts nothing new and retracts nothing,
so the record of what was believed survives whole; it only stops a reader who
lands on the old paragraph from leaving with the old answer. Without it the rule
above is half a mechanism: the correction exists at the bottom of the file, and
nothing points to it from where a reader actually arrives.

If a session produced nothing worth an entry, that is itself worth one line.
