create policy "anyone lists gallery photos"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'gallery');
