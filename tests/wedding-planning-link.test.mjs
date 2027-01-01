import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const helper = path.join(root, 'php/wedding-planning-link.php');
const lookup = path.join(root, 'php/wedding-planning-lookup.php');
const sqlFile = path.join(root, 'docs/wedding-planning-links.sql');

const db = {
  host: '127.0.0.1',
  name: 'djmisha_wpl',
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
      [
        '-h',
        db.host,
        '-u',
        db.user,
        `-p${db.pass}`,
        db.name,
        '-e',
        'SELECT 1',
      ],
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

function makeTempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'wedding-link-'));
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
  fs.writeFileSync(
    configPath,
    `<?php\nreturn ${phpArray(config)};\n`,
  );
  return configPath;
}

function phpArray(config) {
  const lines = Object.entries(config).map(
    ([key, value]) => `    ${JSON.stringify(key)} => ${JSON.stringify(value)},`,
  );
  return `[\n${lines.join('\n')}\n]`;
}

function runPhp(script, { env = {}, allowFailure = false } = {}) {
  const runnerPath = path.join(
    os.tmpdir(),
    `wedding-link-${process.pid}-${Math.random().toString(16).slice(2)}.php`,
  );
  fs.writeFileSync(runnerPath, script);
  try {
    return execFileSync('php', ['-d', 'display_errors=1', runnerPath], {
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

function resetTable() {
  mysql('DROP TABLE IF EXISTS wedding_planning_links');
  execFileSync(
    'mysql',
    ['-h', db.host, '-u', db.user, `-p${db.pass}`, db.name],
    { input: fs.readFileSync(sqlFile), encoding: 'utf8' },
  );
}

afterEach(() => {
  if (hasMysql()) {
    resetTable();
  }
});

describe('wedding planning short links', () => {
  it.skipIf(!hasPhp())('php -l accepts the short-link PHP files', () => {
    for (const file of [
      'php/wedding-planning-link.php',
      'php/wedding-planning-lookup.php',
      'php/wedding-thread.php',
    ]) {
      const output = execFileSync('php', ['-l', path.join(root, file)], {
        encoding: 'utf8',
      });
      expect(output).toContain('No syntax errors detected');
    }
  });

  it.skipIf(!hasPhp())(
    'builds slugs from names, accents, punctuation, couples, and long names',
    () => {
      const output = runPhp(`<?php
require ${JSON.stringify(helper)};
$long = 'Alexandria Cassandra Montgomery Wellington Huntington';
echo json_encode([
  'plain' => wplSlugFromName('Morgan Manini'),
  'accents' => wplSlugFromName('José García'),
  'punct' => wplSlugFromName('Jane!!! Doe???'),
  'couple' => wplSlugFromName('Jane & John'),
  'single' => wplSlugFromName('Madonna'),
  'empty' => wplSlugFromName('!!!'),
  'long' => wplSlugFromName($long),
  'longLen' => strlen(wplSlugFromName($long)),
  'suffix' => wplSlugWithSuffix(wplSlugFromName($long), 12),
  'valid' => wplIsValidSlug('morgan-manini'),
  'invalidDot' => wplIsValidSlug('pf.js'),
  'invalidCase' => wplIsValidSlug('Morgan'),
  'invalidHyphen' => wplIsValidSlug('-morgan'),
  'tooLong' => wplIsValidSlug(str_repeat('a', 41)),
  'random' => wplRandomCode(),
  'alphabet' => WPL_RANDOM_ALPHABET,
  'source' => str_contains(file_get_contents(${JSON.stringify(helper)}), 'random_int'),
], JSON_UNESCAPED_SLASHES);
`);
      const result = JSON.parse(output);
      expect(result.plain).toBe('morgan-manini');
      expect(result.accents).toBe('jose-garcia');
      expect(result.punct).toBe('jane-doe');
      expect(result.couple).toBe('jane-john');
      expect(result.single).toBe('madonna');
      expect(result.empty).toBe('');
      expect(result.longLen).toBeLessThanOrEqual(40);
      expect(result.long).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      expect(result.long.endsWith('-')).toBe(false);
      expect(result.suffix.length).toBeLessThanOrEqual(40);
      expect(result.suffix.endsWith('-12')).toBe(true);
      expect(result.valid).toBe(true);
      expect(result.invalidDot).toBe(false);
      expect(result.invalidCase).toBe(false);
      expect(result.invalidHyphen).toBe(false);
      expect(result.tooLong).toBe(false);
      expect(result.random).toMatch(/^[23456789abcdefghijkmnpqrstuvwxyz]{6}$/);
      expect(result.alphabet).toBe('23456789abcdefghijkmnpqrstuvwxyz');
      expect(result.alphabet).not.toMatch(/[01ol]/);
      expect(result.source).toBe(true);
    },
  );

  it.skipIf(!hasPhp() || !hasMysql())(
    'inserts a unique slug, adds -2 and -3 on collision, and falls back when the name is empty',
    () => {
      resetTable();
      const dir = makeTempDir();
      const configPath = writeConfig(dir);
      const output = runPhp(
        `<?php
require ${JSON.stringify(helper)};
$first = wplStoreLead([
  'name' => 'Morgan Manini',
  'tier' => 'signature',
  'message_id' => '<aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa@djmisha.com>',
  'email' => 'morgan@example.com',
]);
$second = wplStoreLead([
  'name' => 'Morgan Manini',
  'tier' => 'luxury',
  'message_id' => '<bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb@djmisha.com>',
  'email' => 'other@example.com',
]);
$third = wplStoreLead([
  'name' => 'Morgan Manini',
  'tier' => null,
  'message_id' => '<cccccccccccccccccccccccccccccccc@djmisha.com>',
  'email' => 'third@example.com',
]);
$fallback = wplStoreLead([
  'name' => '!!!',
  'tier' => 'essentials',
  'message_id' => '<dddddddddddddddddddddddddddddddd@djmisha.com>',
  'email' => 'empty@example.com',
]);
echo json_encode([
  'first' => $first,
  'second' => $second,
  'third' => $third,
  'fallback' => $fallback,
  'lookup' => wplLookupPublic($first),
  'unknown' => wplLookupPublic('no-such-lead'),
  'invalid' => wplLookupPublic('pf.js'),
], JSON_UNESCAPED_SLASHES);
`,
        { env: { CLIENT_EVENTS_CONFIG: configPath } },
      );
      const result = JSON.parse(output);
      expect(result.first).toBe('morgan-manini');
      expect(result.second).toBe('morgan-manini-2');
      expect(result.third).toBe('morgan-manini-3');
      expect(result.fallback).toMatch(/^[23456789abcdefghijkmnpqrstuvwxyz]{6}$/);
      expect(result.lookup).toEqual({
        name: 'Morgan Manini',
        tier: 'signature',
      });
      expect(result.unknown).toEqual({ name: '', tier: '' });
      expect(result.invalid).toEqual({ name: '', tier: '' });
      expect(JSON.stringify(result.lookup)).not.toContain('morgan@example.com');
      expect(JSON.stringify(result.lookup)).not.toContain('aaaaaaaa');
    },
  );

  it.skipIf(!hasPhp())(
    'keeps the SQL reference schema in sync with the shared create statement',
    () => {
      const phpSchema = runPhp(`<?php
require ${JSON.stringify(helper)};
echo WPL_CREATE_TABLE_SQL;
`);
      const sql = fs.readFileSync(sqlFile, 'utf8');
      expect(sql).toContain(phpSchema.trim());
      expect(phpSchema).toContain('PRIMARY KEY (slug)');
      expect(phpSchema).not.toContain('UNIQUE KEY');
      expect(sql).not.toContain('UNIQUE KEY');
    },
  );

  it.skipIf(!hasPhp() || !hasMysql())(
    'creates the missing table on SQLSTATE 42S02 and then inserts the slug',
    () => {
      mysql('DROP TABLE IF EXISTS wedding_planning_links');
      const dir = makeTempDir();
      const configPath = writeConfig(dir);
      const output = runPhp(
        `<?php
require ${JSON.stringify(helper)};
$slug = wplStoreLead([
  'name' => 'Jane Doe',
  'tier' => 'signature',
  'message_id' => '<aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa@djmisha.com>',
  'email' => 'jane@example.com',
]);
echo json_encode([
  'slug' => $slug,
  'lookup' => wplLookupPublic('jane-doe'),
], JSON_UNESCAPED_SLASHES);
`,
        { env: { CLIENT_EVENTS_CONFIG: configPath } },
      );
      expect(JSON.parse(output)).toEqual({
        slug: 'jane-doe',
        lookup: { name: 'Jane Doe', tier: 'signature' },
      });
    },
  );

  it.skipIf(!hasPhp())(
    'returns null from store when config or the table is missing',
    () => {
      const missing = path.join(
        os.tmpdir(),
        `missing-link-config-${process.pid}.php`,
      );
      const output = runPhp(
        `<?php
require ${JSON.stringify(helper)};
echo json_encode([
  'missing' => wplStoreLead([
    'name' => 'Jane Doe',
    'tier' => 'signature',
    'message_id' => '<aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa@djmisha.com>',
    'email' => 'jane@example.com',
  ]),
  'lookup' => wplLookupPublic('jane-doe'),
]);
`,
        { env: { CLIENT_EVENTS_CONFIG: missing } },
      );
      expect(JSON.parse(output)).toEqual({
        missing: null,
        lookup: { name: '', tier: '' },
      });
    },
  );

  it.skipIf(!hasPhp() || !hasMysql())(
    'lookup endpoint returns only name and tier with no-store and noindex headers',
    () => {
      resetTable();
      const dir = makeTempDir();
      const configPath = writeConfig(dir);
      runPhp(
        `<?php
require ${JSON.stringify(helper)};
wplStoreLead([
  'name' => 'Jane Doe',
  'tier' => 'signature',
  'message_id' => '<aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa@djmisha.com>',
  'email' => 'jane@example.com',
]);
`,
        { env: { CLIENT_EVENTS_CONFIG: configPath } },
      );

      const cases = ['jane-doe', 'unknown-lead', 'pf.js', 'Jane-Doe'];
      for (const slug of cases) {
        const raw = runPhp(
          `<?php
$_SERVER['REQUEST_METHOD'] = 'GET';
$_GET['slug'] = ${JSON.stringify(slug)};
include ${JSON.stringify(lookup)};
`,
          { env: { CLIENT_EVENTS_CONFIG: configPath } },
        );
        const parsed = JSON.parse(raw);
        expect(Object.keys(parsed).sort()).toEqual(['name', 'tier']);
        expect(raw).not.toContain('jane@example.com');
        expect(raw).not.toContain('aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa');
        if (slug === 'jane-doe') {
          expect(parsed).toEqual({ name: 'Jane Doe', tier: 'signature' });
        } else {
          expect(parsed).toEqual({ name: '', tier: '' });
        }
      }

      const headers = runPhp(
        `<?php
$_SERVER['REQUEST_METHOD'] = 'GET';
$_GET['slug'] = 'jane-doe';
include ${JSON.stringify(lookup)};
`,
        { env: { CLIENT_EVENTS_CONFIG: configPath } },
      );
      expect(JSON.parse(headers).name).toBe('Jane Doe');

      const lookupSource = fs.readFileSync(lookup, 'utf8');
      expect(lookupSource).toContain("header('Cache-Control: no-store')");
      expect(lookupSource).toContain(
        "header('X-Robots-Tag: noindex, nofollow')",
      );
    },
  );
});
