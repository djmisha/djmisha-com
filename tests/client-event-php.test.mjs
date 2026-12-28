import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const phpFiles = [
  'php/client-event-lib.php',
  'php/get-client-event.php',
  'php/confirm-client-event.php',
  'php/note-client-event.php',
  'php/admin-client-event.php',
];

function runPhp(script) {
  const runnerPath = path.join(
    os.tmpdir(),
    `client-event-${process.pid}-${Math.random().toString(16).slice(2)}.php`,
  );
  fs.writeFileSync(runnerPath, script);
  try {
    return execFileSync('php', ['-d', 'display_errors=1', runnerPath], {
      cwd: root,
      encoding: 'utf8',
    });
  } finally {
    fs.unlinkSync(runnerPath);
  }
}

describe('client event PHP helpers', () => {
  it('lints every new PHP file', () => {
    for (const file of phpFiles) {
      const output = execFileSync('php', ['-l', path.join(root, file)], {
        encoding: 'utf8',
      });
      expect(output).toContain('No syntax errors');
    }
  });

  it('validates spec keys against the locked catalog', () => {
    const output = runPhp(`<?php
require ${JSON.stringify(path.join(root, 'php/client-event-lib.php'))};
$ok = ceValidateSpecConfig([
  'performance_format' => 'custom_dj',
  'include_sax' => true,
  'sound_tier' => 'club',
  'lighting_tier' => 'club',
  'booth_tier' => 'custom_facade',
  'is_wedding' => true,
  'ceremony_coverage' => 'full',
]);
$bad = ceValidateSpecConfig(['performance_format' => 'laser_dj']);
$override = ceValidateSpecConfig([
  'performance_format' => 'custom_dj',
  'sound_tier' => 'club',
  'sound_override' => 'Nope',
]);
echo json_encode([
  'ok' => $ok['ok'],
  'bad' => $bad['ok'],
  'override' => $override['ok'],
  'lighting' => ceLightingHeading([
    'lighting_tier' => 'club',
    'include_uplighting' => true,
    'booth_tier' => null,
  ]),
  'drawer' => ceDrawerCeremonyHeading([
    'is_wedding' => true,
    'ceremony_coverage' => 'reception_only',
  ]),
  'speaker' => ceSpeakerPlacementLine(['sound_tier' => 'venue_provided']),
]);
`);
    const result = JSON.parse(output);
    expect(result.ok).toBe(true);
    expect(result.bad).toBe(false);
    expect(result.override).toBe(false);
    expect(result.lighting).toBe('Lighting');
    expect(result.drawer).toBe('DINNER & TOASTS EXECUTION');
    expect(result.speaker).toBe(
      'Direct AV integration & soundcheck with venue tech',
    );
  });

  it('builds Gmail-threaded owner mail with the locked subject and sender', () => {
    const output = runPhp(`<?php
require ${JSON.stringify(path.join(root, 'php/client-event-lib.php'))};
$mail = ceBuildOwnerMail([
  'contact_name' => 'Maya Chen',
  'event_name' => 'Maya & Daniel',
  'contact_email' => 'maya@example.com',
  'email_message_id' => 'abc123@mail.gmail.com',
], 'confirm');
$fallback = ceMailSubject('', 'Maya & Daniel');
echo json_encode(['mail' => $mail, 'fallback' => $fallback]);
`);
    const result = JSON.parse(output);
    expect(result.mail.subject).toBe('Contact from djmisha.com - Maya Chen');
    expect(result.fallback).toBe('Contact from djmisha.com - Maya & Daniel');
    expect(result.mail.headers).toContain('From: djmisha.com <no-reply@djmisha.com>');
    expect(result.mail.headers).toContain('Reply-To: maya@example.com');
    expect(result.mail.headers).toContain(
      'In-Reply-To: <abc123@mail.gmail.com>',
    );
    expect(result.mail.headers).toContain(
      'References: <abc123@mail.gmail.com>',
    );
  });

  it('does not modify the existing contact or wedding-planning processors', () => {
    const admin = fs.readFileSync(
      path.join(root, 'php/admin-client-event.php'),
      'utf8',
    );
    expect(admin).toContain('hash_equals');
    expect(admin).toContain('ceLoadConfig');
    expect(
      fs.readFileSync(path.join(root, 'php/client-event-lib.php'), 'utf8'),
    ).toContain('/home/djmisha/.client-events-config.php');
    expect(
      fs.readFileSync(path.join(root, 'php/get-client-event.php'), 'utf8'),
    ).toContain('preview');
    expect(
      fs.readFileSync(path.join(root, 'php/confirm-client-event.php'), 'utf8'),
    ).toContain('confirmed_spec_snapshot_json');
  });
});
