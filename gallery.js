(() => {
  const SUPABASE_URL =
    "https://vaierxfudtgzzcqaaaan.supabase.co";

  const SUPABASE_KEY =
    "sb_publishable_car6vg0_dnlvlHEu-_qRrg_Ay8uxPSO";

  const db = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
  );

  const form = document.getElementById("artwork-form");
  const button = document.getElementById("submit-artwork");
  const status = document.getElementById("submission-status");
  const gallery = document.getElementById("gallery-grid");
  const galleryStatus = document.getElementById("gallery-status");

  // Submit an artwork
  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (button.disabled) return;

    const canvas = document.getElementById("canvas");

    if (!canvas) {
      status.textContent = "Drawing canvas not found.";
      return;
    }

    const fields = new FormData(form);
    const token = fields.get("cf-turnstile-response");

    if (!token) {
      status.textContent =
        "Please complete the human verification.";
      return;
    }

    button.disabled = true;
    status.textContent = "Finding a place on the wall...";

    try {
      const response = await fetch(
        SUPABASE_URL + "/functions/v1/submit-artwork",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "apikey": SUPABASE_KEY
          },
          body: JSON.stringify({
            artist_name: fields.get("artist_name"),
            title: fields.get("title"),
            message: fields.get("message"),
            image: canvas.toDataURL("image/png"),
            turnstile_token: token
          })
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.error || result.message || "Submission failed."
        );
      }

      status.textContent =
        "Thank you! Your little masterpiece is waiting for approval.";

      form.reset();

    } catch (error) {
      status.textContent = error.message;

    } finally {
      button.disabled = false;
      window.turnstile?.reset();
    }
  });

  // Display approved artworks
  async function loadGallery() {
    try {
      const { data, error } = await db
        .from("artworks")
        .select("id, title, artist_name, message, image_path, created_at")
        .eq("approved", true)
        .order("created_at", { ascending: false })
        .limit(30);

      if (error) throw error;

      gallery.replaceChildren();

      if (!data.length) {
        galleryStatus.textContent =
          "The walls are still empty. Be the first to leave something!";
        return;
      }

      const { data: images, error: imageError } =
        await db.storage
          .from("artworks")
          .createSignedUrls(
            data.map(art => art.image_path),
            3600
          );

      if (imageError) throw imageError;

      const urls = new Map(
        images.map(image => [image.path, image.signedUrl])
      );

      let displayed = 0;

      for (const art of data) {
        const url = urls.get(art.image_path);

        if (!url) continue;

        const card = document.createElement("figure");
        card.className = "gallery-artwork";

        const img = document.createElement("img");
        img.src = url;
        img.alt = art.title;
        img.loading = "lazy";

        const caption = document.createElement("figcaption");

        const title = document.createElement("h3");
        title.textContent = art.title;

        const artist = document.createElement("small");
        artist.textContent = "By " + art.artist_name;

        const message = document.createElement("p");
        message.textContent = art.message || "";

        const date = document.createElement("small");
        date.textContent = new Date(
          art.created_at
        ).toLocaleDateString("en-CA");

        caption.append(title, artist, message, date);
        card.append(img, caption);
        gallery.appendChild(card);
        displayed++;
      }

      galleryStatus.textContent = displayed
        ? "Showing " + displayed + " recent little masterpieces."
        : "The drawings couldn't be loaded. Try refreshing.";

    } catch (error) {
      console.error(error);
      galleryStatus.textContent =
        "The gallery is temporarily unavailable.";
    }
  }

  loadGallery();
})();