-- 全站计数（单行，id 恒为 1）
CREATE TABLE IF NOT EXISTS site_stats (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  pv INTEGER NOT NULL DEFAULT 0,
  uv INTEGER NOT NULL DEFAULT 0
);
INSERT OR IGNORE INTO site_stats (id, pv, uv) VALUES (1, 0, 0);

-- 按路径的访问量（/hit 的 path 参数，规范化后以 / 开头）
CREATE TABLE IF NOT EXISTS page_stats (
  path TEXT PRIMARY KEY,
  pv INTEGER NOT NULL DEFAULT 0
);

-- 访客去重：只存加盐哈希 sha256(salt|ip|ua)，不存原始 IP / UA，不设 Cookie
CREATE TABLE IF NOT EXISTS visitors (
  hash TEXT PRIMARY KEY
);
