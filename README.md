# ProdMoh Spec

A plain Markdown format for handing product work to engineers and their coding agents.

An engineer who finds a gap in a requirements document usually asks. A coding agent may fill it with a guess and keep going. A ProdMoh Spec makes the scope, the checks and the gaps visible before the build starts.

This repository contains:

- [FORMAT.md](FORMAT.md): what goes in a spec, and the rules
- [template/prodmoh-spec.md](template/prodmoh-spec.md): a blank spec to fill in
- [examples/](examples): two complete specs, and one that is not ready
- [agents/](agents): instructions for Claude Code, Cursor and GitHub Copilot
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
```

That is a shortened extract. See the [full example](examples/team-invitations/prodmoh-spec.md).

## Use it in your project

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

## Use it with Spec Kit

[Spec Kit](https://github.com/github/spec-kit) takes a feature from specification to plan, tasks and code. A ProdMoh Spec can be the input to its first step. In your coding agent, after setting up Spec Kit:

```text
/speckit-specify Use prodmoh-specs/team-invitations/prodmoh-spec.md as the source. Keep its requirement numbers, scope limits and open questions. Do not add requirements. List anything you think is missing under "Proposed additions" for the product owner to approve.
```

Some agents write the command differently; see Spec Kit's documentation.

**Keep the whole prompt.** When we tried only "Use this file as the source", the agent added five requirements and turned an open question into a requirement.

Before planning:

1. Compare the result with the ProdMoh Spec, including any assumptions it added.
2. Ask the product owner to answer the open questions and decide on the proposed additions.
3. Add what they accept to the ProdMoh Spec first, then run the step again.

We tried this prompt once on each of the two complete examples here, with Claude Code and Spec Kit 1.5.1, in December 2026. Both kept every requirement number, acceptance criterion, scope limit and open question. We tested only this first step, not planning or code. Results can vary, and this is not an official integration.

## Create specs with ProdMoh

You can write a spec by hand. [ProdMoh](https://prodmoh.com/adlc) can also create one from a product requirements document, record its approval, and flag the approval if the scope changes later.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Licensed under [MIT](LICENSE).
