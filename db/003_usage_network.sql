set local search_path = funded_hiring;
-- The internet provider's name, used to tell scanners from people. IP addresses are never stored.
alter table usage_events add column network text;
