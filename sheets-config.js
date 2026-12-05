// Google Sheets feeds have been disconnected. Fixtures and results are managed in Supabase Matches.
// Keep club presentation settings and local photo choices here.
delete D.club.ground;
D.club.social = {};

// Use only image files that are present in the repository.
Object.assign(D.photos, {
  about: "fans.jpg",
  train: "training-hurdles.jpg",
  team16: "fans.jpg",
  act: "action-player.jpg",
  act2: "action-player.jpg"
});
if (typeof GALLERY !== "undefined" && GALLERY[2]) GALLERY[2].f = "action-player.jpg";

// Give bundled news cards local photos; all referenced images are in the repository root.
const NEWS_PHOTOS = ["match-1.jpg", "action-player.jpg", "match-2.jpg", "coach-wide.jpg", "mitundu.jpg"];
(D.news || []).forEach((item, index) => {
  if (!item.img || ["team.jpg", "warmup-portrait.jpg", "training.jpg"].includes(item.img)) {
    item.img = NEWS_PHOTOS[index % NEWS_PHOTOS.length];
  }
});
