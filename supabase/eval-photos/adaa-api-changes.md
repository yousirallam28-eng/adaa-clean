# Changes needed inside the `adaa-api` Edge Function

The function's source is not in this repository, so these are the exact behaviors to add, not a drop-in patch.

1. `POST /api/evaluations` (create or update): the body may now contain
   - `photo`: a `data:image/jpeg;base64,...` string (the browser shrinks it to about 1280 px, usually 150 to 300 KB).
   - `removePhoto`: `true` to delete the current photo.

   When `photo` is present: reject it unless it starts with `data:image/jpeg;base64,` and decodes to 1 MB or less. Upload to bucket `eval-photos` at `<evaluationId>/<uuid>.jpg` with the service role, remove the previous file if there was one, then set `photo_path` and `photo_at = now()` on the evaluation. When `removePhoto` is true: remove the file and set both columns to null. Write the audit row as usual (add "photo added" or "photo removed" to its summary).

2. `GET /api/evaluations/:id`: add to the returned `evaluation` object
   - `photoUrl`: `createSignedUrl(photo_path, 3600)` (a link that expires in one hour), or leave it out when there is no photo.
   - `photoExpiresAt`: `photo_at + 7 days` as an ISO string.

   The list endpoint does not need the photo.

3. The photo is visible to the same roles that can already open that evaluation.
