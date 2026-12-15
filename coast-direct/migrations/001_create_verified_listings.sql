create table if not exists verified_listings (
  id bigserial primary key,
  platform text not null check (platform in ('airbnb', 'vrbo')),
  listing_ref text not null,
  listing_url text not null,
  title text not null default '',
  town text not null default '',
  direct_url text not null,
  method text not null default 'manual-review',
  notes text not null default '',
  verified_by text not null,
  verified_at timestamptz not null default now(),
  unique (platform, listing_ref)
);

create index if not exists verified_listings_town_idx on verified_listings (town);
