// Small Turkish → English glossary of common vision-board words. Openverse and
// Wikimedia Commons are mostly tagged in English, so when a Turkish search comes
// back thin we retry those two sources with the translated words.
const G = {
  ev: 'home', evi: 'house', yuva: 'home', oda: 'room', mutfak: 'kitchen', bahçe: 'garden', balkon: 'balcony', salon: 'living room',
  kitap: 'book', okuma: 'reading', köşesi: 'nook', köşe: 'corner', kahve: 'coffee', çay: 'tea', kafe: 'cafe', kahvaltı: 'breakfast',
  deniz: 'sea', okyanus: 'ocean', plaj: 'beach', sahil: 'coast', kumsal: 'beach', dağ: 'mountain', dağı: 'mountain', orman: 'forest', göl: 'lake', nehir: 'river',
  gün: 'sun', batımı: 'sunset', doğumu: 'sunrise', gökyüzü: 'sky', yıldız: 'star', yıldızlar: 'stars', ay: 'moon', güneş: 'sun', bulut: 'cloud', kar: 'snow', yağmur: 'rain',
  çiçek: 'flower', çiçekler: 'flowers', pazarı: 'market', pazar: 'market', lale: 'tulip', gül: 'rose', papatya: 'daisy', ağaç: 'tree', yaprak: 'leaf', bitki: 'plant',
  seyahat: 'travel', tatil: 'holiday', yolculuk: 'journey', uçak: 'airplane', tren: 'train', araba: 'car', şehir: 'city', sokak: 'street', köprü: 'bridge', ada: 'island',
  iş: 'work', kariyer: 'career', ofis: 'office', çalışma: 'work', alanı: 'space', masa: 'desk', bilgisayar: 'laptop', toplantı: 'meeting', başarı: 'success', para: 'money',
  sağlık: 'health', spor: 'sport', koşu: 'running', yoga: 'yoga', meditasyon: 'meditation', yemek: 'food', sağlıklı: 'healthy', meyve: 'fruit', su: 'water', uyku: 'sleep',
  aşk: 'love', sevgi: 'love', çift: 'couple', düğün: 'wedding', aile: 'family', bebek: 'baby', çocuk: 'child', arkadaş: 'friends', köpek: 'dog', kedi: 'cat',
  eğitim: 'education', okul: 'school', üniversite: 'university', mezuniyet: 'graduation', öğrenci: 'student', defter: 'notebook', kalem: 'pen',
  lüks: 'luxury', minimal: 'minimal', modern: 'modern', vintage: 'vintage', huzur: 'calm', mutluluk: 'happiness', özgürlük: 'freedom', hayal: 'dream', hayaller: 'dreams',
  sabah: 'morning', akşam: 'evening', gece: 'night', yaz: 'summer', kış: 'winter', sonbahar: 'autumn', ilkbahar: 'spring', bahar: 'spring', mum: 'candle', müzik: 'music',
  sanat: 'art', resim: 'painting', fotoğraf: 'photo', moda: 'fashion', elbise: 'dress', ayakkabı: 'shoes', mimari: 'architecture', kemer: 'arch', pencere: 'window',
  rahat: 'cozy', sıcak: 'warm', mavi: 'blue', pembe: 'pink', beyaz: 'white', siyah: 'black', yeşil: 'green', altın: 'gold', ahşap: 'wooden', taş: 'stone',
}

/** Returns an English rendering of a Turkish query, or null if no word is known. */
export function translateTr(q) {
  let hit = false
  const out = q
    .toLocaleLowerCase('tr-TR')
    .split(/\s+/)
    .map((w) => {
      const e = G[w]
      if (e) hit = true
      return e ?? w
    })
    .join(' ')
  return hit ? out : null
}
