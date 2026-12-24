set local search_path = funded_hiring;
alter table usage_events drop constraint usage_events_action_check;
alter table usage_events add constraint usage_events_action_check
  check (action in ('visit', 'flip', 'filter', 'open_job', 'open_link', 'share'));
alter table usage_events add column country text;
