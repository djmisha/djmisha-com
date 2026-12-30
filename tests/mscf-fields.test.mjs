import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function hasPhp() {
  try {
    execFileSync('php', ['-r', 'exit(0);'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

function runPhp(script, env = {}) {
  const runnerPath = path.join(
    os.tmpdir(),
    `mscf-fields-${process.pid}-${Math.random().toString(16).slice(2)}.php`,
  );
  fs.writeFileSync(runnerPath, script);
  try {
    return execFileSync('php', ['-d', 'display_errors=1', runnerPath], {
      cwd: root,
      encoding: 'utf8',
      env: { ...process.env, ...env },
    });
  } finally {
    fs.unlinkSync(runnerPath);
  }
}

describe('mscf PHP field helpers', () => {
  it.skipIf(!hasPhp())('php -l accepts the touched PHP files', () => {
    for (const file of [
      'php/mscf-fields.php',
      'php/mscf-mail.php',
      'php/process-multistep-form.php',
      'php/templates/mscf-owner-notification.php',
      'php/templates/mscf-user-confirmation.php',
      'php/templates/mscf-verizon-notification.php',
      'php/templates/confirmation/layout.php',
      'php/templates/confirmation/signature.php',
      'php/templates/confirmation/recap.php',
      'php/templates/confirmation/wedding.php',
      'php/templates/confirmation/corporate.php',
      'php/templates/confirmation/private.php',
      'php/templates/confirmation/destination.php',
      'php/templates/confirmation/fallback.php',
    ]) {
      const output = execFileSync('php', ['-l', path.join(root, file)], {
        encoding: 'utf8',
      });
      expect(output).toContain('No syntax errors detected');
    }
  });

  it.skipIf(!hasPhp())(
    'sanitizes a new 5-step payload and a legacy payload without notices',
    () => {
      const output = runPhp(`<?php
error_reporting(E_ALL);
ini_set('display_errors', '1');
set_error_handler(function ($severity, $message, $file, $line) {
    fwrite(STDERR, "PHP warning: $message in $file:$line\\n");
    exit(1);
});
require ${JSON.stringify(path.join(root, 'php/mscf-fields.php'))};

$legacy = mscfCollectOptionalLeadFields([
    'name' => 'Jane Doe',
    'service' => 'Wedding — 4 hrs (from $2,500)',
]);
$fresh = mscfCollectOptionalLeadFields([
    'event_type' => 'private',
    'format' => 'custom-dj',
    'format_rate' => 'From $2,000',
    'sound' => 'club',
    'lighting' => 'dance-floor',
    'uplighting' => 'yes',
]);
$unsafe = mscfCollectOptionalLeadFields([
    'event_type' => '<b>wedding</b>',
    'format' => 'dj-sax',
    'sound' => 'venue',
    'lighting' => 'none',
    'uplighting' => 'no',
]);

echo json_encode([
    'legacy' => $legacy,
    'fresh' => $fresh,
    'unsafe' => $unsafe,
    'legacyHasNew' => mscfHasNewLeadFields($legacy),
    'freshHasNew' => mscfHasNewLeadFields($fresh),
], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
`);
      const parsed = JSON.parse(output);
      expect(parsed.legacy.event_type).toBe('');
      expect(parsed.legacy.format_label).toBe('');
      expect(parsed.legacyHasNew).toBe(false);
      expect(parsed.fresh.event_type_label).toBe('Private');
      expect(parsed.fresh.format_label).toBe(
        'Custom DJ Set — 4 hrs (From $2,000)',
      );
      expect(parsed.fresh.sound_label).toBe('Club');
      expect(parsed.fresh.lighting_label).toBe('Dance Floor');
      expect(parsed.fresh.uplighting_label).toBe('Yes');
      expect(parsed.freshHasNew).toBe(true);
      expect(parsed.unsafe.event_type).toBe('wedding');
      expect(parsed.unsafe.format_label).toBe('');
      expect(parsed.unsafe.sound_label).toBe('');
      expect(parsed.unsafe.lighting_label).toBe('');
      expect(parsed.unsafe.uplighting_label).toBe('');
    },
  );

  it.skipIf(!hasPhp())(
    'renders new and legacy inquiry emails without PHP notices',
    () => {
      const output = runPhp(`<?php
error_reporting(E_ALL);
ini_set('display_errors', '1');
set_error_handler(function ($severity, $message, $file, $line) {
    fwrite(STDERR, "PHP warning: $message in $file:$line\\n");
    exit(1);
});
require ${JSON.stringify(path.join(root, 'php/mscf-fields.php'))};
require ${JSON.stringify(path.join(root, 'php/mscf-mail.php'))};

function render_all($data) {
    $owner = '';
    $confirm = '';
    $verizon = '';
    ob_start();
    include ${JSON.stringify(path.join(root, 'php/templates/mscf-owner-notification.php'))};
    $owner = ob_get_clean();
    ob_start();
    include ${JSON.stringify(path.join(root, 'php/templates/mscf-user-confirmation.php'))};
    $confirm = ob_get_clean();
    ob_start();
    include ${JSON.stringify(path.join(root, 'php/templates/mscf-verizon-notification.php'))};
    $verizon = ob_get_clean();
    return [
        'owner' => $owner,
        'confirm' => $confirm,
        'verizon' => $verizon,
        'text' => mscfBuildConfirmationText($data),
    ];
}

$base = [
    'name' => 'Jane Doe',
    'email' => 'jane@example.com',
    'phone' => '(619) 555-0100',
    'venue' => 'The Pearl',
    'date_time' => 'June 15, 2026 at 5:00 PM',
    'attendance' => '150',
    'service' => 'Wedding',
    'vibes' => ['Chill', 'Epic'],
    'message' => 'We love disco & jazz.',
];

$legacy = render_all($base);
$freshFields = mscfCollectOptionalLeadFields([
    'event_type' => 'corporate',
    'format' => 'dj-sax',
    'format_rate' => '$4,000 – $5,000',
    'sound' => 'venue',
    'lighting' => 'none',
    'uplighting' => 'yes',
]);
$fresh = render_all(array_merge($base, $freshFields, [
    'service' => 'DJ & Saxophone — 4 hrs ($4,000 – $5,000)',
]));

echo json_encode(['legacy' => $legacy, 'fresh' => $fresh], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
`);
      const parsed = JSON.parse(output);
      expect(parsed.legacy.owner).toContain('Select a service:</b> Wedding');
      expect(parsed.legacy.confirm).toContain('Select a service:</b> Wedding');
      expect(parsed.legacy.verizon).toContain('Type: Wedding');
      expect(parsed.legacy.owner).not.toContain('Event Type:');
      expect(parsed.legacy.text).toContain('Select a service: Wedding');
      expect(parsed.legacy.text).not.toContain('Event Type:');
      expect(parsed.fresh.owner).toContain('Event Type:</b> Corporate');
      expect(parsed.fresh.owner).toContain(
        'Performance Format:</b> DJ &amp; Saxophone — 4 hrs ($4,000 – $5,000)',
      );
      expect(parsed.fresh.owner).toContain('Sound:</b> Venue provides sound');
      expect(parsed.fresh.owner).toContain('Lighting:</b> None');
      expect(parsed.fresh.owner).toContain(
        'Architectural Uplighting:</b> Yes',
      );
      expect(parsed.fresh.owner).not.toContain('Select a service');
      expect(parsed.fresh.confirm).not.toContain('Select a service');
      expect(parsed.fresh.text).not.toContain('Select a service');
      expect(parsed.fresh.verizon).not.toContain('Select a service');
      expect(parsed.fresh.verizon).not.toMatch(/(^|\n)Type:/);
      expect(parsed.fresh.text).toContain('Event Type: Corporate');
      expect(parsed.fresh.verizon).toContain('Event Type: Corporate');
      expect(parsed.fresh.confirm).toContain('Event Type:</b> Corporate');
      expect(parsed.fresh.confirm).toContain(
        'Performance Format:</b> DJ &amp; Saxophone — 4 hrs ($4,000 – $5,000)',
      );
    },
  );

  it.skipIf(!hasPhp())(
    'renders all three email templates cleanly when the message is empty',
    () => {
      const output = runPhp(`<?php
error_reporting(E_ALL);
ini_set('display_errors', '1');
set_error_handler(function ($severity, $message, $file, $line) {
    fwrite(STDERR, "PHP warning: $message in $file:$line\\n");
    exit(1);
});
require ${JSON.stringify(path.join(root, 'php/mscf-fields.php'))};
require ${JSON.stringify(path.join(root, 'php/mscf-mail.php'))};

$data = [
    'name' => 'Jane Doe',
    'email' => 'jane@example.com',
    'phone' => '(619) 555-0100',
    'venue' => 'The Pearl',
    'date_time' => 'June 15, 2027 at 5:00 PM',
    'attendance' => '150',
    'service' => 'Custom DJ Set — 4 hrs (From $2,500)',
    'vibes' => ['Chill'],
    'message' => '',
];

ob_start();
include ${JSON.stringify(path.join(root, 'php/templates/mscf-owner-notification.php'))};
$owner = ob_get_clean();
ob_start();
include ${JSON.stringify(path.join(root, 'php/templates/mscf-user-confirmation.php'))};
$confirm = ob_get_clean();
ob_start();
include ${JSON.stringify(path.join(root, 'php/templates/mscf-verizon-notification.php'))};
$verizon = ob_get_clean();
$text = mscfBuildConfirmationText($data);

echo json_encode([
    'owner' => $owner,
    'confirm' => $confirm,
    'verizon' => $verizon,
    'text' => $text,
    'processorRequiresMessage' => str_contains(
        file_get_contents(${JSON.stringify(path.join(root, 'php/process-multistep-form.php'))}),
        "\\$message === ''"
    ),
], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
`);
      const parsed = JSON.parse(output);
      expect(parsed.processorRequiresMessage).toBe(false);
      expect(parsed.owner).not.toContain('<b>Message:</b>');
      expect(parsed.confirm).not.toContain('<b>Message:</b>');
      expect(parsed.verizon).not.toContain('Message:');
      expect(parsed.text).not.toContain('Message:');
      expect(parsed.owner).toContain('Jane Doe');
      expect(parsed.confirm).toContain(
        'Here&#039;s what I have for your event so far:',
      );
    },
  );

  it.skipIf(!hasPhp())(
    'accepts omitted, empty, and whitespace messages and escapes special characters',
    () => {
      const output = runPhp(`<?php
error_reporting(E_ALL);
ini_set('display_errors', '1');
set_error_handler(function ($severity, $message, $file, $line) {
    fwrite(STDERR, "PHP warning: $message in $file:$line\\n");
    exit(1);
});
require ${JSON.stringify(path.join(root, 'php/mscf-fields.php'))};
require ${JSON.stringify(path.join(root, 'php/mscf-mail.php'))};

function render_bundle($data) {
    ob_start();
    include ${JSON.stringify(path.join(root, 'php/templates/mscf-owner-notification.php'))};
    $owner = ob_get_clean();
    ob_start();
    include ${JSON.stringify(path.join(root, 'php/templates/mscf-user-confirmation.php'))};
    $confirm = ob_get_clean();
    ob_start();
    include ${JSON.stringify(path.join(root, 'php/templates/mscf-verizon-notification.php'))};
    $verizon = ob_get_clean();
    return [
        'owner' => $owner,
        'confirm' => $confirm,
        'verizon' => $verizon,
        'text' => mscfBuildConfirmationText($data),
    ];
}

$base = [
    'name' => 'Jane <Doe> & Co',
    'email' => 'jane@example.com',
    'phone' => '(619) 555-0100',
    'venue' => 'The "Pearl"',
    'date_time' => 'June 15, 2027 at 5:00 PM',
    'attendance' => '150',
    'service' => 'Custom DJ Set',
    'vibes' => ['Chill'],
];

$omitted = render_bundle($base);
$empty = render_bundle($base + ['message' => '']);
$spaces = render_bundle($base + ['message' => trim('   ')]);
$special = render_bundle($base + ['message' => "Line 1\\nQuote \\"hi\\" & <b>x</b> 🎧"]);

$processor = file_get_contents(${JSON.stringify(path.join(root, 'php/process-multistep-form.php'))});

echo json_encode([
    'omitted' => $omitted,
    'empty' => $empty,
    'spaces' => $spaces,
    'special' => $special,
    'rejectsNewlines' => str_contains($processor, 'preg_match("/[\\r\\n]/"'),
    'jsonKeys' => str_contains($processor, "['success' => \\$success, 'message' => \\$message]"),
], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
`);
      const parsed = JSON.parse(output);
      for (const key of ['omitted', 'empty', 'spaces']) {
        expect(parsed[key].owner).not.toContain('<b>Message:</b>');
        expect(parsed[key].confirm).not.toContain('<b>Message:</b>');
        expect(parsed[key].verizon).not.toMatch(/Message:/);
        expect(parsed[key].text).not.toMatch(/^Message:/m);
      }
      expect(parsed.special.owner).toContain('Jane &lt;Doe&gt; &amp; Co');
      expect(parsed.special.owner).toContain('The &quot;Pearl&quot;');
      expect(parsed.special.owner).toContain('Line 1<br>');
      expect(parsed.special.owner).toContain('&lt;b&gt;x&lt;/b&gt;');
      expect(parsed.special.owner).toContain('🎧');
      expect(parsed.special.text).toContain('Line 1\nQuote "hi" & <b>x</b> 🎧');
      expect(parsed.rejectsNewlines).toBe(true);
      expect(parsed.jsonKeys).toBe(true);
    },
  );

  it.skipIf(!hasPhp())(
    'hides Select a service when Performance Format is present and keeps it for legacy payloads',
    () => {
      const output = runPhp(`<?php
error_reporting(E_ALL);
ini_set('display_errors', '1');
set_error_handler(function ($severity, $message, $file, $line) {
    fwrite(STDERR, "PHP warning: $message in $file:$line\\n");
    exit(1);
});
require ${JSON.stringify(path.join(root, 'php/mscf-fields.php'))};
require ${JSON.stringify(path.join(root, 'php/mscf-mail.php'))};

function render_bundle($data) {
    ob_start();
    include ${JSON.stringify(path.join(root, 'php/templates/mscf-owner-notification.php'))};
    $owner = ob_get_clean();
    ob_start();
    include ${JSON.stringify(path.join(root, 'php/templates/mscf-user-confirmation.php'))};
    $confirm = ob_get_clean();
    ob_start();
    include ${JSON.stringify(path.join(root, 'php/templates/mscf-verizon-notification.php'))};
    $verizon = ob_get_clean();
    return [
        'owner' => $owner,
        'confirm' => $confirm,
        'verizon' => $verizon,
        'text' => mscfBuildConfirmationText($data),
        'hasFormat' => mscfHasPerformanceFormat($data),
        'showLegacy' => mscfShowLegacyServiceLine($data),
        'formatDisplay' => mscfPerformanceFormatDisplay($data),
    ];
}

$base = [
    'name' => 'Jane Doe',
    'email' => 'jane@example.com',
    'phone' => '(619) 555-0100',
    'venue' => 'The Pearl',
    'date_time' => 'June 15, 2027 at 5:00 PM',
    'attendance' => '120',
    'service' => 'Custom DJ Set — 4 hrs (From $2,500)',
    'vibes' => ['Epic'],
];

$freshFields = mscfCollectOptionalLeadFields([
    'event_type' => 'corporate',
    'format' => 'custom-dj',
    'format_rate' => 'From $2,500',
    'sound' => 'club',
    'lighting' => 'none',
    'uplighting' => 'yes',
]);

$withMessage = render_bundle(array_merge($base, $freshFields, [
    'message' => 'Please include our first dance.',
]));
$withoutMessage = render_bundle(array_merge($base, $freshFields, [
    'message' => '',
]));
$omittedMessage = render_bundle(array_merge($base, $freshFields));
$legacy = render_bundle(array_merge($base, [
    'service' => 'Wedding',
    'message' => 'We love disco.',
]));
$rawFormatOnly = render_bundle(array_merge($base, [
    'format' => 'custom-dj',
    'format_rate' => 'From $2,500',
]));

echo json_encode([
    'withMessage' => $withMessage,
    'withoutMessage' => $withoutMessage,
    'omittedMessage' => $omittedMessage,
    'legacy' => $legacy,
    'rawFormatOnly' => $rawFormatOnly,
], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
`);
      const parsed = JSON.parse(output);

      for (const key of ['withMessage', 'withoutMessage', 'omittedMessage', 'rawFormatOnly']) {
        expect(parsed[key].hasFormat).toBe(true);
        expect(parsed[key].showLegacy).toBe(false);
        expect(parsed[key].owner).toContain('Performance Format:');
        expect(parsed[key].confirm).toContain('Performance Format:');
        expect(parsed[key].verizon).toContain('Performance Format:');
        expect(parsed[key].text).toContain('Performance Format:');
        expect(parsed[key].owner).not.toContain('Select a service');
        expect(parsed[key].confirm).not.toContain('Select a service');
        expect(parsed[key].verizon).not.toContain('Select a service');
        expect(parsed[key].text).not.toContain('Select a service');
        expect(parsed[key].verizon).not.toMatch(/(^|\n)Type:/);
      }

      expect(parsed.withMessage.owner).toContain(
        'Performance Format:</b> Custom DJ Set — 4 hrs (From $2,500)',
      );
      expect(parsed.withMessage.confirm).toContain(
        'Performance Format:</b> Custom DJ Set — 4 hrs (From $2,500)',
      );
      expect(parsed.withMessage.owner).toContain('Event Type:</b> Corporate');
      expect(parsed.withMessage.confirm).toContain('Event Type:</b> Corporate');
      expect(parsed.withMessage.owner).toContain('Sound:</b> Club');
      expect(parsed.withMessage.confirm).toContain('Sound:</b> Club');
      expect(parsed.withMessage.owner).toContain('Lighting:</b> None');
      expect(parsed.withMessage.confirm).toContain('Lighting:</b> None');
      expect(parsed.withMessage.owner).toContain(
        'Architectural Uplighting:</b> Yes',
      );
      expect(parsed.withMessage.confirm).toContain(
        'Architectural Uplighting:</b> Yes',
      );
      expect(parsed.withMessage.owner).toContain(
        'Please include our first dance.',
      );
      expect(parsed.withMessage.confirm).toContain(
        'Please include our first dance.',
      );
      expect(parsed.withoutMessage.owner).not.toContain('<b>Message:</b>');
      expect(parsed.withoutMessage.confirm).not.toContain('<b>Message:</b>');
      expect(parsed.omittedMessage.owner).not.toContain('<b>Message:</b>');
      expect(parsed.omittedMessage.confirm).not.toContain('<b>Message:</b>');
      expect(parsed.rawFormatOnly.formatDisplay).toBe(
        'Custom DJ Set — 4 hrs (From $2,500)',
      );

      expect(parsed.legacy.hasFormat).toBe(false);
      expect(parsed.legacy.showLegacy).toBe(true);
      expect(parsed.legacy.owner).toContain('Select a service:</b> Wedding');
      expect(parsed.legacy.confirm).toContain('Select a service:</b> Wedding');
      expect(parsed.legacy.text).toContain('Select a service: Wedding');
      expect(parsed.legacy.verizon).toContain('Type: Wedding');
      expect(parsed.legacy.owner).not.toContain('Performance Format:');
      expect(parsed.legacy.confirm).not.toContain('Performance Format:');
      expect(parsed.legacy.verizon).not.toContain('Performance Format:');
      expect(parsed.legacy.text).not.toContain('Performance Format:');
    },
  );

  it.skipIf(!hasPhp())(
    'renders wedding package leads without modular fields or Select a service',
    () => {
      const output = runPhp(`<?php
error_reporting(E_ALL);
ini_set('display_errors', '1');
set_error_handler(function ($severity, $message, $file, $line) {
    fwrite(STDERR, "PHP warning: $message in $file:$line\\n");
    exit(1);
});
require ${JSON.stringify(path.join(root, 'php/mscf-fields.php'))};
require ${JSON.stringify(path.join(root, 'php/mscf-mail.php'))};

function render_bundle($data) {
    ob_start();
    include ${JSON.stringify(path.join(root, 'php/templates/mscf-owner-notification.php'))};
    $owner = ob_get_clean();
    ob_start();
    include ${JSON.stringify(path.join(root, 'php/templates/mscf-user-confirmation.php'))};
    $confirm = ob_get_clean();
    ob_start();
    include ${JSON.stringify(path.join(root, 'php/templates/mscf-verizon-notification.php'))};
    $verizon = ob_get_clean();
    return [
        'owner' => $owner,
        'confirm' => $confirm,
        'verizon' => $verizon,
        'text' => mscfBuildConfirmationText($data),
    ];
}

$base = [
    'name' => 'Jane Doe',
    'email' => 'jane@example.com',
    'phone' => '(619) 555-0100',
    'venue' => 'The Pearl',
    'date_time' => 'June 15, 2027 at 5:00 PM',
    'attendance' => '120',
    'service' => 'Essentials — From $2,500',
    'vibes' => ['Epic'],
];

function wedding_case($base, $package, $addons, $message) {
    $post = [
        'event_type' => 'wedding',
        'wedding_package' => $package,
        'wedding_addons' => $addons,
        'format' => 'custom-dj',
        'sound' => 'club',
        'lighting' => 'dance-floor',
        'uplighting' => 'yes',
    ];
    $data = array_merge($base, mscfCollectOptionalLeadFields($post), [
        'service' => ucfirst($package) . ' — From $2,500',
    ]);
    if ($message !== null) {
        $data['message'] = $message;
    }
    return render_bundle($data);
}

echo json_encode([
    'essentialsAddons' => wedding_case($base, 'essentials', ['ceremony-sound', 'live-saxophone'], 'First dance please.'),
    'essentialsPlain' => wedding_case($base, 'essentials', [], ''),
    'signature' => wedding_case($base, 'signature', ['uplighting'], null),
    'luxury' => wedding_case($base, 'luxury', [], 'Need a late night set.'),
    'corporate' => render_bundle(array_merge($base, mscfCollectOptionalLeadFields([
        'event_type' => 'corporate',
        'format' => 'custom-dj',
        'format_rate' => 'From $2,500',
        'sound' => 'club',
        'lighting' => 'none',
        'uplighting' => 'no',
    ]))),
], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
`);
      const parsed = JSON.parse(output);

      const assertWedding = (bundle, packageLabel, addonsLabel) => {
        for (const key of ['owner', 'confirm', 'verizon', 'text']) {
          expect(bundle[key]).toContain(
            key === 'owner' || key === 'confirm'
              ? `Wedding Package:</b> ${packageLabel}`
              : `Wedding Package: ${packageLabel}`,
          );
          expect(bundle[key]).not.toContain('Select a service');
          expect(bundle[key]).not.toContain('Performance Format');
          expect(bundle[key]).not.toMatch(/(^|\n|>)Sound:/);
          expect(bundle[key]).not.toMatch(/(^|\n|>)Lighting:/);
          expect(bundle[key]).not.toContain('Architectural Uplighting:');
        }
        if (addonsLabel) {
          expect(bundle.owner).toContain(
            `Essentials add-ons:</b> ${addonsLabel}`,
          );
          expect(bundle.confirm).toContain(
            `Essentials add-ons:</b> ${addonsLabel}`,
          );
        } else {
          expect(bundle.owner).not.toContain('Essentials add-ons');
          expect(bundle.text).not.toContain('Essentials add-ons');
        }
      };

      assertWedding(
        parsed.essentialsAddons,
        'Essentials (From $2,500)',
        'Ceremony &amp; cocktail sound, Live Saxophone',
      );
      expect(parsed.essentialsAddons.text).toContain(
        'Essentials add-ons: Ceremony & cocktail sound, Live Saxophone',
      );
      expect(parsed.essentialsAddons.owner).toContain('First dance please.');
      assertWedding(parsed.essentialsPlain, 'Essentials (From $2,500)', '');
      expect(parsed.essentialsPlain.owner).not.toContain('<b>Message:</b>');
      assertWedding(parsed.signature, 'Signature (From $7,500)', '');
      assertWedding(parsed.luxury, 'Luxury (From $13,500)', '');
      expect(parsed.luxury.text).toContain('Need a late night set.');

      expect(parsed.corporate.owner).toContain('Performance Format:');
      expect(parsed.corporate.owner).toContain('Sound:</b> Club');
      expect(parsed.corporate.owner).not.toContain('Wedding Package');
    },
  );

  it.skipIf(!hasPhp())(
    'renders canonical wedding package prices even when the label is spoofed',
    () => {
      const output = runPhp(`<?php
error_reporting(E_ALL);
ini_set('display_errors', '1');
set_error_handler(function ($severity, $message, $file, $line) {
    fwrite(STDERR, "PHP warning: $message in $file:$line\\n");
    exit(1);
});
require ${JSON.stringify(path.join(root, 'php/mscf-fields.php'))};
echo mscfWeddingPackageDisplay([
    'event_type' => 'wedding',
    'wedding_package' => 'signature',
    'wedding_package_label' => 'Luxury (From $1)',
]), "\\n";
echo mscfWeddingPackageDisplay([
    'event_type' => 'wedding',
    'wedding_package_label' => 'Essentials',
]), "\\n";
`);
      expect(output.trim().split('\n')).toEqual([
        'Signature (From $7,500)',
        'Essentials (From $2,500)',
      ]);
    },
  );

  it.skipIf(!hasPhp())(
    'rejects empty wedding packages and strips crafted modular wedding fields',
    () => {
      const output = runPhp(`<?php
error_reporting(E_ALL);
ini_set('display_errors', '1');
set_error_handler(function ($severity, $message, $file, $line) {
    fwrite(STDERR, "PHP warning: $message in $file:$line\\n");
    exit(1);
});
require ${JSON.stringify(path.join(root, 'php/mscf-fields.php'))};
require ${JSON.stringify(path.join(root, 'php/mscf-mail.php'))};

$empty = mscfCollectOptionalLeadFields([
    'event_type' => 'Wedding',
    'format' => 'custom-dj',
    'sound' => 'club',
    'lighting' => 'none',
    'uplighting' => 'yes',
]);
$invalid = mscfCollectOptionalLeadFields([
    'event_type' => 'wedding',
    'wedding_package' => 'gold',
    'format' => 'dj-sax',
    'sound' => 'concert',
]);
$signatureCrafted = mscfCollectOptionalLeadFields([
    'event_type' => 'wedding',
    'wedding_package' => 'signature',
    'wedding_addons' => ['live-saxophone', 'uplighting'],
    'format' => 'custom-dj',
    'sound' => 'club',
    'lighting' => 'dance-floor',
    'uplighting' => 'yes',
]);
$validNoService = mscfWeddingPackageValidationError($signatureCrafted);

$base = [
    'name' => 'Jane Doe',
    'email' => 'jane@example.com',
    'phone' => '(619) 555-0100',
    'date_time' => 'June 15, 2027 at 5:00 PM',
    'attendance' => '120',
    'service' => 'Signature',
    'vibes' => ['Epic'],
    'event_type' => 'wedding',
    'event_type_label' => 'Wedding',
    'format' => 'custom-dj',
    'format_label' => 'Custom DJ Set — 4 hrs (From $2,500)',
    'sound_label' => 'Club',
    'lighting_label' => 'Dance Floor',
    'uplighting_label' => 'Yes',
];
ob_start();
$data = $base;
include ${JSON.stringify(path.join(root, 'php/templates/mscf-owner-notification.php'))};
$owner = ob_get_clean();

echo json_encode([
    'emptyError' => mscfWeddingPackageValidationError($empty),
    'invalidError' => mscfWeddingPackageValidationError($invalid),
    'validError' => $validNoService,
    'signatureAddons' => $signatureCrafted['wedding_addons'],
    'signatureFormat' => $signatureCrafted['format'],
    'signatureSound' => $signatureCrafted['sound_label'],
    'owner' => $owner,
    'text' => mscfBuildConfirmationText($base),
], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
`);
      const parsed = JSON.parse(output);
      expect(parsed.emptyError).toBe('Please select a wedding package');
      expect(parsed.invalidError).toBe('Please select a wedding package');
      expect(parsed.validError).toBe('');
      expect(parsed.signatureAddons).toEqual([]);
      expect(parsed.signatureFormat).toBe('');
      expect(parsed.signatureSound).toBe('');
      expect(parsed.owner).not.toContain('Performance Format');
      expect(parsed.owner).not.toContain('Sound:');
      expect(parsed.owner).not.toContain('Lighting:');
      expect(parsed.owner).not.toContain('Architectural Uplighting:');
      expect(parsed.owner).not.toContain('Select a service');
      expect(parsed.text).not.toContain('Performance Format');
      expect(parsed.text).not.toContain('Sound:');
      expect(parsed.text).not.toContain('Select a service');
    },
  );
});
