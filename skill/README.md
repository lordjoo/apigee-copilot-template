# apigee-proxy-builder skill

A portable skill that grounds **Claude Code** and **Codex** on this `apigee-schemas` kit, so the
agent authors complete, validated Apigee proxy bundles instead of guessing element names or using
the wrong product's features.

The skill source lives in two places in this repo:

| Agent | Source file |
| --- | --- |
| Claude Code | [`.claude/skills/apigee-proxy-builder/SKILL.md`](../.claude/skills/apigee-proxy-builder/SKILL.md) |
| Codex | [`.codex/prompts/apigee-proxy-builder.md`](../.codex/prompts/apigee-proxy-builder.md) |

Both point at the kit via `$KIT` (the repo root), discovered from the `$APIGEE_SCHEMAS`
environment variable, a nearby `apigee-schemas/` folder, or by asking you.

## Prerequisites

- The `apigee-schemas` repo cloned somewhere on disk (this repo).
- Node.js (for the validator CLI in `tools/`).
- Claude Code and/or the Codex CLI installed.

## Install

### Option A — scripts (recommended)

From the repo root:

```bash
# macOS / Linux / Git Bash
./skill/install.sh            # both agents
./skill/install.sh claude     # Claude only
./skill/install.sh codex      # Codex only
```

```powershell
# Windows PowerShell
./skill/install.ps1           # both agents
./skill/install.ps1 claude    # Claude only
./skill/install.ps1 codex     # Codex only
```

The script copies the skill into your user config and prints the command to set
`APIGEE_SCHEMAS` so the agent can find the schemas and validator.

### Option B — manual

**Claude Code** — copy the skill folder into your skills directory:

- User-level (all projects): `~/.claude/skills/apigee-proxy-builder/SKILL.md`
- Project-level (one repo): `<project>/.claude/skills/apigee-proxy-builder/SKILL.md`

```bash
mkdir -p ~/.claude/skills/apigee-proxy-builder
cp .claude/skills/apigee-proxy-builder/SKILL.md ~/.claude/skills/apigee-proxy-builder/
```

**Codex** — copy the prompt into your Codex prompts directory:

```bash
mkdir -p ~/.codex/prompts
cp .codex/prompts/apigee-proxy-builder.md ~/.codex/prompts/
```

(Codex also auto-reads `AGENTS.md` from any project root, so within this repo the rules apply
without installing anything.)

### Point the skill at the kit

So the agent can run the validator and read the schemas, set `APIGEE_SCHEMAS` to this repo's
path:

```bash
# macOS / Linux — add to ~/.bashrc or ~/.zshrc
export APIGEE_SCHEMAS="/path/to/apigee-schemas"
```

```powershell
# Windows — persists for new terminals
setx APIGEE_SCHEMAS "D:\path\to\apigee-schemas"
```

Then build the validator once:

```bash
cd "$APIGEE_SCHEMAS/tools" && npm install
```

## Use

- **Claude Code:** start a session and ask it to build/validate an Apigee proxy — the skill
  triggers on Apigee work automatically. You can also invoke it explicitly with
  `/apigee-proxy-builder`.
- **Codex:** run the prompt with `/apigee-proxy-builder` (custom prompts appear by filename).

## Update / uninstall

Re-run the install script to update. To uninstall, delete the copied files:

```bash
rm -rf ~/.claude/skills/apigee-proxy-builder
rm -f  ~/.codex/prompts/apigee-proxy-builder.md
```
