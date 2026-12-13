// Private fallback for hosts where the Node.js selector fails to inject new variables.
const fs = require('node:fs');
const path = require('node:path');
function loadHotmartConfig(env = process.env) {
  if (!env.COMMERCE_DATA_DIR || (env.HOTMART_HOTTOK && env.HOTMART_DIRECT_DELIVERY !== undefined)) return;
  let fd;
  try {
    const dir = fs.realpathSync(env.COMMERCE_DATA_DIR);
    const d = fs.statSync(dir);
    if (!d.isDirectory() || (d.mode & 0o077) || dir.split(path.sep).some(s => ['public_html','public','dist','www'].includes(s))) throw Error('Unsafe directory');
    fd = fs.openSync(path.join(dir, 'hotmart-config.json'), fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW | fs.constants.O_NONBLOCK);
    const st = fs.fstatSync(fd);
    if (!st.isFile() || (st.mode & 0o077) || st.size > 8192 || (process.getuid && st.uid !== process.getuid())) throw Error('Unsafe file');
    const cfg = JSON.parse(fs.readFileSync(fd, 'utf8'));
    if (typeof cfg.HOTMART_HOTTOK !== 'string' || !cfg.HOTMART_HOTTOK.trim() || typeof cfg.HOTMART_DIRECT_DELIVERY !== 'boolean') throw Error('Invalid configuration');
    if (!env.HOTMART_HOTTOK) env.HOTMART_HOTTOK = cfg.HOTMART_HOTTOK.trim();
    if (env.HOTMART_DIRECT_DELIVERY === undefined) env.HOTMART_DIRECT_DELIVERY = String(cfg.HOTMART_DIRECT_DELIVERY);
  } catch (err) {
    if (err.code !== 'ENOENT') console.warn('TemplateLover: private Hotmart configuration unavailable or invalid');
  } finally {
    if (fd !== undefined) fs.closeSync(fd);
  }
}
module.exports = { loadHotmartConfig };
