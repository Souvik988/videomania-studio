#!/usr/bin/env bash
# ChatGPT image bridge WITH reference images (likeness, style, character consistency).
#
#   gpt_image_ref.sh "<prompt>" <out.png> --ref photo.png [--ref hero.png ...] [--size 1024x1536]
#
# Same route as ~/.claude/skills/gpt-image-bridge (codex CLI + ChatGPT subscription, no API key), but the
# reference images are attached to the codex prompt with `codex exec -i`. Use it for:
#   - a mascot from the user's photo (likeness): --ref the photo
#   - pose sheets that keep the same character: --ref the approved hero design (and the photo)
#   - plates that match an approved style frame: --ref the style frame
# Calls take 4-6 min; run in the background. Only send a person's photo when they gave it for this purpose.
set -euo pipefail
[[ $# -lt 2 ]] && { echo 'usage: gpt_image_ref.sh "<prompt>" <out.png> --ref img [--ref img] [--size WxH]' >&2; exit 2; }
prompt="$1"; out="$2"; shift 2
size=""; refs=()
while [[ $# -gt 0 ]]; do
  case "$1" in
    --size) size="$2"; shift 2 ;;
    --ref) refs+=("$1" "$2"); shift 2 ;;
    *) echo "unknown arg: $1" >&2; exit 2 ;;
  esac
done
out_dir="$(cd "$(dirname "$out")" && pwd)"; out="$out_dir/$(basename "$out")"
workdir="$(mktemp -d "${TMPDIR:-/tmp}/gpt-image-ref.XXXXXX")"; log="${workdir}.log"
cw="$workdir"; command -v cygpath >/dev/null 2>&1 && cw="$(cygpath -m "$workdir")"
# copy refs into the workdir as PNG (codex reads png/jpg reliably; webp is converted)
args=(); i=0
for ((k = 1; k < ${#refs[@]}; k += 2)); do
  src="${refs[$k]}"; dst="$workdir/ref_$i.png"; i=$((i + 1))
  ffmpeg -v error -y -i "$src" "$dst"
  p="$dst"; command -v cygpath >/dev/null 2>&1 && p="$(cygpath -m "$dst")"
  args+=(-i "$p")
done
size_line=""; [[ -n "$size" ]] && size_line="
SIZE: ${size}"
full="Use your image_generation tool to create ONE image. The attached image(s) are references: follow them for likeness, character design and style as the prompt says.

PROMPT: ${prompt}${size_line}

Requirements:
- You MUST call the image_generation tool (pass the attached reference images to it if it accepts them).
- Do NOT write a script or fabricate a PNG any other way.
- Save the result as out.png in your current working directory (relative path out.png).
- Reply with only the file name."
run_image() {
  codex exec "$@" --skip-git-repo-check -s workspace-write -C "$cw" "${args[@]}" -- "$full" </dev/null >"$log" 2>&1
}

session_result() {
  local session codex_dir
  session="$(sed -nE 's/^session id: ([0-9a-fA-F-]{36})\r?$/\1/p' "$log" | tail -n 1)"
  [[ -n "$session" ]] || return 1
  codex_dir="${CODEX_HOME:-$HOME/.codex}"
  if command -v cygpath >/dev/null 2>&1; then codex_dir="$(cygpath -u "$codex_dir")"; fi
  local candidates=("$codex_dir/generated_images/$session/"*.png)
  # Trust the current Codex session only, and require an unambiguous image.
  [[ ${#candidates[@]} -eq 1 && -s "${candidates[0]}" ]] && printf '%s\n' "${candidates[0]}"
}

model_args=()
if [[ -n "${VM_IMAGE_MODEL:-}" ]]; then model_args=(--model "$VM_IMAGE_MODEL"); fi
run_image "${model_args[@]}" || true
f="$workdir/out.png"
if [[ ! -s "$f" ]]; then f="$(session_result || true)"; fi

# Retry only a rejected coding-model selection, which stops before generation.
if [[ ! -s "$f" && -z "${VM_IMAGE_MODEL:-}" ]] && grep -q '"code":"model_not_found"' "$log"; then
  model="$(codex debug models 2>/dev/null | node -e '
    const models = JSON.parse(require("fs").readFileSync(0, "utf8")).models;
    const visible = models.filter(m => m.visibility === "list" && m.supported_in_api !== false);
    if (visible[0]) process.stdout.write(visible[0].slug);
  ' || true)"
  if [[ -n "$model" ]]; then
    run_image --model "$model" || true
    f="$workdir/out.png"
    if [[ ! -s "$f" ]]; then f="$(session_result || true)"; fi
  fi
fi
if [[ ! -s "$f" ]]; then
  echo "gpt_image_ref: no image produced; log: $log" >&2
  tail -n 20 "$log" >&2
  exit 1
fi
cp "$f" "$out"
echo "$out"
