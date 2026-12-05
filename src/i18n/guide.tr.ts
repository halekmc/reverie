import type { GuideContent } from './guide'

export const guideTr: GuideContent = {
  eyebrow: 'Rehber',
  h1: 'Reverie’yi adım adım öğren.',
  lead: 'Panonu oluşturmaktan fotoğraf aramaya, kendi stickerlarını kesmekten baskıya hazır dosya almaya kadar her şey burada. Hesap gerekmez; her şey bu cihazda kalır.',
  toc: 'İçindekiler',
  openEditor: 'Bir pano oluştur',
  stepLabel: 'Adım',
  whenLabel: 'Ne zaman',
  tipLabel: 'İpucu',
  backToTop: 'Başa dön',
  sections: [
    {
      id: 'start',
      icon: 'board',
      title: 'Başlarken',
      intro: 'Bir panoya üç yoldan başlayabilirsin. Hangisini seçersen seç, her şey sonradan değiştirilebilir.',
      cards: [
        {
          icon: 'board',
          title: 'Şablondan başla',
          steps: ['Menüden Şablonlar’a git.', 'Beğendiğin şablonda “Bu şablonu kullan”a tıkla.', 'Örnek fotoğrafları ve yazıları kendi hayallerinle değiştir.'],
          tip: '“Beni şaşırt” her seferinde yeni fotoğraflarla rastgele bir şablon açar.',
        },
        {
          icon: 'sparkle',
          title: 'Akıllı yerleşimle başla',
          steps: ['Şablonlar sayfasında “Fotoğraflarımla oluştur”a tıkla.', 'Fotoğraflarını yükle ve bir stil seç.', 'Beğenene kadar “Karıştır”a bas, sonra “Bu yerleşimi kullan”a tıkla.'],
        },
        {
          icon: 'save',
          title: 'Kaydetme ve dil',
          steps: [
            'Yaptığın her değişiklik otomatik olarak bu cihaza kaydedilir; üst çubukta “Kaydedildi” yazısını görürsün.',
            'Panolarına istediğin zaman Panolarım sayfasından dönebilirsin.',
            'Dili menüdeki ya da editörün sol altındaki EN / TR düğmesiyle değiştirebilirsin.',
          ],
        },
      ],
    },
    {
      id: 'photos',
      icon: 'photo',
      title: 'Fotoğraf ekleme ve arama',
      intro: 'Editörde sol taraftaki Fotoğraf sekmesi üç kaynak sunar: kendi fotoğrafların, görsel arama ve seçilmiş kütüphane.',
      cards: [
        {
          icon: 'photo',
          title: 'Kendi fotoğrafını ekle',
          steps: ['“Fotoğraf yükle”ye tıkla ya da dosyaları doğrudan tuvale sürükle.', 'Yüklediğin fotoğraflar “Fotoğrafların” altında saklanır; tekrar kullanmak için tıklaman yeterli.'],
          tip: 'Fotoğrafların hiçbir sunucuya gönderilmez, yalnızca bu tarayıcıda durur.',
        },
        {
          icon: 'search',
          title: 'Görsel ara',
          steps: [
            'Arama kutusuna ne aradığını yaz; örneğin “gün batımı deniz”.',
            'Sonuçlardan birine tıkla, panoya eklensin. Ya da sonucu tuvalde istediğin yere sürükle.',
            'Büyük önizleme için görselin köşesindeki ⤢ düğmesini kullan; orada sanatçıyı, kaynağı ve lisansı görürsün.',
          ],
          tip: 'Kısa ve somut kelimeler en iyi sonucu verir. Az sonuç çıkarsa aynı şeyi İngilizce de dene (örneğin “sunset sea”).',
        },
        {
          icon: 'help',
          title: 'Kaynaklar ve lisanslar',
          steps: [
            'Arama, Openverse ve Wikimedia Commons’taki açık lisanslı görsellerde yapılır.',
            'Eklediğin her görselin sanatçısı, kaynağı ve lisansı fotoğrafla birlikte saklanır.',
            '“Tüm kaynaklar” menüsüyle tek bir kaynağı, biçim menüsüyle dikey, yatay ya da kare görselleri seçebilirsin.',
          ],
        },
      ],
    },
    {
      id: 'stickers',
      icon: 'sticker',
      title: 'Sticker oluşturucu',
      intro: 'Bir fotoğraftaki kişiyi, evcil hayvanı ya da nesneyi kesip kenarlıklı bir stickera dönüştürebilir veya yazı ve emojiyle rozet yapabilirsin. Hepsi tarayıcında çalışır; fotoğrafların cihazından çıkmaz.',
      recipe: {
        title: 'En hızlı yol: 30 saniyede fotoğraftan sticker',
        steps: [
          'Panoda bir fotoğraf seç ve sağdaki “Sticker yap” düğmesine bas.',
          'Akıllı seçim açıkken istediğin nesneye bir kez dokun.',
          'Kenarları Silgi ve Geri getir ile düzelt.',
          '“Fotoğrafın yerine koy” ya da “Panoya ekle” ile bitir.',
        ],
      },
      cards: [
        {
          icon: 'sticker',
          title: 'Oluşturucuyu aç',
          steps: [
            'Çıkartma sekmesinin en üstündeki “Fotoğraftan” ya da “Yazıdan” düğmesine bas.',
            'Ya da panoda bir fotoğraf seçip sağ paneldeki “Sticker yap”a tıkla.',
            'Fotoğraftan başlarsan yeni bir fotoğraf yükleyebilir, panodaki ya da daha önce yüklediğin fotoğraflardan birini seçebilirsin.',
          ],
        },
        {
          icon: 'sparkle',
          title: 'Akıllı seçim',
          when: 'Kalabalık arka planlı fotoğraflarda kişi, hayvan ya da nesne ayırmak için.',
          steps: [
            'Kesmek istediğin şeyin ortasına bir kez dokun.',
            'Eksik kalan bir parça varsa “Ekle” seçiliyken o parçaya da dokun.',
            'Fazla seçilen bir yer varsa “Çıkar”a geç ve o yere dokun.',
          ],
          tip: 'İlk kullanımda akıllı seçim birkaç saniye yüklenir; sonrasında anında çalışır.',
        },
        {
          icon: 'wand',
          title: 'Sihirli değnek',
          when: 'Düz renkli ya da yumuşak geçişli arka planlar için (stüdyo çekimi, gökyüzü, duvar).',
          steps: [
            'Silmek istediğin arka plana dokun; dokunduğun yer ve ona bitişik benzer renkli alan silinir.',
            'Arka planın kalan kısımlarına da dokun.',
            'Çok az siliniyorsa “Renk toleransı”nı artır, fazla siliniyorsa azalt.',
          ],
        },
        {
          icon: 'lasso',
          title: 'Kement',
          when: 'Saklamak istediğin alanı kabaca çevrelemek için.',
          steps: ['Parmağınla ya da fareyle saklamak istediğin alanın çevresini çiz.', 'Bırakınca çizginin dışında kalan her şey silinir.'],
          tip: 'Önce kementle kabaca kes, ardından silgiyle inceltmek çoğu zaman en hızlısıdır.',
        },
        {
          icon: 'eraser',
          title: 'Silgi ve Geri getir',
          when: 'Kenarları düzeltmek ve küçük hataları onarmak için.',
          steps: [
            'Silgi ile istemediğin yerlerin üzerini boya.',
            'Yanlışlıkla silinen yerleri Geri getir ile tekrar boya.',
            '“Fırça boyutu” ile ince işler için küçük, geniş alanlar için büyük fırça kullan.',
          ],
          tip: 'Silinen alanlar soluk olarak görünmeye devam eder, böylece neyi geri getireceğini görürsün.',
        },
        {
          icon: 'shapes',
          title: 'Şekil',
          when: 'Fotoğrafı daire, kalp, yıldız ya da rozet biçiminde kesmek için.',
          steps: [
            'Daire, oval, yuvarlak köşe, kalp, yıldız ya da rozet şekillerinden birini seç.',
            'Şekli yerleştirmek için fotoğrafa dokun ya da sürükle.',
            '“Şekil boyutu” ile büyüt veya küçült.',
          ],
          tip: 'Şekil, diğer araçlarla birlikte çalışır: önce nesneyi kes, sonra kalp içine al.',
        },
        {
          icon: 'text',
          title: 'Yazıdan rozet',
          steps: [
            'Oluşturucuda “Yazı ve emoji”ye geç.',
            'Yazını gir ve istersen bir emoji seç.',
            'Bir şekil (ya da “Sadece yazı”), yazı tipi ve renkleri seç.',
          ],
          tip: '“Sadece yazı” seçeneği beyaz kenarlı, kesilmiş kelime stickerları için idealdir.',
        },
        {
          icon: 'finish',
          title: 'Bitiş, kaydetme ve yeniden kullanma',
          steps: [
            '“Beyaz kenar” ile kesim kenarlığının kalınlığını, “Kenar rengi” ile rengini ayarla; kenarlık istemiyorsan sıfıra çek.',
            '“Yumuşak gölge” stickerı kâğıttan kalkıyormuş gibi gösterir.',
            'Kaydettiğin her sticker Çıkartma sekmesinde “Stickerlarım” altında saklanır; sürükleyerek tekrar kullanabilirsin.',
            'Panoda sticker normal bir görsel gibi taşınır, büyütülür, döndürülür ve dışa aktarılır.',
          ],
        },
      ],
    },
    {
      id: 'edit',
      icon: 'edit',
      title: 'Düzenleme',
      intro: 'Panodaki her şey seçilebilir, taşınabilir ve değiştirilebilir. Seçtiğin öğenin ayarları sağ panelde görünür.',
      cards: [
        {
          icon: 'edit',
          title: 'Taşı, büyüt, döndür',
          steps: [
            'Bir öğeye tıklayıp sürükleyerek taşı; köşelerden büyüt, üstteki tutamaçla döndür.',
            'Birden fazla öğe seçmek için Shift ile tıkla ya da boş bir alandan seçim kutusu çiz.',
            'Hizalama çizgileri öğeleri birbirine ve panonun ortasına göre hizalamana yardım eder.',
          ],
        },
        {
          icon: 'photo',
          title: 'Fotoğrafları güzelleştir',
          steps: [
            'Fotoğrafın çerçeve içindeki yerini değiştirmek için çift tıkla ya da “Kırp”a bas.',
            'Maske (daire, kemer…), çerçeve (polaroid, kenarlık) ve filtreleri sağ panelden seç.',
            'Parlaklık, kontrast, sıcaklık ve gölgeyi kaydırıcılarla ince ayarla.',
          ],
        },
        {
          icon: 'layers',
          title: 'Katmanlar ve kısayollar',
          steps: [
            'Katman sekmesinde öğeleri sırala, gizle ya da kilitle.',
            '⌘Z / ⇧⌘Z geri alır ve yineler; ⌘D çoğaltır; ⌫ siler.',
            'Ok tuşlarıyla öğeyi kaydır (Shift ile 10 kat). Boşluk tuşuna basılı tutup sürükleyerek tuvalde gezin.',
          ],
        },
      ],
    },
    {
      id: 'export',
      icon: 'download',
      title: 'Dışa aktarma ve baskı',
      intro: 'Sağ üstteki “Dışa aktar” düğmesi panonu nerede kullanacağına göre hazırlar.',
      cards: [
        {
          icon: 'download',
          title: 'Bir biçim seç',
          steps: [
            'Instagram (dikey, kare, hikâye), Pinterest, telefon ve masaüstü duvar kâğıdı ya da A4 / A3 baskı seçeneklerinden birini seç.',
            '“Uyarlanabilir” öğeleri yeni biçime göre yeniden yerleştirir; “Sığdır” panonun tamamını gösterir; “Doldur” kenardan kenara kırpar.',
            'Önizlemeyi sürükleyerek konumunu ayarla.',
          ],
        },
        {
          icon: 'save',
          title: 'Dosya türü',
          steps: [
            'Ekran ve sosyal medya için PNG ya da JPG seç.',
            'Baskı için PDF seç; baskı kalitesini (DPI) ve kenar boşluklarını ayarlayabilirsin.',
            'İndirilen dosyada fotoğraflar, yazılar ve stickerlar tam çözünürlükte olur.',
          ],
        },
      ],
    },
    {
      id: 'faq',
      icon: 'help',
      title: 'Sık sorulanlar',
      intro: 'Aklına takılabilecek birkaç şey.',
      cards: [],
    },
  ],
  faq: [
    {
      q: 'Panolarım nerede saklanıyor?',
      a: 'Bu tarayıcının kendi depolama alanında. Hesap ya da sunucu yok. Tarayıcının site verilerini silersen panoların da silinir; önemli panoları dışa aktararak yedekle.',
    },
    {
      q: 'Başka bir cihazda açabilir miyim?',
      a: 'Panolar şimdilik yalnızca oluşturuldukları tarayıcıda durur. Başka bir yerde kullanmak için panoyu PNG ya da PDF olarak dışa aktar.',
    },
    {
      q: 'Akıllı seçim neden ilk seferde bekliyor?',
      a: 'Fotoğrafları cihazında işleyebilmek için küçük bir yapay zekâ modeli (yaklaşık 20 MB) bir kez yüklenir. Sonraki kullanımlarda bekleme olmaz.',
    },
    {
      q: '“Bu fotoğraf burada düzenlenemiyor” uyarısı alıyorum.',
      a: 'Bazı web görselleri güvenlik nedeniyle düzenlenemez. Fotoğrafı cihazına kaydedip “Yükle” ile eklersen sorun çözülür.',
    },
    {
      q: 'Aramadan eklediğim görselleri kullanabilir miyim?',
      a: 'Sonuçlar açık lisanslı görsellerdir; lisans ve sanatçı bilgisi her görselle birlikte saklanır. Panonu yayımlayacaksan bu bilgiyi belirtmen iyi olur.',
    },
  ],
}
