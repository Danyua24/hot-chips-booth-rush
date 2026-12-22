# How Booth Rush was made: an AI writes, WebStorm checks

Booth Rush was directed by one person, Danylo Pshenychnyi. An AI agent, Claude Code, wrote the code. JetBrains WebStorm was the second opinion. This page says plainly what each one did.

## Who did what

| | Job |
|---|---|
| Danylo | Chose the event, set the limits, approved every account, licence and publication |
| Claude Code | Rules, drawing, sound, screens, tests, fixes, this text |
| WebStorm 2026.3.2 | Opened the project, inspected all code, and now acts as the check the agent has to pass |

The first playable version existed before WebStorm was opened. WebStorm did not generate code. Junie and JetBrains AI were not used.

## The problem

An AI agent is a poor judge of its own code. The first version passed its 8 tests and a 400-round soak, so the agent had no reason to look again. WebStorm did not share that confidence.

## What WebStorm found

**Code > Inspect Code** on the whole project returned 155 findings, 4 of them errors. The useful ones:

| Finding | Fix |
|---|---|
| 65 calls with missing arguments, almost all in five shared drawing helpers | The optional line colour is now an explicit default |
| CSS variables used but never defined at the root | Default values added, so a card still has a colour if the script fails |
| Two font rules without a general fallback | Fallback fonts added: a booth PC may not have the first choice |
| An ignored promise when leaving full screen | A refused request is now handled |
| Unused values, a redundant variable, incomplete JSDoc | Removed or completed |

None of these was a visible bug in our tests. They were weak spots on a machine that has to run all day without staff.

## Turning the inspection into a gate

Clicking through a window does not suit an agent, so the same inspections now run from the command line:

```
npm run inspect
```

It starts WebStorm's own `inspect` tool with the profile in `.idea/`, reads the JSON report, prints file and line, and exits with an error if anything new appears. A run takes about half a minute. The agent edits, runs the tests, runs the inspections, and repeats until both are clean.

## Two lessons worth stealing

**Check that the checker looked.** After the first round of fixes the report came back exactly the same: 138 findings, on the old line numbers. The command-line run had reused its cached copy of the files. Every run now starts with a fresh system folder, and the count fell to 44.

**Name the noise instead of hiding it.** The findings that remain are false alarms: CSS classes added from JavaScript, and Node names in a project with no dependencies. They are listed by name in [`tools/inspect.cjs`](tools/inspect.cjs) and still counted in the output. Switching the inspections off would have hidden the next real one.

## What was checked, and what was not

- 8 tests: rules, seat fairness, 400 full bot rounds.
- More than 25 rounds in a row in a browser with simulated players and no faults.
- Joining and diving with four simulated gamepads, touch input, CSV export.
- Not tested yet: real gamepads, a real touch screen, a public booth, a crowd.
