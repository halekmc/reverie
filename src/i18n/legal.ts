import type { Lang } from '.'

/** Privacy policy and support pages (website and the iOS app share them). */

export type LegalSection = { id: string; title: string; body: string[] }
export type LegalPage = { eyebrow: string; h1: string; lead: string; updated: string; sections: LegalSection[] }

export const SUPPORT_ISSUES_URL = 'https://github.com/halekmc/reverie/issues'

const privacyEn: LegalPage = {
  eyebrow: 'Privacy policy',
  h1: 'Your dreams stay yours.',
  lead: 'Reverie is a vision board studio on the web and on iPhone and iPad. It is built so that we never see your boards, photos or words. This page explains exactly what happens to your data.',
  updated: 'Last updated: 15 December 2026',
  sections: [
    {
      id: 'summary',
      title: 'In short',
      body: [
        'Reverie does not collect, sell or share personal data. There are no accounts, no ads, no analytics and no tracking.',
        'Everything you make is stored on your own device.',
      ],
    },
    {
      id: 'app',
      title: 'The iPhone and iPad app',
      body: [
        'Your boards, photos, stickers and text are saved on your device, inside the app. Deleting the app deletes them.',
        'If you turn on iCloud sync, your boards are stored in your own private iCloud account. That storage is run by Apple and we cannot access it.',
        'Photos you add from your library or camera are copied into the app. The app only reads the photos you choose.',
        'Making stickers and cutting out subjects happens on your device with Apple’s built-in tools. Your photos are never uploaded.',
        'Diagnostics are off unless you turn them on in Settings. They use Apple’s MetricKit, stay on your device and are only sent if you choose to share them.',
      ],
    },
    {
      id: 'website',
      title: 'The website',
      body: [
        'On visionboard-studio.vercel.app your boards and photos are saved in your browser’s own storage. Clearing your browser data deletes them.',
        'The site is hosted by Vercel, which, like any web host, keeps short-lived technical logs (such as IP addresses) to run and protect the service. We do not use these logs to identify or follow you.',
      ],
    },
    {
      id: 'search',
      title: 'Image search',
      body: [
        'When you search for images, only the words you type are sent to Openverse and Wikimedia Commons, two open archives of freely licensed images. No account, name or device identifier is sent with them.',
        'On the website the search goes through our own small server, which passes the words on and does not store them.',
      ],
    },
    {
      id: 'children',
      title: 'Children',
      body: ['Reverie does not knowingly collect any information from anyone, including children under 13.'],
    },
    {
      id: 'changes',
      title: 'Changes and contact',
      body: [
        'If this policy changes, the new version will be posted on this page with a new date.',
        'Questions? Open an issue on our GitHub page (link on the Support page).',
      ],
    },
  ],
}

const privacyTr: LegalPage = {
  eyebrow: 'Gizlilik politikası',
  h1: 'Hayallerin sana ait.',
  lead: 'Reverie, web’de, iPhone’da ve iPad’de çalışan bir vizyon panosu stüdyosu. Panolarını, fotoğraflarını ve yazdıklarını bizim hiç görmeyeceğimiz şekilde tasarlandı. Bu sayfa, verilerine tam olarak ne olduğunu anlatıyor.',
  updated: 'Son güncelleme: 15 Aralık 2026',
  sections: [
    {
      id: 'summary',
      title: 'Kısaca',
      body: [
        'Reverie kişisel veri toplamaz, satmaz ve paylaşmaz. Hesap, reklam, analiz ya da takip yoktur.',
        'Oluşturduğun her şey kendi cihazında saklanır.',
      ],
    },
    {
      id: 'app',
      title: 'iPhone ve iPad uygulaması',
      body: [
        'Panoların, fotoğrafların, sticker’ların ve yazıların cihazında, uygulamanın içinde saklanır. Uygulamayı silersen bunlar da silinir.',
        'iCloud eşitlemeyi açarsan panoların kendi gizli iCloud hesabında saklanır. Bu alanı Apple işletir; bizim erişimimiz yoktur.',
        'Galeriden ya da kameradan eklediğin fotoğraflar uygulamaya kopyalanır. Uygulama yalnızca senin seçtiğin fotoğrafları okur.',
        'Sticker yapmak ve nesneleri dekupe etmek, Apple’ın cihaz içi araçlarıyla senin cihazında yapılır. Fotoğrafların hiçbir yere yüklenmez.',
        'Tanılama verileri, Ayarlar’dan açmadığın sürece kapalıdır. Apple’ın MetricKit altyapısını kullanır, cihazında kalır ve yalnızca sen paylaşmayı seçersen gönderilir.',
      ],
    },
    {
      id: 'website',
      title: 'Web sitesi',
      body: [
        'visionboard-studio.vercel.app üzerinde panoların ve fotoğrafların tarayıcının kendi depolama alanında saklanır. Tarayıcı verilerini temizlersen silinirler.',
        'Site Vercel üzerinde barındırılır. Vercel, her web sunucusu gibi, hizmeti çalıştırmak ve korumak için kısa süreli teknik kayıtlar (IP adresi gibi) tutar. Bu kayıtları seni tanımak ya da izlemek için kullanmayız.',
      ],
    },
    {
      id: 'search',
      title: 'Görsel arama',
      body: [
        'Görsel aradığında yalnızca yazdığın kelimeler, serbest lisanslı görsellerin açık arşivleri olan Openverse ve Wikimedia Commons’a gönderilir. Bunlarla birlikte hesap, isim ya da cihaz kimliği gönderilmez.',
        'Web sitesinde arama, kelimeleri yalnızca ileten ve saklamayan küçük bir sunucumuz üzerinden yapılır.',
      ],
    },
    {
      id: 'children',
      title: 'Çocuklar',
      body: ['Reverie, 13 yaşından küçük çocuklar dahil hiç kimseden bilerek bilgi toplamaz.'],
    },
    {
      id: 'changes',
      title: 'Değişiklikler ve iletişim',
      body: [
        'Bu politika değişirse yeni sürümü yeni tarihiyle bu sayfada yayınlanır.',
        'Sorun mu var? GitHub sayfamızda bir konu aç (bağlantı Destek sayfasında).',
      ],
    },
  ],
}

