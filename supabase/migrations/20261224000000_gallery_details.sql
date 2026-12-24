alter table public.gallery_captions
  drop constraint gallery_captions_caption_check,
  alter column caption set default '',
  add constraint gallery_captions_caption_check check (char_length(caption) <= 120),
  add column car text not null default '' check (char_length(car) <= 60),
  add column service text not null default '' check (char_length(service) <= 80),
  add column duration text not null default '' check (char_length(duration) <= 40),
  add constraint gallery_captions_not_empty check (caption <> '' or car <> '' or service <> '' or duration <> '');
