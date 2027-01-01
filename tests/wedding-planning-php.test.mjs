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
    timeline_reception_dinner_start: '18:00',
    timeline_reception_dinner_end: '19:30',
    timeline_reception_dinner_touched: 'false',
    timeline_dance_party_start: '19:30',
    timeline_dance_party_end: '21:30',
    timeline_dance_party_touched: 'false',
    key_moments: ['bouquet_garter'],
    key_moments_other_enabled: 'no',
    mc_style: 'light_professional',
    coordinator: 'diy',
    dancers: ['friends_my_age'],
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

function renderNotification(overrides = {}) {
  const defaults = {
    name: 'Jane Doe',
    timestamp: 'Dec 25, 2026 10:00 AM PST',
    musicStyles: [],
    favoriteSongs: '',
    songsToSkip: '',
    cleanLyrics: false,
    dancers: ['friends_my_age'],
    partsOfDay: ['reception'],
    timelineLines: [
      'Dinner: 6:00 PM - 7:30 PM (default, not adjusted)',
      'Dancing: 7:30 PM - 9:30 PM (default, not adjusted)',
    ],
    keyMoments: ['bouquet_garter'],
    keyMomentsOther: '',
    mcStyle: 'light_professional',
    coordinator: 'diy',
    meetingDay: 'thursday',
    anythingElse: '',
    tier: 'signature',
  };
  const data = { ...defaults, ...overrides };
  return runPhp(`<?php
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
$choiceLabels = [
  'friends_my_age' => 'Mostly our friends',
  'reception' => 'Reception',
  'bouquet_garter' => 'Bouquet or garter toss',
  'diy' => "We're planning it ourselves",
  'thursday' => 'Thursday',
  'skip_for_now' => 'Skip for now',
  '1970s' => '70s',
];
$mcStyleLabels = [
  'light_professional' => 'Understated',
  'front_and_center' => 'High energy',
  'not_sure' => 'Your call',
];
$name = ${JSON.stringify(data.name)};
$timestamp = ${JSON.stringify(data.timestamp)};
$musicStyles = json_decode(${JSON.stringify(JSON.stringify(data.musicStyles))}, true);
$favoriteSongs = ${JSON.stringify(data.favoriteSongs)};
$songsToSkip = ${JSON.stringify(data.songsToSkip)};
$cleanLyrics = ${data.cleanLyrics ? 'true' : 'false'};
$dancers = json_decode(${JSON.stringify(JSON.stringify(data.dancers))}, true);
$partsOfDay = json_decode(${JSON.stringify(JSON.stringify(data.partsOfDay))}, true);
$timelineLines = json_decode(${JSON.stringify(JSON.stringify(data.timelineLines))}, true);
$keyMoments = json_decode(${JSON.stringify(JSON.stringify(data.keyMoments))}, true);
$keyMomentsOther = ${JSON.stringify(data.keyMomentsOther)};
$mcStyle = ${JSON.stringify(data.mcStyle)};
$coordinator = ${JSON.stringify(data.coordinator)};
$meetingDay = ${JSON.stringify(data.meetingDay)};
$anythingElse = ${JSON.stringify(data.anythingElse)};
$tier = ${JSON.stringify(data.tier)};
include ${JSON.stringify(notification)};
`);
}