const supportEn: LegalPage = {
  eyebrow: 'Support',
  h1: 'How can we help?',
  lead: 'Answers to common questions about Reverie on iPhone, iPad and the web. If something is not here, write to us and we will get back to you.',
  updated: '',
  sections: [
    {
      id: 'contact',
      title: 'Contact us',
      body: [
        'Report a problem or ask a question by opening an issue on GitHub. Please include your device, the app version (Settings → About) and what happened.',
      ],
    },
    {
      id: 'where',
      title: 'Where are my boards saved?',
      body: [
        'In the app, on your device. On the website, in your browser. Nothing is stored on our servers, so we cannot recover a board that was deleted.',
      ],
    },
    {
      id: 'backup',
      title: 'How do I back up or move a board?',
      body: [
        'In the app, open the board, tap the More menu and choose Export. A Reverie project file keeps everything editable and opens in the app on any iPhone or iPad. You can also export an image or a print-ready PDF, in the app and on the website.',
      ],
    },
    {
      id: 'offline',
      title: 'Does it work offline?',
      body: ['Yes. Everything except image search works without an internet connection.'],
    },
    {
      id: 'language',
      title: 'How do I change the language?',
      body: ['In the app go to Settings → Language. On the website use the EN / TR switch at the top.'],
    },
    {
      id: 'delete',
      title: 'How do I delete my data?',
      body: [
        'Delete a board from its menu, or delete the app to remove everything. On the website, clear the site data in your browser settings.',
      ],
    },
  ],
}

const supportTr: LegalPage = {
  eyebrow: 'Destek',
  h1: 'Nasıl yardımcı olabiliriz?',
  lead: 'iPhone, iPad ve web’deki Reverie hakkında sık sorulan soruların cevapları. Aradığını bulamazsan bize yaz, dönüş yapalım.',
  updated: '',
  sections: [
    {
      id: 'contact',
      title: 'Bize ulaş',
      body: [
        'Bir sorunu bildirmek ya da soru sormak için GitHub’da bir konu aç. Lütfen cihazını, uygulama sürümünü (Ayarlar → Hakkında) ve ne olduğunu yaz.',
      ],
    },
    {
      id: 'where',
      title: 'Panolarım nerede saklanıyor?',
      body: [
        'Uygulamada cihazında, web sitesinde tarayıcında. Sunucularımızda hiçbir şey saklanmadığı için silinen bir panoyu geri getiremeyiz.',
      ],
    },
    {
      id: 'backup',
      title: 'Bir panoyu nasıl yedeklerim ya da taşırım?',
      body: [
        'Uygulamada panoyu aç, Diğer menüsüne dokun ve Dışa aktar’ı seç. Reverie proje dosyası her şeyi düzenlenebilir halde tutar ve herhangi bir iPhone ya da iPad’deki uygulamada açılır. Uygulamada ve web sitesinde görsel ya da baskıya hazır PDF olarak da dışa aktarabilirsin.',
      ],
    },
    {
      id: 'offline',
      title: 'İnternetsiz çalışıyor mu?',
      body: ['Evet. Görsel arama dışında her şey internet bağlantısı olmadan çalışır.'],
    },
    {
      id: 'language',
      title: 'Dili nasıl değiştiririm?',
      body: ['Uygulamada Ayarlar → Dil bölümüne git. Web sitesinde üstteki EN / TR düğmesini kullan.'],
    },
    {
      id: 'delete',
      title: 'Verilerimi nasıl silerim?',
      body: [
        'Bir panoyu kendi menüsünden sil ya da her şeyi kaldırmak için uygulamayı sil. Web sitesinde tarayıcı ayarlarından site verilerini temizle.',
      ],
    },
  ],
}

export const PRIVACY: Record<Lang, LegalPage> = { en: privacyEn, tr: privacyTr }
export const SUPPORT: Record<Lang, LegalPage> = { en: supportEn, tr: supportTr }
