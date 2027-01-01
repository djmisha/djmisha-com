import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const helper = path.join(root, 'php/wedding-thread.php');
const linkHelper = path.join(root, 'php/wedding-planning-link.php');
const contactProcessor = path.join(root, 'php/process-multistep-form.php');
const weddingProcessor = path.join(root, 'php/process-wedding-planning.php');
const ownerTemplate = path.join(
  root,
  'php/templates/mscf-owner-notification.php',
);
const sqlFile = path.join(root, 'docs/wedding-planning-links.sql');

const db = {
  host: '127.0.0.1',
  name: 'djmisha_wt',
  user: 'djmisha',
  pass: 'test-db-pass',
};

function hasPhp() {
  try {
    execFileSync('php', ['-r', 'exit(0);'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

function hasMysql() {
  try {
    execFileSync(
      'mysql',
      ['-h', db.host, '-u', db.user, `-p${db.pass}`, db.name, '-e', 'SELECT 1'],
      { stdio: 'ignore' },
    );
    return true;
  } catch {
    return false;
  }
}

function mysql(sql) {
  return execFileSync(
    'mysql',
    ['-h', db.host, '-u', db.user, `-p${db.pass}`, db.name, '-e', sql],
    { encoding: 'utf8' },
  );
}

function resetTable() {
  mysql('DROP TABLE IF EXISTS wedding_planning_links');
  execFileSync(
    'mysql',
    ['-h', db.host, '-u', db.user, `-p${db.pass}`, db.name],
    { input: fs.readFileSync(sqlFile), encoding: 'utf8' },
  );
}

function makeTempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'wedding-thread-'));
}

function writeConfig(dir, overrides = {}) {
  const configPath = path.join(dir, 'client-events-config.php');
  const config = {
    db_host: db.host,
    db_name: db.name,
    db_user: db.user,
    db_pass: db.pass,
    admin_api_token: 'test-admin-token-not-real',
    ip_hash_salt: 'test-ip-hash-salt',
    ...overrides,
  };
  const lines = Object.entries(config).map(
    ([key, value]) => `    ${JSON.stringify(key)} => ${JSON.stringify(value)},`,
  );
  fs.writeFileSync(configPath, `<?php\nreturn [\n${lines.join('\n')}\n];\n`);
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
    timeline_reception_dinner_start: '18:00',
    timeline_reception_dinner_end: '19:30',
    timeline_reception_dinner_touched: 'false',
    timeline_dance_party_start: '19:30',
    timeline_dance_party_end: '21:30',
    timeline_dance_party_touched: 'false',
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
        : {
            CLIENT_EVENTS_CONFIG: path.join(
              os.tmpdir(),
              'missing-client-events-config.php',
            ),
          },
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
      'php/wedding-planning-link.php',
    ]) {
      const output = execFileSync('php', ['-l', path.join(root, file)], {
        encoding: 'utf8',
      });
      expect(output).toContain('No syntax errors detected');
    }
  });

  it.skipIf(!hasPhp())(
    'builds a Message-ID without the retired encrypted ref helpers',
    () => {
      const source = fs.readFileSync(helper, 'utf8');
      expect(source).not.toContain('wtEncryptThreadRef');
      expect(source).not.toContain('wtDecryptThreadRef');
      expect(source).not.toContain('wtLoadThreadKey');
      expect(source).not.toContain('hash_hkdf');
      expect(source).not.toContain('aes-256-gcm');

      const output = runPhp(`<?php
require ${JSON.stringify(helper)};
$prepared = wtPrepareOwnerThread('jane@example.com');
echo json_encode([
    'prepared' => $prepared,
    'unsafe' => wtPrepareOwnerThread("jane@example.com\\r\\nBcc: attacker@example.com"),
    'safe' => wtSafeMessageIdHeader($prepared['message_id'] ?? ''),
], JSON_UNESCAPED_SLASHES);
`);
      const result = JSON.parse(output);
      expect(result.prepared.message_id).toMatch(
        /^<[a-f0-9]{32}@djmisha\.com>$/,
      );
      expect(result.prepared.ref).toBeUndefined();
      expect(result.unsafe).toBeNull();
      expect(result.safe).toBe(result.prepared.message_id);
    },
  );

  it.skipIf(!hasPhp() || !hasMysql())(
    'sends a short slug link and matching Message-ID, In-Reply-To, References, and Reply-To',
    () => {
      resetTable();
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
      expect(owner).toContain('https://djmisha.com/wedding-planning/jane-doe');
      expect(owner).not.toContain('wedding-planning/?');
      expect(owner).not.toMatch(/[?&](?:amp;)?ref=/);
      expect(confirmation).not.toContain(`Message-ID: ${messageId}`);

      const weddingDir = makeTempDir();
      const weddingMail = writeSendmailStub(weddingDir);
      const weddingOutput = postWedding(weddingPayload({ slug: 'jane-doe' }), {
        configPath,
        sendmailPath: weddingMail.stubPath,
      });
      expect(JSON.parse(weddingOutput).ok).toBe(true);
      const weddingMessage = readCaptured(weddingMail.captureDir)[0];
      expect(headerValue(weddingMessage, 'In-Reply-To')).toBe(messageId);
      expect(headerValue(weddingMessage, 'References')).toBe(messageId);
      expect(headerValue(weddingMessage, 'Reply-To')).toBe('jane@example.com');
    },
  );

  it.skipIf(!hasPhp() || !hasMysql())(
    'falls back when the slug is missing, unknown, or injected',
    () => {
      resetTable();
      const dir = makeTempDir();
      const configPath = writeConfig(dir);
      postContact(contactPayload(), {
        configPath,
        sendmailPath: writeSendmailStub(dir).stubPath,
      });

      for (const slug of [
        '',
        'unknown-lead',
        'jane-doe\r\nBcc: attacker@example.com',
        'abc\nIn-Reply-To: <x@example.com>',
        'pf.js',
      ]) {
        const mail = writeSendmailStub(makeTempDir());
        const output = postWedding(weddingPayload({ slug }), {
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
      }
    },
  );

  it.skipIf(!hasPhp())(
    'retries a failed insert once, then shows the failure line and keeps Message-ID',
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
      expect(headerValue(owner, 'Message-ID')).toMatch(
        /^<[a-f0-9]{32}@djmisha\.com>$/,
      );
      expect(owner).toContain(
        "planning link couldn't be created, text me the form manually",
      );
      expect(owner).not.toContain('https://djmisha.com/wedding-planning/');
      expect(owner).not.toContain('wedding-planning/?');

      const weddingMail = writeSendmailStub(makeTempDir());
      const weddingOutput = postWedding(weddingPayload({ slug: 'jane-doe' }), {
        configPath: missing,
        sendmailPath: weddingMail.stubPath,
      });
      expect(JSON.parse(weddingOutput).ok).toBe(true);
      const weddingMessage = readCaptured(weddingMail.captureDir)[0];
      expect(headerValue(weddingMessage, 'Reply-To')).toBe('info@djmisha.com');
      expect(headerValue(weddingMessage, 'In-Reply-To')).toBe('');
    },
  );

  it.skipIf(!hasPhp() || !hasMysql())(
    'stores a planning row for wedding and destination leads and omits the link otherwise',
    () => {
      resetTable();
      const dir = makeTempDir();
      const configPath = writeConfig(dir);

      const weddingMail = writeSendmailStub(makeTempDir());
      const weddingOutput = postContact(
        contactPayload({
          event_type: 'wedding',
          wedding_package: 'essentials',
          service: 'Wedding',
        }),
        { configPath, sendmailPath: weddingMail.stubPath },
      );
      expect(JSON.parse(weddingOutput).success).toBe(true);
      const weddingOwner = readCaptured(weddingMail.captureDir)[0];
      expect(weddingOwner).toContain(
        'https://djmisha.com/wedding-planning/jane-doe',
      );

      const packageMail = writeSendmailStub(makeTempDir());
      const packageOutput = postContact(
        contactPayload({
          name: 'Morgan Manini',
          event_type: 'wedding',
          wedding_package: 'signature',
        }),
        { configPath, sendmailPath: packageMail.stubPath },
      );
      expect(JSON.parse(packageOutput).success).toBe(true);
      expect(readCaptured(packageMail.captureDir)[0]).toContain(
        'https://djmisha.com/wedding-planning/morgan-manini',
      );

      const destinationMail = writeSendmailStub(makeTempDir());
      const destinationOutput = postContact(
        contactPayload({
          name: 'Destination Guest',
          event_type: 'Destination',
          wedding_package: '',
          service: 'Destination',
        }),
        { configPath, sendmailPath: destinationMail.stubPath },
      );
      expect(JSON.parse(destinationOutput).success).toBe(true);
      expect(readCaptured(destinationMail.captureDir)[0]).toContain(
        'https://djmisha.com/wedding-planning/destination-guest',
      );

      for (const eventType of ['corporate', 'private']) {
        const mail = writeSendmailStub(makeTempDir());
        const output = postContact(
          contactPayload({
            name: `${eventType} Guest`,
            event_type: eventType,
            wedding_package: '',
            service: eventType,
          }),
          { configPath, sendmailPath: mail.stubPath },
        );
        expect(JSON.parse(output).success).toBe(true);
        const owner = readCaptured(mail.captureDir)[0];
        expect(owner).not.toContain('Wedding planning form link');
        expect(owner).not.toContain('wedding-planning/');
        expect(owner).not.toContain(
          "planning link couldn't be created, text me the form manually",
        );
        expect(headerValue(owner, 'Message-ID')).toMatch(
          /^<[a-f0-9]{32}@djmisha\.com>$/,
        );
      }

      const rows = mysql(
        'SELECT slug, tier FROM wedding_planning_links ORDER BY slug',
      );
      expect(rows).toContain('jane-doe');
      expect(rows).toContain('morgan-manini');
      expect(rows).toContain('destination-guest');
      expect(rows).toMatch(/destination-guest\tNULL/);
      expect(rows).not.toContain('corporate-guest');
      expect(rows).not.toContain('private-guest');
    },
  );

  it.skipIf(!hasPhp() || !hasMysql())(
    'shows the manual-send line when table creation also fails',
    () => {
      mysql('DROP TABLE IF EXISTS wedding_planning_links');
      const dir = makeTempDir();
      const configPath = writeConfig(dir, {
        db_user: 'djmisha_nocreate',
        db_pass: 'test-db-pass',
        db_name: 'djmisha_nocreate',
      });
      const mail = writeSendmailStub(dir);
      const output = postContact(contactPayload(), {
        configPath,
        sendmailPath: mail.stubPath,
      });
      expect(JSON.parse(output).success).toBe(true);
      const owner = readCaptured(mail.captureDir)[0];
      expect(owner).toContain(
        "planning link couldn't be created, text me the form manually",
      );
      expect(owner).not.toContain('https://djmisha.com/wedding-planning/');
    },
  );

  it.skipIf(!hasPhp())(
    'renders a stored slug on the owner planning link and ignores a bad slug',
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
    'wedding_planning_slug' => 'jane-doe',
];
ob_start();
include ${JSON.stringify(ownerTemplate)};
echo ob_get_clean();
`);
      expect(html).toContain('https://djmisha.com/wedding-planning/jane-doe');
      expect(html).not.toContain('jane@example.com/jane-doe');

      const bad = runPhp(`<?php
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
    'wedding_planning_slug' => 'jane-doe\\r\\nBcc: attacker@example.com',
];
ob_start();
include ${JSON.stringify(ownerTemplate)};
echo ob_get_clean();
`);
      expect(bad).toContain(
        "planning link couldn't be created, text me the form manually",
      );
      expect(bad).not.toContain('attacker@example.com');
    },
  );
});
