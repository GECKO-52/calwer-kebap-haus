import 'dotenv/config';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { createSupabaseQrStore } from './supabaseStore';
import { resolveQrSlug } from './resolve';

const URL = process.env.VITE_SUPABASE_URL;
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

const haveCreds = Boolean(URL && KEY);
const describeLive = haveCreds ? describe : describe.skip;

describeLive('Supabase QR store — live DB roundtrip', () => {
  let admin: SupabaseClient;
  const slug = `itest${Date.now().toString(36)}`;

  beforeAll(async () => {
    admin = createClient(URL!, KEY!, { auth: { persistSession: false } });
    const { error } = await admin.from('qr_codes').insert({
      slug,
      type: 'flyer',
      targetPath: '/?src=itest',
      label: 'vitest-integration',
    });
    if (error) throw error;
  });

  afterAll(async () => {
    if (admin) {
      await admin.from('qr_codes').delete().eq('slug', slug);
    }
  });

  it('findBySlug returns the real row with all fields mapped', async () => {
    const store = createSupabaseQrStore(admin);
    const rec = await store.findBySlug(slug);

    expect(rec).not.toBeNull();
    expect(rec!.slug).toBe(slug);
    expect(rec!.type).toBe('flyer');
    expect(rec!.targetPath).toBe('/?src=itest');
    expect(rec!.scansTotal).toBe(0);
    expect(rec!.active).toBe(true);
    expect(rec!.lastScanAt).toBeNull();
  });

  it('findBySlug returns null for non-existent slug', async () => {
    const store = createSupabaseQrStore(admin);
    const rec = await store.findBySlug('does-not-exist-' + Date.now());
    expect(rec).toBeNull();
  });

  it('resolveQrSlug increments scansTotal atomically in DB', async () => {
    const store = createSupabaseQrStore(admin);
    const when = new Date();

    const result = await resolveQrSlug(slug, store, when);
    expect(result.found).toBe(true);

    const { data } = await admin
      .from('qr_codes')
      .select('scansTotal,lastScanAt')
      .eq('slug', slug)
      .single();
    expect(data!.scansTotal).toBe(1);
    expect(data!.lastScanAt).not.toBeNull();
  });

  it('two sequential resolves end up at scansTotal=3 (cumulative)', async () => {
    // previous test left it at 1
    const store = createSupabaseQrStore(admin);
    await resolveQrSlug(slug, store, new Date());
    await resolveQrSlug(slug, store, new Date());

    const { data } = await admin
      .from('qr_codes')
      .select('scansTotal')
      .eq('slug', slug)
      .single();
    expect(data!.scansTotal).toBe(3);
  });

  it('resolveQrSlug returns found:false and does NOT increment when slug is inactive', async () => {
    await admin.from('qr_codes').update({ active: false }).eq('slug', slug);

    const store = createSupabaseQrStore(admin);
    const result = await resolveQrSlug(slug, store, new Date());
    expect(result).toEqual({ found: false });

    const { data } = await admin
      .from('qr_codes')
      .select('scansTotal')
      .eq('slug', slug)
      .single();
    expect(data!.scansTotal).toBe(3); // unchanged

    // restore for any later suite; afterAll deletes anyway
    await admin.from('qr_codes').update({ active: true }).eq('slug', slug);
  });
});

if (!haveCreds) {
  // Loud skip reason in test output — no silent passes.
  // eslint-disable-next-line no-console
  console.warn(
    '[qr integration] SKIPPED: VITE_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY not set'
  );
}
