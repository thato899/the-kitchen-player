import Image from "next/image";
import { getGalleryItems } from "@/lib/gallery";

export default async function GalleryPage() {
  const galleryItems = await getGalleryItems();

  return (
    <main className="section">
      <div className="section-head">
        <div>
          <p className="eyebrow">Open gallery</p>
          <h1>Past work and event stories.</h1>
        </div>
        <p>
          Gallery content is public, while bookings, receipts, and payment
          history stay behind verified client and admin access.
        </p>
      </div>
      {galleryItems.length > 0 ? (
        <div className="grid">
          {galleryItems.map((item) => (
            <article className="card" key={item.id ?? item.title}>
              <Image alt={item.title} height={675} src={item.imageUrl} width={900} />
              <div className="card-body">
                <h3>{item.title}</h3>
                <p>{item.story}</p>
                {item.priceTag ? <strong>{item.priceTag}</strong> : null}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <p>No published albums yet. Check back soon.</p>
      )}
    </main>
  );
}
