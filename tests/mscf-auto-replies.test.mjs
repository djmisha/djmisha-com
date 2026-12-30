import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { load } from 'cheerio';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const mailPath = path.join(root, 'php/mscf-mail.php');
const processorPath = path.join(root, 'php/process-multistep-form.php');

const base = {
  name: 'Maya Chen',
  email: 'maya@example.com',
  phone: '(619) 555-0100',
  venue: 'The Pearl',
  date_time: 'June 15, 2027 at 5:00 PM',
  attendance: '120',
  vibes: ['Chill'],
  message: 'Please play a first dance.',
};

function hasPhp() {
  try {
    execFileSync('php', ['-r', 'exit(0);'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

function renderConfirmation(data) {
  const runnerPath = path.join(
    os.tmpdir(),
    `mscf-auto-replies-${process.pid}-${Math.random().toString(16).slice(2)}.php`,
  );
  fs.writeFileSync(
    runnerPath,
    `<?php
$data = json_decode(getenv('MSCF_DATA'), true);
require getenv('MSCF_MAIL');
echo json_encode(
    [
        'html' => mscfRenderConfirmationHtml($data),
        'text' => mscfBuildConfirmationText($data),
        'greeting' => mscfGreetingName((string) ($data['name'] ?? '')),
        'key' => mscfConfirmationTemplateKey($data),
    ],
    JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR
);
`,
  );
  try {
    const stdout = execFileSync('php', [runnerPath], {
      cwd: root,
      encoding: 'utf8',
      env: {
        ...process.env,
        MSCF_DATA: JSON.stringify(data),
        MSCF_MAIL: mailPath,
      },
    });
    return JSON.parse(stdout);
  } finally {
    fs.unlinkSync(runnerPath);
  }
}

function htmlText(html) {
  return load(html)('body').text().replace(/\s+/g, ' ').trim();
}

function expectCopy(rendered, snippets) {
  for (const snippet of snippets) {
    expect(rendered.text).toContain(snippet);
    expect(htmlText(rendered.html)).toContain(snippet);
  }
}

function expectAbsent(rendered, snippets) {
  for (const snippet of snippets) {
    expect(rendered.text).not.toContain(snippet);
    expect(rendered.html).not.toContain(snippet);
  }
}

describe('event-type confirmation auto-replies', () => {
  const processor = fs.readFileSync(processorPath, 'utf8');
  const mailer = fs.readFileSync(mailPath, 'utf8');

  it('keeps subject, from, reply-to, and immediate send unchanged', () => {
    expect(processor).toContain("$EMAIL_SUBJECT      = 'Contact from djmisha.com'");
    expect(processor).toContain("$CONFIRM_FROM_EMAIL = 'info@djmisha.com'");
    expect(processor).toContain("$CONFIRM_FROM_NAME  = 'DJ Misha'");
    expect(processor).toContain("$confirmSubject = $EMAIL_SUBJECT . ' - ' . $data['name']");
    expect(processor).toContain(
      '$CONFIRM_FROM_NAME . " <" . $CONFIRM_FROM_EMAIL',
    );
    expect(processor).toContain('Reply-To: " . $CONFIRM_FROM_EMAIL');
    expect(processor).toContain(
      "mail($data['email'], $confirmSubject, $confirmationMail['body'], $confirmHeaders, '-f ' . $CONFIRM_FROM_EMAIL)",
    );
    expect(processor).not.toMatch(/sleep\s*\(/);
    expect(processor).not.toMatch(/cron/i);
    expect(mailer).toContain("'wedding' => __DIR__ . '/templates/confirmation/wedding.php'");
    expect(mailer).toContain('include $files[mscfConfirmationTemplateKey($data)]');
    expect(mailer).not.toContain('$data[\'event_type\'] .');
    expect(mailer).not.toMatch(/confirmation\/'\s*\.\s*\$/);
    for (const file of [
      'wedding.php',
      'corporate.php',
      'private.php',
      'destination.php',
      'fallback.php',
    ]) {
      const source = fs.readFileSync(
        path.join(root, 'php/templates/confirmation', file),
        'utf8',
      );
      expect(source).toContain("require_once __DIR__ . '/layout.php'");
      expect(source).toContain("require_once __DIR__ . '/signature.php'");
      expect(source).toContain("require_once __DIR__ . '/recap.php'");
      expect(source).toContain('mscfConfirmationOpen(');
      expect(source).toContain('mscfConfirmationSignature()');
      expect(source).toContain('mscfConfirmationRecap($data)');
    }
  });

  it.skipIf(!hasPhp())('renders the wedding essentials and signature/luxury lines', () => {
    const essentials = renderConfirmation({
      ...base,
      event_type: 'wedding',
      wedding_package: 'essentials',
    });
    expect(essentials.key).toBe('wedding');
    expectCopy(essentials, [
      'Hi Maya,',
      "Congratulations! I'm glad you found me. I build every DJ set around the couple.",
      'What kind of music would you love to hear at your wedding? Text me at (619) 786-2664.',
    ]);
    expectAbsent(essentials, ['Creative Direction Call']);
    expect(essentials.html).toContain(
      'href="sms:+16197862664"',
    );

    for (const wedding_package of ['signature', 'luxury', 'Signature']) {
      const premium = renderConfirmation({
        ...base,
        event_type: 'Wedding',
        wedding_package,
      });
      expectCopy(premium, [
        'What kind of music would you love to hear at your wedding? Text me at (619) 786-2664 and we can find a time for a Creative Direction Call.',
      ]);
    }
  });

  it.skipIf(!hasPhp())(
    'renders corporate copy and toggles the venue sentence and sax P.S.',
    () => {
      const plain = renderConfirmation({
        ...base,
        event_type: 'corporate',
        format: 'dj-sax',
        sound: 'club',
      });
      expect(plain.key).toBe('corporate');
      expectCopy(plain, [
        'Hi Maya,',
        "Thanks for thinking of me for your event. I've played for Tiffany & Co., Salesforce, and Intel, and I shape each DJ set around the room and the people in it.",
        'Are you picturing music in the background, a full dance floor, or a bit of both? A quick reply here is perfect.',
      ]);
      expect(plain.html).toContain('Tiffany &amp; Co.');
      expectAbsent(plain, [
        'And can you confirm the venue will be providing the sound system?',
        'P.S. I often perform with a live saxophonist to elevate the vibe. Happy to include that if it interests you.',
      ]);

      const venue = renderConfirmation({
        ...base,
        event_type: 'corporate',
        format: 'vinyl',
        sound: 'VENUE',
      });
      expectCopy(venue, [
        'Are you picturing music in the background, a full dance floor, or a bit of both? And can you confirm the venue will be providing the sound system? A quick reply here is perfect.',
      ]);
      expectAbsent(venue, [
        'P.S. I often perform with a live saxophonist to elevate the vibe. Happy to include that if it interests you.',
      ]);

      const custom = renderConfirmation({
        ...base,
        event_type: 'corporate',
        format: 'custom-dj',
        sound: 'club',
      });
      expectCopy(custom, [
        'Are you picturing music in the background, a full dance floor, or a bit of both? A quick reply here is perfect.',
        'P.S. I often perform with a live saxophonist to elevate the vibe. Happy to include that if it interests you.',
      ]);
      expectAbsent(custom, [
        'And can you confirm the venue will be providing the sound system?',
      ]);
      const signatureEnd = custom.html.indexOf('Reviews</a>');
      const psAt = custom.html.indexOf(
        'P.S. I often perform with a live saxophonist',
      );
      const recapAt = custom.html.indexOf(
        '<hr style="border:none;border-top:1px solid #ddd;margin:20px 0;" />',
      );
      expect(psAt).toBeGreaterThan(signatureEnd);
      expect(recapAt).toBeGreaterThan(psAt);
      expect(custom.html).toContain(
        '<p style="margin:16px 0 0;">P.S. I often perform with a live saxophonist to elevate the vibe. Happy to include that if it interests you.</p>',
      );
      expect(custom.text.indexOf('P.S. I often perform')).toBeGreaterThan(
        custom.text.indexOf('Reviews https://maps.google.com/?cid=4588623592185050136'),
      );
      expect(custom.text.indexOf("Here's what I have")).toBeGreaterThan(
        custom.text.indexOf('P.S. I often perform'),
      );

      const both = renderConfirmation({
        ...base,
        event_type: 'corporate',
        format: 'Custom-DJ',
        sound: 'venue',
      });
      expectCopy(both, [
        'Are you picturing music in the background, a full dance floor, or a bit of both? And can you confirm the venue will be providing the sound system? A quick reply here is perfect.',
        'P.S. I often perform with a live saxophonist to elevate the vibe. Happy to include that if it interests you.',
      ]);
    },
  );

  it.skipIf(!hasPhp())('renders private and destination copy', () => {
    const privateEvent = renderConfirmation({
      ...base,
      event_type: 'private',
    });
    expect(privateEvent.key).toBe('private');
    expectCopy(privateEvent, [
      'Hey Maya,',
      'Thanks for thinking of me for your party. I build every DJ set around your vision and your crowd.',
      'What kind of music would you like to hear? Text me at (619) 786-2664.',
    ]);

    const destination = renderConfirmation({
      ...base,
      event_type: 'destination',
      wedding_package: 'luxury',
    });
    expect(destination.key).toBe('destination');
    expectCopy(destination, [
      'Hi Maya,',
      "Congratulations! I've played from Hawaii to Montana to Nantucket, and I take care of the travel and production so you don't have to.",
      "I'd love to hear what kind of music you're picturing for your wedding. Text me at (619) 786-2664.",
    ]);
    expectAbsent(destination, ['Creative Direction Call']);
  });

  it.skipIf(!hasPhp())(
    'uses the fallback copy for a missing or unknown event type',
    () => {
      for (const data of [
        { ...base },
        { ...base, event_type: 'gala' },
        { ...base, event_type: '../wedding' },
      ]) {
        const rendered = renderConfirmation(data);
        expect(rendered.key).toBe('fallback');
        expectCopy(rendered, [
          'Hey Maya,',
          "Thanks for getting in touch — I've got your details, and I'd love to provide the music for your event!",
          'Texting is the quickest way to reach me, so look for my text soon, and feel free to text me directly at (619) 786-2664.',
        ]);
        expect(rendered.html).toContain('href="sms:+16197862664"');
        expect(rendered.text).toContain('xoxo,\nDJ Misha\n');
        expect(rendered.text).toContain(
          "Here's what I have for your event so far:",
        );
      }
    },
  );

  it.skipIf(!hasPhp())('builds couple greetings and ignores and inside names', () => {
    const cases = [
      ['Maya Chen', 'Maya'],
      ['Maya & Sam', 'Maya & Sam'],
      ['Maya and Sam', 'Maya and Sam'],
      ['Maya AND Sam Jones', 'Maya AND Sam'],
      ['Andrew', 'Andrew'],
      ['Sandy', 'Sandy'],
      ['Maya &', 'Maya'],
      ['& Sam', '&'],
      ['Maya and', 'Maya'],
    ];

    for (const [name, greeting] of cases) {
      const rendered = renderConfirmation({
        ...base,
        name,
        event_type: 'private',
      });
      expect(rendered.greeting).toBe(greeting);
      expect(rendered.text.startsWith(`Hey ${greeting},\n`)).toBe(true);
      expect(rendered.html).toContain(
        `<p style="margin:0 0 16px;">Hey ${greeting.replaceAll('&', '&amp;')},</p>`,
      );
    }
  });

  it.skipIf(!hasPhp())(
    'keeps HTML and plain text aligned and leaves headers to the processor',
    () => {
      const rendered = renderConfirmation({
        ...base,
        name: 'Maya & Sam',
        event_type: 'wedding',
        wedding_package: 'luxury',
      });
      expect(rendered.text).toContain('Hi Maya & Sam,');
      expect(rendered.html).toContain('Hi Maya &amp; Sam,');
      expect(rendered.html).toContain(
        '<a href="sms:+16197862664" style="color:#e44c65;">(619) 786-2664</a>',
      );
      expect(rendered.text).toContain('(619) 786-2664');
      expect(rendered.text).not.toContain('sms:');
      expect(rendered.html).toContain('xoxo,<br>DJ Misha');
      expect(rendered.html).not.toContain('DJ Misha and Team');
      expect(rendered.text).not.toContain('DJ Misha and Team');
      expect(processor).toContain(
        "$ownerSubject = $EMAIL_SUBJECT . ' - ' . $data['name']",
      );
    },
  );
});
