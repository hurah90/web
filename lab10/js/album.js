// Даалгавар 4. class Album
// Зургууд private #photos талбарт хадгалагдана. Гаднаас зөвхөн ХУУЛБАР авна.

const clone = (value) => structuredClone(value);

export class Album {
  #photos;

  constructor(photos = []) {
    this.#photos = clone(photos);
  }

  get size() {
    return this.#photos.length;
  }

  // ГҮН хуулбар: буцаасан массив, объект, tags-ийг өөрчилсөн ч цомог өөрчлөгдөхгүй
  get photos() {
    return clone(this.#photos);
  }

  find(id) {
    const photo = this.#photos.find((p) => p.id === id);
    return photo ? clone(photo) : undefined;
  }

  // id байхгүй бол хамгийн их id + 1. likes = 0, tags = [] анхдагч.
  add(photo) {
    if (!photo || typeof photo.title !== 'string' || photo.title.trim() === '') {
      throw new TypeError('Зургийн нэр (title) заавал байна.');
    }
    const nextId = this.#photos.reduce((max, p) => Math.max(max, p.id), 0) + 1;
    const id = photo.id ?? nextId;
    if (this.#photos.some((p) => p.id === id)) {
      throw new Error(`id ${id} аль хэдийн байна.`);
    }
    const item = { likes: 0, tags: [], ...clone(photo), id };
    this.#photos = [...this.#photos, item];
    return clone(item);
  }

  // Устгасан бол true, олдоогүй бол false
  remove(id) {
    const before = this.#photos.length;
    this.#photos = this.#photos.filter((p) => p.id !== id);
    return this.#photos.length < before;
  }

  // Шинэ like тоог буцаана. Олдоогүй бол null.
  like(id) {
    const photo = this.#photos.find((p) => p.id === id);
    if (!photo) return null;
    this.#photos = this.#photos.map((p) => (p.id === id ? { ...p, likes: p.likes + 1 } : p));
    return photo.likes + 1;
  }

  // JSON.stringify(album) үүнийг дуудна
  toJSON() {
    return this.photos;
  }

  // JSON мөр эсвэл массиваас цомог үүсгэнэ. new this(...) тул FeaturedAlbum.from ч ажиллана.
  static from(json) {
    const data = typeof json === 'string' ? JSON.parse(json) : json;
    if (!Array.isArray(data)) throw new TypeError('JSON нь зургийн массив байх ёстой.');
    return new this(data);
  }
}

// Нэмэлт даалгавар: хамгийн олон like-тай count зургийг автоматаар онцолно
export class FeaturedAlbum extends Album {
  #featuredIds = [];

  constructor(photos = [], count = 3) {
    super(photos);
    this.count = count;
    this.#refresh();
  }

  #refresh() {
    this.#featuredIds = this.photos
      .toSorted((a, b) => b.likes - a.likes || a.id - b.id)
      .slice(0, this.count)
      .map((p) => p.id);
  }

  // «Онцлох» зургийн жагсаалт (хуулбар)
  get featured() {
    return this.#featuredIds.map((id) => this.find(id));
  }

  isFeatured(id) {
    return this.#featuredIds.includes(id);
  }

  like(id) {
    const likes = super.like(id);
    if (likes !== null) this.#refresh();
    return likes;
  }

  add(photo) {
    const added = super.add(photo);
    this.#refresh();
    return added;
  }

  remove(id) {
    const removed = super.remove(id);
    if (removed) this.#refresh();
    return removed;
  }
}
