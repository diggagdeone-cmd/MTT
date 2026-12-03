// Separate published Google Sheets feeds. Keep both tabs published as CSV.
D.sheetUrl = ""; // Disable the old single-sheet importer in app.js.
D.fixtureSheetUrl = "https://docs.google.com/spreadsheets/d/e/2PACX-1vTjqgC40diM0GI2l1_QYJzXDC3ia_wxtF0_4STCq9iGILvNQQoQImrRC08H51jENnN2gzYb-__4iTaK/pub?output=csv";
D.resultSheetUrl = "https://docs.google.com/spreadsheets/d/e/2PACX-1vTuzIfwsRjQbbo7jahnvefAKbWU0tE-JGNIhtxeXtY0460uy-09pazflOK7pqgEx2QneWvp8GPH90Hm/pub?output=csv";

// The club has not confirmed a home ground. Add its official Facebook URL here
// once provided; other social accounts can be added after owner confirmation.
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

// Give news cards real local photos; all referenced images are in the repository root.
const NEWS_PHOTOS = ["match-1.jpg", "action-player.jpg", "match-2.jpg", "coach-wide.jpg", "mitundu.jpg"];
(D.news || []).forEach((item, index) => {
  if (!item.img || ["team.jpg", "warmup-portrait.jpg", "training.jpg"].includes(item.img)) {
    item.img = NEWS_PHOTOS[index % NEWS_PHOTOS.length];
  }
});
