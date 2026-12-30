import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const helper = path.join(root, 'php/wedding-thread.php');
const contactProcessor = path.join(root, 'php/process-multistep-form.php');
const weddingProcessor = path.join(root, 'php/process-wedding-planning.php');
const ownerTemplate = path.join(
  root,
  'php/templates/mscf-owner-notification.php',
);

function hasPhp() {
  try {
    execFileSync('php', ['-r', 'exit(0);'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

function makeTempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'wedding-thread-'));
}

function writeConfig(dir, token = 'test-admin-token-not-real') {
  const configPath = path.join(dir, 'client-events-config.php');
  fs.writeFileSync(
    configPath,
    `<?php\nreturn [\n    'admin_api_token' => ${JSON.stringify(token)},\n    'ip_hash_salt' => 'test-ip-hash-salt',\n];\n`,
  );
  return configPath;
}

function writeSendmailStub(dir) {
  const stubPath = path.join(dir, 'capture-sendmail.sh');
  const captureDir = path.join(dir, 'captured');
  fs.mkdirSync(captureDir);
  fs.writeFileSync(
    stubPath,
    `#!/bin/bash
n=$(ls -1 ${JSON.stringify(captureDir)} | wc -l)
cat > ${JSON.stringify(captureDir)}/msg-$n.eml
`,
  );
  fs.chmodSync(stubPath, 0o755);
  return { stubPath, captureDir };
}

function readCaptured(captureDir) {
  return fs
    .readdirSync(captureDir)
    .sort()
    .map((name) => fs.readFileSync(path.join(captureDir, name), 'utf8'));
}

function runPhp(script, { env = {}, sendmailPath, allowFailure = false } = {}) {
  const runnerPath = path.join(
    os.tmpdir(),
    `wedding-thread-${process.pid}-${Math.random().toString(16).slice(2)}.php`,
  );
  fs.writeFileSync(runnerPath, script);
  const args = ['-d', 'display_errors=1'];
  if (sendmailPath) {
    args.push('-d', `sendmail_path=${sendmailPath}`);
  }
  args.push(runnerPath);
  try {
    return execFileSync('php', args, {
      cwd: root,
      encoding: 'utf8',
      env: { ...process.env, ...env },
    });
  } catch (error) {
    if (allowFailure && typeof error.stdout === 'string' && error.stdout) {
      return error.stdout;
    }
    throw error;
  } finally {
    fs.unlinkSync(runnerPath);
  }
}

function headerValue(message, name) {
  const match = message.match(new RegExp(`^${name}:\\s*(.*)$`, 'im'));
  return match ? match[1].trim() : '';
}

function contactPayload(overrides = {}) {
  return {
    name: 'Jane Doe',
    email: 'jane@example.com',
    phone: '(619) 555-0100',
    venue: 'The Pearl',
    date_time: 'June 15, 2027 at 5:00 PM',
    attendance: '150',
    service: 'Wedding',
    vibes: ['Epic'],
    message: 'Looking forward to it.',
    event_type: 'wedding',
    wedding_package: 'signature',
    website: '',
    form_loaded_at: Math.floor(Date.now() / 1000) - 10,
    ...overrides,
  };
}

function weddingPayload(overrides = {}) {
  return {
    name: 'Jane Doe',
    website: '',
    parts_of_day: ['reception'],
    timeline_reception_dinner_start: '18:30',
    timeline_reception_dinner_end: '20:00',
    timeline_reception_dinner_touched: 'false',
    timeline_dance_party_start: '20:00',
    timeline_dance_party_end: '22:00',
    timeline_dance_party_touched: 'false',
    space_type: ['ballroom'],
    key_moments: ['first_dance'],
    key_moments_other_enabled: 'no',
    mc_style: 'light_professional',
    coordinator: 'diy',
    dancers: ['mixed_generations'],
    meeting_day: 'thursday',
    ...overrides,
  };
}

function postContact(payload, { configPath, sendmailPath }) {
  return runPhp(
    `<?php
error_reporting(E_ALL);
ini_set('display_errors', '1');
$_SERVER['REQUEST_METHOD'] = 'POST';
$_SERVER['HTTP_HOST'] = 'localhost';
$_SERVER['HTTP_ORIGIN'] = 'http://localhost';
$_POST = json_decode(${JSON.stringify(JSON.stringify(payload))}, true);
include ${JSON.stringify(contactProcessor)};
`,
    {
      env: configPath ? { CLIENT_EVENTS_CONFIG: configPath } : {},
      sendmailPath,
      allowFailure: true,
    },
  );
}

function postWedding(payload, { configPath, sendmailPath }) {
  return runPhp(
    `<?php
error_reporting(E_ALL);
ini_set('display_errors', '1');
$_SERVER['REQUEST_METHOD'] = 'POST';
$_POST = json_decode(${JSON.stringify(JSON.stringify(payload))}, true);
include ${JSON.stringify(weddingProcessor)};
`,
    {
      env: configPath
        ? { CLIENT_EVENTS_CONFIG: configPath }
        : { CLIENT_EVENTS_CONFIG: path.join(os.tmpdir(), 'missing-client-events-config.php') },
      sendmailPath,
      allowFailure: true,
    },
  );
}

describe('wedding planning mail threading', () => {
  it.skipIf(!hasPhp())('php -l accepts the threading helper and handlers', () => {
    for (const file of [
      'php/wedding-thread.php',
      'php/process-multistep-form.php',
      'php/process-wedding-planning.php',
      'php/templates/mscf-owner-notification.php',
    ]) {
      const output = execFileSync('php', ['-l', path.join(root, file)], {
        encoding: 'utf8',
      });
      expect(output).toContain('No syntax errors detected');
    }
  });

  it.skipIf(!hasPhp())(
    'encrypts a short authenticated reference that cannot be read without the key',
    () => {
      const dir = makeTempDir();
      const configPath = writeConfig(dir);
      const output = runPhp(
        `<?php
require ${JSON.stringify(helper)};
$prepared = wtPrepareOwnerThread('jane@example.com');
$resolved = wtResolveThreadRef($prepared['ref'] ?? '');
$otherKey = hash_hkdf('sha256', 'different-token', 32, WT_HKDF_INFO, WT_HKDF_SALT);
$wrong = wtDecryptThreadRef($otherKey, $prepared['ref'] ?? '');
echo json_encode([
    'prepared' => $prepared,
    'resolved' => $resolved,
    'wrong' => $wrong,
    'token' => $prepared['ref'] ?? '',
    'added' => strlen('&ref=' . ($prepared['ref'] ?? '')),
], JSON_UNESCAPED_SLASHES);
`,
        { env: { CLIENT_EVENTS_CONFIG: configPath } },
      );
      const result = JSON.parse(output);
      expect(result.prepared.message_id).toMatch(
        /^<[a-f0-9]{32}@djmisha\.com>$/,
      );
      expect(result.resolved).toEqual({
        message_id: result.prepared.message_id,
        email: 'jane@example.com',
      });
      expect(result.wrong).toBeNull();
      expect(result.token).not.toContain('jane@example.com');
      expect(result.token).not.toContain(
        Buffer.from('jane@example.com').toString('base64'),
      );
      expect(result.token).not.toContain(
        Buffer.from('jane@example.com').toString('base64url'),
      );
      expect(result.token.length).toBeGreaterThan(40);
      expect(result.token.length).toBeLessThan(180);
      expect(result.added).toBe(result.token.length + 5);
    },
  );

  it.skipIf(!hasPhp())(
    'sends matching Message-ID, In-Reply-To, References, and client Reply-To',
    () => {
      const dir = makeTempDir();
      const configPath = writeConfig(dir);
      const contactMail = writeSendmailStub(dir);
      const contactOutput = postContact(contactPayload(), {
        configPath,
        sendmailPath: contactMail.stubPath,
      });
      expect(JSON.parse(contactOutput).success).toBe(true);

      const contactMessages = readCaptured(contactMail.captureDir);
      expect(contactMessages.length).toBeGreaterThanOrEqual(2);
      const owner = contactMessages[0];
      const confirmation = contactMessages[1];
      const messageId = headerValue(owner, 'Message-ID');
      expect(messageId).toMatch(/^<[a-f0-9]{32}@djmisha\.com>$/);
      expect(headerValue(owner, 'Subject')).toBe(
        'Contact from djmisha.com - Jane Doe',
      );
      expect(headerValue(owner, 'From')).toBe(
        'djmisha.com <no-reply@djmisha.com>',
      );
      expect(confirmation).not.toContain(`Message-ID: ${messageId}`);

      const refMatch = owner.match(/[?&](?:amp;)?ref=([A-Za-z0-9_-]+)/);
      expect(refMatch).toBeTruthy();
      const ref = refMatch[1];
      expect(owner).not.toContain('jane@example.com&ref=');
      expect(ref).not.toContain('jane');
      expect(Buffer.from(ref, 'base64url').toString('utf8')).not.toContain(
        'jane@example.com',
      );

      const weddingDir = makeTempDir();
      const weddingMail = writeSendmailStub(weddingDir);
      const weddingOutput = postWedding(weddingPayload({ ref }), {
        configPath,
        sendmailPath: weddingMail.stubPath,
      });
      expect(JSON.parse(weddingOutput).ok).toBe(true);
      const weddingMessage = readCaptured(weddingMail.captureDir)[0];
      expect(headerValue(weddingMessage, 'Subject')).toBe(
        'Contact from djmisha.com - Jane Doe',
      );
      expect(headerValue(weddingMessage, 'From')).toBe(
        'djmisha.com <no-reply@djmisha.com>',
      );
      expect(headerValue(weddingMessage, 'In-Reply-To')).toBe(messageId);
      expect(headerValue(weddingMessage, 'References')).toBe(messageId);
      expect(headerValue(weddingMessage, 'Reply-To')).toBe('jane@example.com');
    },
  );

  it.skipIf(!hasPhp())(
    'falls back when the reference is missing, tampered, or injected',
    () => {
      const dir = makeTempDir();
      const configPath = writeConfig(dir);
      const prepared = JSON.parse(
        runPhp(
          `<?php
require ${JSON.stringify(helper)};
echo json_encode(wtPrepareOwnerThread('jane@example.com'));
`,
          { env: { CLIENT_EVENTS_CONFIG: configPath } },
        ),
      );
      const tampered =
        prepared.ref.slice(0, -1) + (prepared.ref.endsWith('A') ? 'B' : 'A');

      for (const ref of [
        '',
        tampered,
        `${prepared.ref}\r\nBcc: attacker@example.com`,
        'abc\nIn-Reply-To: <x@example.com>',
      ]) {
        const mail = writeSendmailStub(makeTempDir());
        const output = postWedding(weddingPayload({ ref }), {
          configPath,
          sendmailPath: mail.stubPath,
        });
        expect(JSON.parse(output).ok).toBe(true);
        const message = readCaptured(mail.captureDir)[0];
        expect(headerValue(message, 'Reply-To')).toBe('info@djmisha.com');
        expect(headerValue(message, 'In-Reply-To')).toBe('');
        expect(headerValue(message, 'References')).toBe('');
        expect(message).not.toMatch(/^Bcc:/im);
        expect(message).not.toContain('attacker@example.com');
        expect(headerValue(message, 'Subject')).toBe(
          'Contact from djmisha.com - Jane Doe',
        );
      }
    },
  );

  it.skipIf(!hasPhp())(
    'falls back to current mail behavior when config is missing',
    () => {
      const missing = path.join(
        os.tmpdir(),
        `missing-thread-config-${process.pid}.php`,
      );
      const contactMail = writeSendmailStub(makeTempDir());
      const contactOutput = postContact(contactPayload(), {
        configPath: missing,
        sendmailPath: contactMail.stubPath,
      });
      expect(JSON.parse(contactOutput).success).toBe(true);
      const owner = readCaptured(contactMail.captureDir)[0];
      expect(headerValue(owner, 'Message-ID')).toBe('');
      expect(owner).toContain(
        'https://djmisha.com/wedding-planning/?name=Jane%20Doe&amp;tier=signature',
      );
      expect(owner).not.toContain(
        'https://djmisha.com/wedding-planning/?name=Jane%20Doe&amp;tier=signature&amp;ref=',
      );
      expect(owner).not.toMatch(/wedding-planning\/\?[^"'<\s]*ref=/);

      const weddingMail = writeSendmailStub(makeTempDir());
      const weddingOutput = postWedding(
        weddingPayload({ ref: 'abcDEF1234567890_-xyz' }),
        {
          configPath: missing,
          sendmailPath: weddingMail.stubPath,
        },
      );
      expect(JSON.parse(weddingOutput).ok).toBe(true);
      const weddingMessage = readCaptured(weddingMail.captureDir)[0];
      expect(headerValue(weddingMessage, 'Reply-To')).toBe('info@djmisha.com');
      expect(headerValue(weddingMessage, 'In-Reply-To')).toBe('');
      expect(headerValue(weddingMessage, 'References')).toBe('');
    },
  );

  it.skipIf(!hasPhp())(
    'appends a safe thread reference to the owner planning link',
    () => {
      const html = runPhp(`<?php
require ${JSON.stringify(path.join(root, 'php/mscf-fields.php'))};
$data = [
    'name' => 'Jane Doe',
    'email' => 'jane@example.com',
    'phone' => '6195550100',
    'date_time' => 'June 15, 2027',
    'attendance' => '120',
    'event_type' => 'wedding',
    'wedding_package' => 'signature',
    'vibes' => ['Epic'],
    'wedding_thread_ref' => 'abcDEF1234567890_-xyz',
];
ob_start();
include ${JSON.stringify(ownerTemplate)};
echo ob_get_clean();
`);
      expect(html).toContain(
        'https://djmisha.com/wedding-planning/?name=Jane%20Doe&amp;tier=signature&amp;ref=abcDEF1234567890_-xyz',
      );
      expect(html).not.toContain('jane@example.com&amp;ref=');
    },
  );
});
