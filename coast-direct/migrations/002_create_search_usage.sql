create table if not exists search_usage (
  day date not null,
  viewer text not null,
  queries integer not null default 0,
  primary key (day, viewer)
);
