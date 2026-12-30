import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const processor = path.join(root, 'php/process-wedding-planning.php');
const notification = path.join(
  root,
  'php/templates/wedding-planning-notification.php',
);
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

function runPhp(script, { allowFailure = false } = {}) {
  const runnerPath = path.join(
    os.tmpdir(),
    `wedding-planning-${process.pid}-${Math.random().toString(16).slice(2)}.php`,
  );
  fs.writeFileSync(runnerPath, script);
  try {
    return execFileSync('php', ['-d', 'display_errors=1', runnerPath], {
      cwd: root,
      encoding: 'utf8',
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

function requiredPayload(overrides = {}) {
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

function postProcessor(payload) {
  const output = runPhp(
    `<?php
error_reporting(E_ALL);
ini_set('display_errors', '1');
$_SERVER['REQUEST_METHOD'] = 'POST';
$_POST = json_decode(${JSON.stringify(JSON.stringify(payload))}, true);
  include ${JSON.stringify(processor)};
`,
    { allowFailure: true },
  );
  return JSON.parse(output);
}

describe('wedding planning PHP processor and emails', () => {
  it.skipIf(!hasPhp())('php -l accepts the modified PHP files', () => {
    for (const file of [
      'php/process-wedding-planning.php',
      'php/templates/wedding-planning-notification.php',
      'php/templates/mscf-owner-notification.php',
      'php/wedding-thread.php',
    ]) {
      const output = execFileSync('php', ['-l', path.join(root, file)], {
        encoding: 'utf8',
      });
      expect(output).toContain('No syntax errors detected');
    }
  });

  it.skipIf(!hasPhp())(
    'accepts blank optional genres, stay-away, priorities, questions, and skip-for-now',
    () => {
      const result = postProcessor(
        requiredPayload({
          meeting_day: 'skip_for_now',
          lighting: ['club_lighting'],
          tier: 'GOLD',
        }),
      );
      expect(result.errors?.music_styles).toBeUndefined();
      expect(result.errors?.lighting).toBeUndefined();
      expect(result.errors?.songs_to_skip).toBeUndefined();
      expect(result.errors?.wedding_priorities).toBeUndefined();
      expect(result.errors?.anything_else).toBeUndefined();
      expect(result.errors?.meeting_day).toBeUndefined();
      expect(result.errors?.addons).toBeUndefined();
      expect(result.ok === true || result.errors?.form).toBeTruthy();
    },
  );

  it.skipIf(!hasPhp())(
    'still rejects missing required answers and invalid exclusive sound choices',
    () => {
      const missing = postProcessor(
        requiredPayload({ parts_of_day: [], meeting_day: '' }),
      );
      expect(missing.ok).toBe(false);
      expect(missing.errors.parts_of_day).toBeTruthy();
      expect(missing.errors.meeting_day).toBeTruthy();

      const mixedSound = postProcessor(
        requiredPayload({
          separate_sound: ['reception', 'not_sure'],
        }),
      );
      expect(mixedSound.ok).toBe(false);
      expect(mixedSound.errors.separate_sound).toMatch(/not sure yet/);
    },
  );

  it.skipIf(!hasPhp())(
    'renders stay-away, call, and optional tier details in the owner email',
    () => {
      const html = runPhp(`<?php
function displayLines(array $values, array $labels, string $empty = 'None selected'): string
{
    if ($values === []) {
        return $empty;
    }
    return implode("\\n", array_map(
        static fn(string $value): string => $labels[$value] ?? $value,
        $values
    ));
}
$timelineLines = ['Reception & Dinner: 6:30 PM - 8:00 PM (default, not adjusted)'];
$separateSound = [];
$separateSoundLabels = ['not_sure' => "I'm not sure yet. Please advise."];
$spaceType = ['ballroom'];
$spaceTypeOther = '';
$choiceLabels = [
  'ballroom' => 'Ballroom',
  'first_dance' => 'First dance',
  'reception' => 'Reception',
  'light_professional' => 'Light and professional',
  'diy' => "I'm DIY coordinating",
  'mixed_generations' => 'Mixed generations',
  'thursday' => 'Thursday',
];
$keyMoments = ['first_dance'];
$keyMomentsOther = '';
$mcStyle = 'light_professional';
$coordinator = 'diy';
$partsOfDay = ['reception'];
$musicStyles = [];
$favoriteSongs = '';
$dancers = ['mixed_generations'];
$songsToSkip = 'Play that song';
$cleanLyrics = true;
$weddingPriorities = '';
$anythingElse = '';
$meetingDay = 'thursday';
$name = 'Jane Doe';
$tier = 'signature';
$tierLabels = ['signature' => 'Signature'];
$timestamp = 'Dec 25, 2026 10:00 AM PST';
$leadSnapshot = 'Tier: Signature · Call: Thursday';
include ${JSON.stringify(notification)};
`);
      expect(html).toContain('Wedding Package / Tier:');
      expect(html).toContain('Signature');
      expect(html).toContain('Any songs or artists you&#039;d rather not hear?');
      expect(html).toContain('Play that song');
      expect(html).toContain('Clean / radio-edit lyrics only');
      expect(html).toContain('Creative Direction Call');
      expect(html).toContain('2:00 PM Pacific');
      expect(html).not.toContain('Which lighting services interest you?');
      expect(html).not.toContain('Live guitar');
      expect(html).not.toContain('Budget');
      expect(html).not.toContain('Meet &amp; Greet');
      expect(html).not.toContain('Overplayed Wedding Classics');
    },
  );

  it.skipIf(!hasPhp())(
    'omits the wedding tier line when the questionnaire was opened without a tier',
    () => {
      const html = runPhp(`<?php
function displayLines(array $values, array $labels, string $empty = 'None selected'): string
{
    if ($values === []) {
        return $empty;
    }
    return implode("\\n", array_map(
        static fn(string $value): string => $labels[$value] ?? $value,
        $values
    ));
}
$timelineLines = [];
$separateSound = [];
$separateSoundLabels = [];
$spaceType = ['ballroom'];
$spaceTypeOther = '';
$choiceLabels = [
  'ballroom' => 'Ballroom',
  'first_dance' => 'First dance',
  'reception' => 'Reception',
  'light_professional' => 'Light and professional',
  'diy' => "I'm DIY coordinating",
  'mixed_generations' => 'Mixed generations',
  'skip_for_now' => 'Skip for now',
];
$keyMoments = ['first_dance'];
$keyMomentsOther = '';
$mcStyle = 'light_professional';
$coordinator = 'diy';
$partsOfDay = ['reception'];
$musicStyles = [];
$favoriteSongs = '';
$dancers = ['mixed_generations'];
$songsToSkip = '';
$cleanLyrics = false;
$weddingPriorities = '';
$anythingElse = '';
$meetingDay = 'skip_for_now';
$name = 'Jane Doe';
$tier = '';
$tierLabels = [];
$timestamp = 'Dec 25, 2026 10:00 AM PST';
$leadSnapshot = 'Call: Skipped';
include ${JSON.stringify(notification)};
`);
      expect(html).not.toContain('Wedding Package / Tier:');
      expect(html).toContain('Skipped');
    },
  );

  it.skipIf(!hasPhp())(
    'encodes the planning link, appends a known wedding tier, and ignores unknown packages',
    () => {
      const output = runPhp(`<?php
require ${JSON.stringify(path.join(root, 'php/mscf-fields.php'))};
function render_owner($data) {
    ob_start();
    include ${JSON.stringify(ownerTemplate)};
    return ob_get_clean();
}
echo json_encode([
    'withTier' => render_owner([
        'name' => 'Jane Doe',
        'email' => 'jane@example.com',
        'phone' => '6195550100',
        'date_time' => 'June 15, 2027',
        'attendance' => '120',
        'event_type' => 'wedding',
        'wedding_package' => 'signature',
        'vibes' => ['Epic'],
    ]),
    'encodedName' => render_owner([
        'name' => 'Jane & John',
        'email' => 'jane@example.com',
        'phone' => '6195550100',
        'date_time' => 'June 15, 2027',
        'attendance' => '120',
        'event_type' => 'wedding',
        'wedding_package' => 'essentials',
        'vibes' => ['Epic'],
    ]),
    'nameOnly' => render_owner([
        'name' => 'Jane Doe',
        'email' => 'jane@example.com',
        'phone' => '6195550100',
        'date_time' => 'June 15, 2027',
        'attendance' => '120',
        'event_type' => 'corporate',
        'vibes' => ['Epic'],
    ]),
    'unknownPackage' => render_owner([
        'name' => 'Jane Doe',
        'email' => 'jane@example.com',
        'phone' => '6195550100',
        'date_time' => 'June 15, 2027',
        'attendance' => '120',
        'event_type' => 'wedding',
        'wedding_package' => 'gold',
        'vibes' => ['Epic'],
    ]),
    'tierOnly' => render_owner([
        'name' => '',
        'email' => 'jane@example.com',
        'phone' => '6195550100',
        'date_time' => 'June 15, 2027',
        'attendance' => '120',
        'event_type' => 'wedding',
        'wedding_package' => 'luxury',
        'vibes' => ['Epic'],
    ]),
    'neither' => render_owner([
        'name' => '',
        'email' => 'jane@example.com',
        'phone' => '6195550100',
        'date_time' => 'June 15, 2027',
        'attendance' => '120',
        'vibes' => ['Epic'],
    ]),
], JSON_UNESCAPED_SLASHES);
`);
      const parsed = JSON.parse(output);
      expect(parsed.withTier).toContain(
        'https://djmisha.com/wedding-planning/?name=Jane%20Doe&amp;tier=signature',
      );
      expect(parsed.encodedName).toContain(
        'https://djmisha.com/wedding-planning/?name=Jane%20%26%20John&amp;tier=essentials',
      );
      expect(parsed.nameOnly).toContain(
        'https://djmisha.com/wedding-planning/?name=Jane%20Doe',
      );
      expect(parsed.nameOnly).not.toContain('tier=');
      expect(parsed.unknownPackage).toContain(
        'https://djmisha.com/wedding-planning/?name=Jane%20Doe',
      );
      expect(parsed.unknownPackage).not.toContain('tier=');
      expect(parsed.tierOnly).toContain(
        'https://djmisha.com/wedding-planning/?tier=luxury',
      );
      expect(parsed.neither).toContain(
        'https://djmisha.com/wedding-planning/"',
      );
    },
  );
});
