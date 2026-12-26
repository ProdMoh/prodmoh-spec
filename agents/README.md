# Instructions for coding agents

The same instructions, packaged for each tool. For most projects, `AGENTS.md` is all you need.

| Tool | What to do |
|---|---|
| Several tools, or not sure | Add the contents of [AGENTS.md](AGENTS.md) to `AGENTS.md` in the root of your repository |
| Claude Code | [Install the plugin](../README.md#use-it-in-claude-code), or add the instructions by hand. Claude Code reads `AGENTS.md` if there is no `CLAUDE.md`. If you have a `CLAUDE.md`, add the line `@AGENTS.md` to it |
| Cursor | It reads `AGENTS.md`. To load the instructions only when relevant, copy [prodmoh-spec.mdc](cursor/prodmoh-spec.mdc) to `.cursor/rules/` instead |
| GitHub Copilot | Support for `AGENTS.md` depends on where you use Copilot. If yours does not read it, add [copilot-instructions.md](copilot-instructions.md) to `.github/copilot-instructions.md` |

If you already have one of these files, add to it. Do not replace it.

Tools change how they read these files. This was checked against their documentation in December 2026.

Agents do not always follow instructions. Keep your usual code review, tests and permissions.
