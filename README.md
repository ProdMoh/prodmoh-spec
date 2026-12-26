# ProdMoh Spec

**Give your coding agent one spec: what to build, and how your company builds it.**

ProdMoh Spec is an open source format that turns product requirements into a file AI coding agents can build from. Start with the PRD you already have, add your company's guidelines, and hand your agent one file.

Each spec tells the agent:

- **What to build:** numbered requirements
- **What to leave out:** clear limits on scope
- **How to check it:** acceptance criteria it can turn into tests
- **How your company builds:** your own rules, in your own words
- **When to ask:** open questions, so it does not have to guess

It works with Claude Code, Cursor and GitHub Copilot. A spec is a Markdown file in your repository, so there is nothing you have to install.

## Use it in Claude Code

Install the plugin from inside Claude Code (version 2.1.275 or later):

```text
/plugin install prodmoh --marketplace ProdMoh/prodmoh-spec
```

Then go from a PRD to tested code:

| Command | What it does |
|---|---|
| `/prodmoh:spec docs/my-prd.md` | Turns a PRD into a spec. Gaps become questions, not guesses |
| `/prodmoh:check my-feature` | Finds what is missing or unclear before you build |
| `/prodmoh:build FR-001` | Builds one requirement, with a test for each acceptance criterion. It follows your company guidelines, and asks if they conflict with the spec |

The plugin contains three sets of instructions and the checker. It has no background services and does not connect to ProdMoh. The checker needs Node.js 18 or later.

## What is in this repository

- [FORMAT.md](FORMAT.md): what goes in a spec, and the rules
- [template/prodmoh-spec.md](template/prodmoh-spec.md): a blank spec to fill in
- [examples/](examples): two complete specs, and one that is not ready
- [agents/](agents): instructions to copy in by hand, for Cursor, GitHub Copilot and other agents
- [plugins/prodmoh/](plugins/prodmoh): the Claude Code plugin
- [worked-example/](worked-example): what a coding agent built from one of the specs, and what it missed
- [check.cjs](check.cjs): a checker that finds missing parts

You do not need a ProdMoh account to use any of it.

## What it looks like

```markdown
# ProdMoh Spec: Team invitations

- **Approval:** Approved by the product owner, 2026-12-01

## Out of scope

- Bulk invitations

## Requirements

- **FR-001:** Show pending, delivered and failed invitations
- **FR-002:** Let an admin resend a failed invitation

## Acceptance criteria

- **FR-002:** Given a failed invitation, when an admin selects Resend, then one new email is sent

## Open questions

- How many times can one invitation be resent?

## Company guidelines

- Ask before adding a new dependency
```

That is a shortened extract. See the [full example](examples/team-invitations/prodmoh-spec.md).

## Use it with other agents

1. Copy the template to `prodmoh-specs/<feature-name>/prodmoh-spec.md` in your repository, and fill it in.
2. Copy `check.cjs` into your repository and run it. It needs Node.js 18 or later and nothing else.

   ```bash
   node check.cjs prodmoh-specs
   ```

3. Give your coding agent the instructions in [agents/](agents).
4. Ask for work by requirement number:

   > Implement FR-002 from the team-invitations spec, with a test for each acceptance criterion.

## What the checker does

It reports two kinds of finding.

| Finding | Meaning | Examples |
|---|---|---|
| Problem | The spec is missing something a builder needs | No acceptance criteria, no out-of-scope section, a requirement number used twice |
| Warning | A person should look before work starts | Open questions, no current approval, a requirement with no matching criterion |

It exits with `0` when there are no problems, `1` when there are, and `2` when it cannot read a spec. Add `--strict` to treat warnings as problems.

**It checks structure, not judgement.** It cannot tell you whether a requirement is right, clear or worth building.

## Create specs with ProdMoh

You can write a spec by hand. [ProdMoh](https://prodmoh.com/adlc) can also create one from a product requirements document, add your company guidelines, record its approval, and flag the approval if the scope changes later.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Licensed under [MIT](LICENSE).
