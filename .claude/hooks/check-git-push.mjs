// git push を実行前に調べるフック（PreToolUse）。
// - 強制push、main / master への直接push、全ブランチの一括pushは止める
// - それ以外の push は、必ず人に確認する
// 判定できずに異常終了した場合は、settings.json の onFailure: "block" により実行を止める。
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const PROTECTED = new Set(["main", "master"]);
const WRAPPERS = new Set(["command", "env", "exec", "nohup", "sudo", "time", "then", "do", "else", "if", "while", "until", "!", "{", "&"]);
const SHELLS = new Set(["sh", "bash", "zsh", "dash", "eval"]);
const GIT_OPTIONS_WITH_VALUE = new Set(["-C", "-c", "--git-dir", "--work-tree", "--namespace", "--config-env", "--exec-path"]);
const PUSH_OPTIONS_WITH_VALUE = new Set(["-o", "--push-option", "--receive-pack", "--exec", "--repo"]);

const baseName = (word) => word.split(/[\\/]/).pop().replace(/\.exe$/i, "");

// ヒアドキュメントの本文は文章なので、調べる対象から外す
function stripHeredocs(source) {
  return source.replace(/<<-?\s*(['"]?)([A-Za-z_]\w*)\1([^\n]*)\n[\s\S]*?\n[ \t]*\2(?=\s|\)|$)/g, "$3");
}

// シェルの文字列を、コマンドごとの単語の配列に分ける。$( ) と ` ` の中身も別のコマンドとして返す
function splitCommands(source) {
  const commands = [];
  let words = [];
  let word = null;
  const endWord = () => { if (word !== null) words.push(word); word = null; };
  const endCommand = () => { endWord(); if (words.length) commands.push(words); words = []; };
  const add = (text) => { word = (word ?? "") + text; };

  // source[start] から始まる置換の中身を取り出し、終わりの位置を返す
  const substitution = (start) => {
    if (source[start] === "`") {
      const end = source.indexOf("`", start + 1);
      const stop = end < 0 ? source.length : end;
      commands.push(...splitCommands(source.slice(start + 1, stop)));
      return stop;
    }
    let depth = 0;
    let i = start + 1;
    for (; i < source.length; i++) {
      if (source[i] === "(") depth++;
      else if (source[i] === ")" && --depth === 0) break;
    }
    commands.push(...splitCommands(source.slice(start + 2, i)));
    return i;
  };
  const startsSubstitution = (i) => source[i] === "`" || (source[i] === "$" && source[i + 1] === "(");

  for (let i = 0; i < source.length; i++) {
    const c = source[i];
    if (c === "\\") {
      if (source[i + 1] === "\n") i++;
      else if (i + 1 < source.length) add(source[++i]);
    } else if (c === "'") {
      const end = source.indexOf("'", i + 1);
      const stop = end < 0 ? source.length : end;
      add(source.slice(i + 1, stop));
      i = stop;
    } else if (c === '"') {
      add("");
      for (i++; i < source.length && source[i] !== '"'; i++) {
        if (source[i] === "\\" && i + 1 < source.length) add(source[++i]);
        else if (startsSubstitution(i)) { i = substitution(i); add("$"); }
        else add(source[i]);
      }
    } else if (startsSubstitution(i)) {
      i = substitution(i);
      add("$");
    } else if (c === "#" && word === null) {
      while (i + 1 < source.length && source[i + 1] !== "\n") i++;
    } else if (c === ">" || c === "<") {
      if (/^\d+$/.test(word ?? "")) word = null;
      endWord();
      while (/[<>&|]/.test(source[i + 1] ?? "")) i++;
      while (/[ \t]/.test(source[i + 1] ?? "")) i++;
      while (i + 1 < source.length && !/[\s;|&()<>]/.test(source[i + 1])) i++;
    } else if (/[;|&()\n]/.test(c)) {
      endCommand();
    } else if (/\s/.test(c)) {
      endWord();
    } else {
      add(c);
    }
  }
  endCommand();
  return commands;
}

function currentPushTarget(dir) {
  const git = (...args) => {
    try {
      return execFileSync("git", ["-C", dir, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
    } catch {
      return "";
    }
  };
  const branch = git("symbolic-ref", "--short", "HEAD");
  const push = git("for-each-ref", "--format=%(push:lstrip=3)", `refs/heads/${branch}`);
  return [branch, push].filter(Boolean);
}

function checkPush(args, dir) {
  const positional = [];
  let repoOption = false;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (PUSH_OPTIONS_WITH_VALUE.has(arg)) {
      if (arg === "--repo") repoOption = true;
      i++;
    } else if (/^--(forc|mirror)/.test(arg) || /^-[a-np-zA-Z]*f/.test(arg)) {
      return "強制pushは禁止です。";
    } else if (/^--(all|branches)$/.test(arg)) {
      return "全ブランチの一括pushは、mainを含むため禁止です。";
    } else if (arg.startsWith("--repo=")) {
      repoOption = true;
    } else if (!arg.startsWith("-")) {
      positional.push(arg);
    }
  }
  const refspecs = repoOption ? positional : positional.slice(1);
  if (refspecs.some((ref) => ref.startsWith("+"))) return "強制push（+ 付きの指定）は禁止です。";

  const targets = refspecs.length
    ? refspecs.flatMap((ref) => {
        const target = ref.split(":").pop().replace(/^(refs\/)?heads\//, "");
        return target === "HEAD" || target === "@" ? currentPushTarget(dir).slice(0, 1) : [target];
      })
    : currentPushTarget(dir);
  if (targets.some((target) => PROTECTED.has(target) || target.includes("*"))) return "mainへの直接pushは禁止です。作業用ブランチをpushしてPRを作ってください。";
  return null;
}

// 戻り値: { found: pushがあったか, reason: 止める理由 }
function inspect(source, startDir) {
  let dir = startDir;
  let found = false;
  for (const words of splitCommands(stripHeredocs(source))) {
    let i = 0;
    while (i < words.length && (WRAPPERS.has(words[i]) || /^[A-Za-z_]\w*=/.test(words[i]) || (i > 0 && words[i].startsWith("-")))) i++;
    const name = baseName(words[i] ?? "");
    const args = words.slice(i + 1);

    if (name === "cd" && args[0]) dir = resolve(dir, args[0]);

    if (SHELLS.has(name)) {
      const flag = args.findIndex((arg) => /^-[a-z]*c$/.test(arg));
      const inner = name === "eval" ? args.join(" ") : flag >= 0 ? args[flag + 1] : "";
      const result = inspect(inner ?? "", dir);
      if (result.reason) return result;
      found ||= result.found;
    }

    if (name !== "git") continue;
    let gitDir = dir;
    let j = 0;
    while (j < args.length && args[j].startsWith("-")) {
      if (args[j] === "-C") gitDir = resolve(gitDir, args[j + 1] ?? "");
      j += GIT_OPTIONS_WITH_VALUE.has(args[j]) ? 2 : 1;
    }
    if (args[j] !== "push") continue;
    found = true;
    const reason = checkPush(args.slice(j + 1), gitDir);
    if (reason) return { found, reason };
  }
  return { found, reason: null };
}

const input = JSON.parse(readFileSync(0, "utf8"));
const { found, reason } = inspect(input.tool_input?.command ?? "", input.cwd ?? process.cwd());

if (found) {
  console.log(JSON.stringify({
    hookSpecificOutput: {
      hookEventName: "PreToolUse",
      permissionDecision: reason ? "deny" : "ask",
      permissionDecisionReason: reason
        ? `${reason}必要な場合は、人が自分のターミナルで実行します。`
        : "リモートへpushします。内容を確認してください。",
    },
  }));
}