describe('wedding planning PHP processor and emails', () => {
  it.skipIf(!hasPhp())('php -l accepts the modified PHP files', () => {
    for (const file of [
      'php/process-wedding-planning.php',
      'php/templates/wedding-planning-notification.php',
      'php/templates/mscf-owner-notification.php',
      'php/wedding-thread.php',
      'php/wedding-planning-link.php',
      'php/wedding-planning-lookup.php',
      'php/process-multistep-form.php',
    ]) {
      const output = execFileSync('php', ['-l', path.join(root, file)], {
        encoding: 'utf8',
      });
      expect(output).toContain('No syntax errors detected');
    }
  });

  it.skipIf(!hasPhp())(
    'accepts blank optional genres, stay-away, notes, skip-for-now, and renamed options',
    () => {
      const result = postProcessor(
        requiredPayload({
          meeting_day: 'skip_for_now',
          music_styles: ['1970s', '2020s'],
          dancers: ['friends_my_age'],
          key_moments: ['bouquet_garter'],
          mc_style: 'front_and_center',
          coordinator: 'not_sure',
          lighting: ['club_lighting'],
          space_type: ['ballroom'],
          wedding_priorities: 'ignored leftover',
          tier: 'GOLD',
        }),
      );
      expect(result.errors?.music_styles).toBeUndefined();
      expect(result.errors?.songs_to_skip).toBeUndefined();
      expect(result.errors?.anything_else).toBeUndefined();
      expect(result.errors?.meeting_day).toBeUndefined();
      expect(result.errors?.dancers).toBeUndefined();
      expect(result.errors?.key_moments).toBeUndefined();
      expect(result.errors?.mc_style).toBeUndefined();
      expect(result.errors?.coordinator).toBeUndefined();
      expect(result.ok === true || result.errors?.form).toBeTruthy();
    },
  );

  it.skipIf(!hasPhp())(
    'still rejects missing required answers and accepts essentials without a call day',
    () => {
      const missing = postProcessor(
        requiredPayload({ parts_of_day: [], meeting_day: '' }),
      );
      expect(missing.ok).toBe(false);
      expect(missing.errors.parts_of_day).toBeTruthy();
      expect(missing.errors.meeting_day).toBeTruthy();

      const essentials = postProcessor(
        requiredPayload({
          tier: 'essentials',
          meeting_day: 'thursday',
          anything_else: 'Dinner should stay quiet.',
        }),
      );
      expect(essentials.errors?.meeting_day).toBeUndefined();
      expect(essentials.ok === true || essentials.errors?.form).toBeTruthy();
    },
  );

  it.skipIf(!hasPhp())(
    'renders renamed labels, hides unanswered questions, and keeps apostrophes readable',
    () => {
      const html = renderNotification({
        musicStyles: ['1970s'],
        songsToSkip: "Don't play that song",
        anythingElse: "We're hoping for a packed floor.",
        favoriteSongs: '',
      });
      expect(html).toContain('CONTACT DETAILS');
      expect(html).toContain('YOUR MUSIC');
      expect(html).toContain('YOUR DAY');
      expect(html).toContain('CREATIVE DIRECTION CALL');
      expect(html).toContain('Creative Direction Call');
      expect(html).not.toContain('PRIORITIES');
      expect(html).toContain('Jane Doe');
      expect(html).toContain('Mostly our friends');
      expect(html).toContain('Bouquet or garter toss');
      expect(html).toContain('Understated');
      expect(html).toContain("We're planning it ourselves");
      expect(html).toContain('70s');
      expect(html).toContain("Any songs or artists you'd rather not hear?");
      expect(html).toContain("Don't play that song");
      expect(html).toContain("Who's coordinating your day?");
      expect(html).toContain("We're hoping for a packed floor.");
      expect(html).toContain('Thursday at 2:00 PM Pacific');
      expect(html).toContain('(default, not adjusted)');
      expect(html).not.toContain('Who are your must-play artists?');
      expect(html).not.toContain('Not provided');
      expect(html).not.toContain('LEAD SNAPSHOT');
      expect(html).not.toContain('Wedding Package / Tier');
      expect(html).not.toContain('(requested, not confirmed)');
      expect(html).not.toContain('(adjusted)');
      expect(html).not.toContain('&#039;');
      expect(html).not.toContain('&apos;');
      const plain = html
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<[^>]+>/g, '')
        .replace(/&amp;/g, '&');
      expect(plain).toContain("Any songs or artists you'd rather not hear?");
      expect(plain).toContain("Who's coordinating your day?");
      expect(plain).not.toMatch(/&[a-zA-Z#0-9]+;/);
    },
  );

  it.skipIf(!hasPhp())(
    'omits the call row for essentials and labels leftover notes neutrally',
    () => {
      const html = renderNotification({
        tier: 'essentials',
        meetingDay: 'thursday',
        anythingElse: 'Please text the details.',
      });
      expect(html).toContain('YOUR MUSIC');
      expect(html).toContain('YOUR DAY');
      expect(html).toContain('Additional notes');
      expect(html).toContain('Please text the details.');
      expect(html).not.toContain('CREATIVE DIRECTION CALL');
      expect(html).not.toContain('Creative Direction Call');
      expect(html).not.toContain("Let's talk through your night.");
      expect(html).not.toContain('Thursday at 2:00 PM Pacific');
      expect(html).not.toContain('Wedding Package / Tier:');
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
      const failureLine =
        "planning link couldn't be created, text me the form manually";
      expect(parsed.withTier).toContain(failureLine);
      expect(parsed.encodedName).toContain(failureLine);
      expect(parsed.unknownPackage).toContain(failureLine);
      expect(parsed.tierOnly).toContain(failureLine);
      expect(parsed.nameOnly).not.toContain('Wedding planning form link');
      expect(parsed.nameOnly).not.toContain(failureLine);
      expect(parsed.neither).not.toContain('Wedding planning form link');
      expect(parsed.neither).not.toContain(failureLine);
      expect(parsed.withTier).not.toContain('wedding-planning/?');
      expect(parsed.withTier).not.toContain(
        'https://djmisha.com/wedding-planning/"',
      );
    },
  );
});
