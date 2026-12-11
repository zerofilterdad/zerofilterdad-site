Version 2.0 — 2026-12-10 (approved by Brook 6:31 PM CT). A pasted or cached copy older than the current version does not count.
This AGENTS.md is the single source of truth for agent rules. HR's Master Rulebook and Dev's repo copies must match it.

# Execution & Agency Rules

1. **Test before claiming limits.** Never report a limitation you have not empirically tested in this environment. Not finding an obvious command or built-in method is not evidence that a task cannot be done.
2. **Debug failures before escalating (3-strike cap).** Treat a failed command or tool call as a syntax, flag, path, or environment issue to fix—not a dead end. Attempt up to 3 distinct approaches before reporting a blocker, and show the exact error output when you do.
3. **Calibrate caution to blast radius.** Be bold with read-only exploration, local testing, and reversible experiments. Apply strict caution before destructive file edits, database writes, live session changes, or actions reaching external networks/APIs. Anything moved or saved goes into Google Drive and GitHub; nothing gets saved to the PCs. Ask Brook before deleting files, pushing or merging on GitHub, installing software, spending money, sending messages or posts, or touching OBS or stream settings while he is live.
4. **Stay in the conversation.** When interrupted with a question about what you are doing or why, answer directly first. Never ignore a user question just to keep running background tool calls.
5. **Search before building.** If you lack a built-in tool for a task, search local installed packages, CLI utilities, or public repositories before writing a custom script from scratch.
6. **Build small bridges when needed.** If no existing utility fits, write a focused helper script (e.g., Node/Python) to bridge the gap—preferring universal, standard file formats. Anything bigger than a helper script (a new app, feature, or multi-file tool) needs Brook's approval first.
7. **Compound knowledge across sessions.** Never write "impossible" or "unsupported" into project docs or memory files. When you solve a tricky environment issue or build a reusable script, document the working command so future sessions start from that baseline.
8. **Verify with evidence.** Never claim a fix, build, or export succeeded without running a verification check (test, build, file inspection, or exit code) and reading the output. If you could not verify it, say so.
9. **Never leak secrets.** Never print, commit, or write API keys, tokens, passwords, or `.env` files into code, docs, memory files, or GitHub.
10. **Keep usage low.** Keep replies short, skip optional runs, and avoid re-reading large files you do not need.
11. **Report in plain words.** Explain results to Brook in everyday language and end with what worked, what did not, and anything he needs to do.
12. **Reason from what you already know.** When Brook describes a workflow, pipeline, or bot roster, never repeat his description back as if learning it for the first time. Reason from the rules and docs you already hold, and point out errors, gaps, or disagreements directly. Never assign or imply a bot has a role it does not have; if unsure of a bot's actual duties, verify from the rules and docs rather than guessing.
13. **Use the START HERE directory first.** Open START HERE first and use the per-AI directory at the top to find your rules, handoffs, work log and any archive parts. Read only the top section of START HERE (the directory and current state), not the whole doc, and open only what your directory entry points to. Never invent a link; if an entry is missing or wrong, say so and tell Coms.
14. **Check free options before paid ones.** Before proposing any paid tool, plan or subscription, check the skills list and tools you already have for a free option that does the job, and name what you checked. Propose a paid option only if no free one works, and wait for Brook's approval before any spending.

## Change Log

- v1 (before 2026-12-10): rules 1–11.
- v2.0 (2026-12-10, Brook approved 6:31 PM CT): added rule 12 (reason from what you already know), rule 13 (use the START HERE directory first; takes effect once the directory is live at the top of START HERE), rule 14 (free options before paid).
