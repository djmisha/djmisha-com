import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// Built without a single literal so this file is not a match for the scan.
const removedCopy = ['djmisha', 'mail.grokbot.com'].join('@');

const skipDirs = new Set(['.git', 'node_modules', 'dist', 'coverage', '.astro']);
const binaryExt = new Set([
  '.jpg',
  '.jpeg',
  '.png',
  '.gif',
  '.webp',
  '.ico',
  '.woff',
  '.woff2',
  '.ttf',
  '.eot',
  '.mp4',
  '.mp3',
  '.pdf',
  '.zip',
  '.gz',
]);

function read(rel) {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

function filesContaining(needle) {
  const hits = [];
  const needleBytes = Buffer.from(needle);

  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        if (!skipDirs.has(entry.name)) {
          walk(path.join(dir, entry.name));
        }
        continue;
      }
      if (!entry.isFile()) {
        continue;
      }
      if (binaryExt.has(path.extname(entry.name).toLowerCase())) {
        continue;
      }
      const filePath = path.join(dir, entry.name);
      if (fs.readFileSync(filePath).includes(needleBytes)) {
        hits.push(path.relative(root, filePath));
      }
    }
  };

  walk(root);
  return hits;
}

function hasPhp() {
  try {
    execFileSync('php', ['-r', 'exit(0);'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

describe('lead notification recipients', () => {
  const multistep = read('php/process-multistep-form.php');
  const wedding = read('php/process-wedding-planning.php');

  it('sends multi-step owner mail only to info@djmisha.com', () => {
    expect(multistep).toMatch(/\$OWNER_EMAILS\s+=\s+\['info@djmisha\.com'\];/);
    expect(multistep).toContain('foreach ($OWNER_EMAILS as $ownerAddr)');
    expect(multistep).toContain(
      "mail($ownerAddr, $ownerSubject, $ownerHtml, $ownerHeaders, '-f ' . $FROM_EMAIL)",
    );
    expect(multistep).toContain("Reply-To: \" . $data['email']");
    expect(multistep).toMatch(/\$FROM_EMAIL\s+=\s+'no-reply@djmisha\.com'/);
    expect(multistep).not.toContain(removedCopy);
    expect(multistep).not.toMatch(/['"]Cc:/i);
  });

  it('sends wedding planning mail only to info@djmisha.com', () => {
    expect(wedding).toMatch(/\$to = 'info@djmisha\.com';/);
    expect(wedding).toMatch(/\$fromEmail = 'no-reply@djmisha\.com';/);
    expect(wedding).toContain("'From: ' . $fromName . ' <' . $fromEmail . '>'");
    expect(wedding).toContain("$replyTo = 'info@djmisha.com'");
    expect(wedding).toContain("'Reply-To: ' . $replyTo");
    expect(wedding).toContain("'MIME-Version: 1.0'");
    expect(wedding).toContain("'Content-Type: text/html; charset=UTF-8'");
    expect(wedding).toContain(
      'mail($to, $subject, $body, implode("\\r\\n", $headers), \'-f \' . $fromEmail)',
    );
    expect(wedding).not.toContain(removedCopy);
    expect(wedding).not.toMatch(/['"]Cc:/i);
  });

  it('does not hardcode the removed lead copy anywhere in the repo', () => {
    expect(filesContaining(removedCopy)).toEqual([]);
  });

  it.skipIf(!hasPhp())('php -l accepts both form processors', () => {
    for (const file of [
      'php/process-multistep-form.php',
      'php/process-wedding-planning.php',
    ]) {
      const output = execFileSync('php', ['-l', path.join(root, file)], {
        encoding: 'utf8',
      });
      expect(output).toContain('No syntax errors detected');
    }
  });
});
