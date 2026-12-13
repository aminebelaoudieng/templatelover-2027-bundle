import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, chmodSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import config from '../hotmart-config.cjs';
test('private Hotmart configuration loads missing values only and rejects public permissions', () => {
  const dir = mkdtempSync(join(tmpdir(), 'tl-config-'));
  const file = join(dir,'hotmart-config.json');
  try {
    writeFileSync(file, JSON.stringify({HOTMART_HOTTOK:'fictional-test-token',HOTMART_DIRECT_DELIVERY:true}),{mode:0o600});
    const env={COMMERCE_DATA_DIR:dir};
    config.loadHotmartConfig(env);
    assert.equal(env.HOTMART_HOTTOK,'fictional-test-token');
    assert.equal(env.HOTMART_DIRECT_DELIVERY,'true');
    const existing={COMMERCE_DATA_DIR:dir,HOTMART_HOTTOK:'existing',HOTMART_DIRECT_DELIVERY:'false'};
    config.loadHotmartConfig(existing);
    assert.equal(existing.HOTMART_HOTTOK,'existing');
    assert.equal(existing.HOTMART_DIRECT_DELIVERY,'false');
    chmodSync(file,0o644);
    const rejected={COMMERCE_DATA_DIR:dir};
    config.loadHotmartConfig(rejected);
    assert.equal(rejected.HOTMART_HOTTOK,undefined);
    assert.equal(rejected.HOTMART_DIRECT_DELIVERY,undefined);
  } finally {rmSync(dir,{recursive:true,force:true})}
});
