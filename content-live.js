(() => {
  "use strict";
  const config = window.SUPABASE_CONFIG;
  if (!config || !window.supabase?.createClient || typeof D === "undefined") return;
  const client = window.supabase.createClient(config.url, config.key);

  async function loadPublishedContent() {
    try {
      const [newsResponse, squadResponse] = await Promise.all([
        client.from("news").select("id,published_at,category,title,body,image_url").eq("published", true).order("published_at", { ascending: false }),
        client.from("squad").select("id,full_name,shirt_number,position,photo_url").eq("active", true).order("shirt_number", { ascending: true, nullsFirst: false })
      ]);
      if (newsResponse.error) throw newsResponse.error;
      if (squadResponse.error) throw squadResponse.error;
      if (newsResponse.data?.length) D.news = newsResponse.data.map(item => ({
        id: item.id, d: item.published_at, cat: item.category, t: item.title, b: item.body, img: item.image_url || ""
      }));
      if (squadResponse.data?.length) D.squad = squadResponse.data.map(player => ({
        id: player.id, name: player.full_name, number: player.shirt_number, role: player.position, photo: player.photo_url || ""
      }));
      window.dispatchEvent(new Event("hashchange"));
    } catch (error) {
      console.warn("Live news/squad unavailable; showing the saved site content.", error);
    }
  }
  loadPublishedContent();
})();
