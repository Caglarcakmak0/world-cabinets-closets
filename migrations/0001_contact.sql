-- All timestamps are Unix seconds. A pending row is also the durable notification job.
CREATE TABLE inquiries (
  id TEXT PRIMARY KEY NOT NULL,
  created_at INTEGER NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  project TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','sending','sent','failed')),
  attempts INTEGER NOT NULL DEFAULT 0,
  due_at INTEGER,
  last_error TEXT,
  sent_at INTEGER
);

CREATE INDEX inquiries_due ON inquiries(due_at) WHERE due_at IS NOT NULL;

CREATE TABLE rate_limits (
  bucket TEXT PRIMARY KEY NOT NULL,
  expires_at INTEGER NOT NULL,
  hits INTEGER NOT NULL
);
CREATE INDEX rate_expiry ON rate_limits(expires_at);
