// Separate published Google Sheets feeds. Keep both tabs published as CSV.
D.sheetUrl = ""; // Disable the old single-sheet importer in app.js.
D.fixtureSheetUrl = "https://docs.google.com/spreadsheets/d/e/2PACX-1vTjqgC40diM0GI2l1_QYJzXDC3ia_wxtF0_4STCq9iGILvNQQoQImrRC08H51jENnN2gzYb-__4iTaK/pub?output=csv";
D.resultSheetUrl = "https://docs.google.com/spreadsheets/d/e/2PACX-1vTuzIfwsRjQbbo7jahnvefAKbWU0tE-JGNIhtxeXtY0460uy-09pazflOK7pqgEx2QneWvp8GPH90Hm/pub?output=csv";

// Give news cards real local photos; all referenced images are in the repository root.
const NEWS_PHOTOS = ["match-1.jpg", "team.jpg", "match-2.jpg", "warmup-portrait.jpg", "mitundu.jpg"];
(D.news || []).forEach((item, index) => {
  if (!item.img) item.img = NEWS_PHOTOS[index % NEWS_PHOTOS.length];
});
