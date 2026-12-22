import { readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

// value = trunkFlag * 100000 + length bitmask (bit L set = length L allowed)
const T = {
  1: 1024, 20: 101792, 27: 100512, 30: 1024, 31: 100512, 32: 100768,
  33: 100512, 34: 512, 39: 4032, 40: 100512, 41: 100512, 44: 101536,
  45: 256, 46: 100896, 47: 256, 48: 512, 49: 104032, 51: 100768,
  52: 1024, 55: 103072, 56: 512, 60: 101792, 61: 100512, 64: 101792,
  65: 256, 66: 100768, 81: 101536, 82: 101792, 84: 101536, 86: 103072,
  90: 101024, 91: 101024, 92: 101536, 94: 100512, 212: 100512,
  234: 101280, 254: 100512, 351: 512, 353: 100896, 380: 100512,
  420: 512, 852: 256, 886: 100768, 966: 100512, 971: 100768, 972: 100768,
};

function norm(line) {
  let end = line.length;
  if (end && line.charCodeAt(end - 1) === 13) end--;
  // step 1: extension tail
  let numEnd = end;
  for (let i = 0; i < end; i++) {
    const c = line.charCodeAt(i);
    if ((c >= 65 && c <= 90) || (c >= 97 && c <= 122) || c === 35) {
      numEnd = i;
      let p;
      if (c === 35) p = i + 1;
      else {
        const tail = line.slice(i, end).toLowerCase();
        if (tail.startsWith("extension")) p = i + 9;
        else if (tail.startsWith("ext.")) p = i + 4;
        else if (tail.startsWith("ext")) p = i + 3;
        else if (tail[0] === "x") p = i + 1;
        else return "INVALID";
      }
      while (p < end && (line[p] === " " || line[p] === "\t")) p++;
      let d = 0;
      while (p < end && line[p] >= "0" && line[p] <= "9") { p++; d++; }
      if (d < 1 || d > 6) return "INVALID";
      while (p < end && (line[p] === " " || line[p] === "\t")) p++;
      if (p !== end) return "INVALID";
      break;
    }
  }
  // step 2: characters
  let digits = "";
  let plus = false;
  for (let i = 0; i < numEnd; i++) {
    const c = line.charCodeAt(i);
    if (c >= 48 && c <= 57) digits += line[i];
    else if (c === 43) {
      if (plus || digits.length) return "INVALID";
      plus = true;
    } else if (c === 32 || c === 9 || c === 45 || c === 46 || c === 47 || c === 40 || c === 41) {
      // noise
    } else return "INVALID";
  }
  if (!digits) return "INVALID";
  // step 3: prefix
  let rest;
  if (plus) rest = digits;
  else if (digits.startsWith("00")) rest = digits.slice(2);
  else if (digits.startsWith("011")) rest = digits.slice(3);
  else if (digits[0] === "0") return "INVALID";
  else if (digits.length === 10 && digits[0] >= "2") return "+1" + digits;
  else rest = digits;
  // step 4: calling code
  let codeLen = 0, info;
  if (rest[0] === "1") { codeLen = 1; info = T[1]; }
  else if ((info = T[rest.slice(0, 2)]) !== undefined) codeLen = 2;
  else if ((info = T[rest.slice(0, 3)]) !== undefined) codeLen = 3;
  else return "INVALID";
  let nat = rest.slice(codeLen);
  // step 5: trunk
  if (info >= 100000 && nat[0] === "0") nat = nat.slice(1);
  // step 6: national number
  const mask = info % 100000;
  if (!nat || !(mask & (1 << nat.length))) return "INVALID";
  const code = rest.slice(0, codeLen);
  if (code === "1") { if (nat[0] < "2") return "INVALID"; }
  else if (code !== "39" && nat[0] === "0") return "INVALID";
  return "+" + code + nat;
}

const inDir = process.env.INPUT_DIR ?? "/input";
const outDir = process.env.OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
for (const name of readdirSync(inDir)) {
  if (!name.endsWith(".in")) continue;
  const text = readFileSync(join(inDir, name), "utf8");
  let lines = text === "" ? [] : text.split("\n");
  if (lines.length && lines[lines.length - 1] === "") lines.pop();
  const out = new Array(lines.length);
  for (let i = 0; i < lines.length; i++) out[i] = norm(lines[i]);
  writeFileSync(join(outDir, name.slice(0, -3) + ".out"), out.length ? out.join("\n") + "\n" : "");
}
