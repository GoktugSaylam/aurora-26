/**
 * Story beats for each sequential task. Each task is a short typing mini-game
 * that advances the Aurora-26 Christmas homecoming story.
 * Prompts are lowercase ASCII (Turkish chars are auto-normalized while typing).
 */
export const TASK_STORIES = {
  scan: {
    chapter: 'BÖLÜM 1 // KARANLIK',
    intro:
      "24 Aralık, 22:00 UTC. Aurora-26 karanlığa gömüldü. Voltaj 28V'tan 19V'a düşüyor. Ece Yıldız telsizden fısıldıyor: \"Önce nedenini bulmalıyız.\" SCOUT güç hattına doğru süzülüyor.",
    prompts: ['tarama baslat', 'guc hattini analiz et'],
    outro: 'Tarama tamamlandı: ana sigorta yanmış. Sorunun kaynağı bulundu.',
  },
  power_fix: {
    chapter: 'BÖLÜM 2 // IŞIK',
    intro:
      'SPARK yedek sigortayı kıskaçlarıyla tutuyor. Elinizde yalnızca bir tane var — hata yapma şansınız yok. Mert Kaya nefesini tutmuş izliyor.',
    prompts: ['sigortayi yerlestir', 'ana hatti ac'],
    outro: 'Koridor ışıkları tek tek yanıyor. Voltaj 28V. İstasyon yeniden nefes alıyor.',
  },
  life_fix: {
    chapter: 'BÖLÜM 3 // NEFES',
    intro:
      "Işıklar geldi ama hava ağırlaşıyor. CO₂ göstergesi 8'e tırmandı, Mert öksürüyor. PATCH son CO₂ filtresini yaşam destek ünitesine taşıyor.",
    prompts: ['filtreyi degistir', 'temiz hava ver'],
    outro: 'Fanlar hızlanıyor, CO₂ 3\'e düştü. Oksijen tüketimi yarıya indi.',
  },
  comms_fix: {
    chapter: 'BÖLÜM 4 // SESLER',
    intro:
      'Hava temizlendi. Selin Aras parazitli hoparlörden tanıdık bir ses duyuyor... Dünya\'dan, ailesinden. Sinyal %45 — kelimeler kopuk kopuk geliyor.',
    prompts: ['veri kablosunu bagla', 'beni duyuyor musunuz'],
    outro: '"Ağacın ışıklarını açık bıraktık!" Sinyal %85. Aileler artık net duyuluyor.',
  },
  attitude_fix: {
    chapter: 'BÖLÜM 5 // YÖN',
    intro:
      'Komutan Deniz Ayaz pencereden Dünya\'ya bakıyor: "Eve dönmek için önce doğru yöne bakmalıyız." Yönelim kontrol kartı yanmış, 12 derece sapma var.',
    prompts: ['yeni karti tak', 'yonelim sistemini baslat'],
    outro: 'Kart yanıt veriyor. Sırada ince kalibrasyon var.',
  },
  calibrate: {
    chapter: 'BÖLÜM 6 // DENGE',
    intro:
      'Kart takıldı ama jiroskop hâlâ sarsılıyor. Komutan Deniz Ayaz yıldız haritasını masaya yaydı: "Aurora-26\'yı Orion kuşağına hizalayacağız. Her sapma, eve dönüşü bir dakika geciktirir."',
    prompts: ['jiroskopu dengelle', 'oriona hizalan'],
    outro: 'Sapma 0.1 dereceye indi. Jiroskop Orion\'a kilitlendi — dönüş rotası net.',
  },
  dock_fix: {
    chapter: 'BÖLÜM 7 // KİLİT',
    intro:
      'Kapsül hizalandı. Son engel: ayrılış mandalının valf contası. PATCH contayı yerine bastırırken herkes kapsülün kapısında bekliyor.',
    prompts: ['contayi yerlestir', 'ayrilis kilidini hazirla'],
    outro: 'Mandal yeşil yanıyor. Kapsül ayrılmaya hazır.',
  },
  verify: {
    chapter: 'BÖLÜM 8 // EVE DÖNÜŞ',
    intro:
      'Dört astronot kapsülde, kemerler bağlı. NOVA son kontrol listesini okuyor. Noel sabahına az kaldı — son komutları onaylayın.',
    prompts: ['sistemler nominal', 'aurora eve donuyor'],
    outro: 'Tüm sistemler nominal. Kalkış onayı verildi. Mutlu Noeller, Aurora-26!',
  },
  // Yan bakım üniteleri — küçük mürettebat vinyetleri (tekrar oynanabilir; her ziyarette rastgele set)
  side_o2: {
    chapter: 'YAN KAYIT // NEFES',
    intro:
      "Basınç düşüyor. Mert Kaya panik yapmadan derin nefesler alıyor. Ece Yıldız pompaya dokundu: \"Sakin nefes al, Mert. Basıncı biz tutarız.\"",
    promptSets: [
      ['basinci yukselt', 'o2 pompasina guc ver'],
      ['pompayi calistir', 'hava akisini dengelle'],
      ['reservuari doldur', 'basinci nominal tut'],
    ],
    outros: [
      'Basınç %100. Mert gülümsedi: "Karda yürür gibi nefes alıyorum şimdi."',
      'Pompa tam gaz. Ece Yıldız kayda geçti: "Basınç nominal — Noel kutlaması için nefes güvende."',
      'Valfler hizalandı. Mert derin bir nefes aldı: "Babanın çorabı asmak için hâlâ nefesim var."',
    ],
  },
  side_breaker: {
    chapter: 'YAN KAYIT // IŞIKLAR',
    intro:
      "Koridor ağacının ışıkları titriyor. Selin Aras panoya yanaştı: \"Dünya'dan görenler sanmasın ki istasyon sönüyor. Noel ışıklarımız sabit parlasın.\"",
    promptSets: [
      ['salteri kilitle', 'hatti dengele'],
      ['ana hatti sabitle', 'stabiliteyi yukselt'],
      ['sigorta barini onar', 'guç akisini kesintisiz tut'],
    ],
    outros: [
      'Şalter kilitlendi, ışıklar duruldu. Selin fısıldadı: "Dışarıdan bakan herkes için yıldız gibiyiz."',
      'Hat stabil. Ağacın ışıkları sabit parlıyor — Selin bir kar tanesi asmak için fırsat kolluyor.',
      'Stabilite %100. Deniz Ayaz onayladı: "Kalkış için enerji yolu tertemiz."',
    ],
  },
  side_temp: {
    chapter: 'YAN KAYIT // SICAKLIK',
    intro:
      "Kabin soğuyor, pencere kenarında ince bir kırağı oluşuyor. Deniz Ayaz donan cama dokundu: \"Dışarısı kar gibi. İçerisi Noel gecesi gibi sıcak kalmalı.\"",
    promptSets: [
      ['sicakligi artir', 'kabini isit'],
      ['termostati ayarla', 'isi dengede tut'],
      ['isiticiyi baslat', 'kabin isi yirmiiki'],
    ],
    outros: [
      'Kabin 22°C\'ye döndü. Mert battaniyesiyle geldi: "Noel akşamı gibi oldu."',
      'Isıtıcı dengelendi. Deniz Ayaz gülümsedi: "Sıcak kakao havası geldi mi bana, yoksa öyle mi hissediyorum?"',
      'Kırağı eridi. Selin termostata yapıştı: "Artık fırında kurabiye bile pişirebiliriz."',
    ],
  },
};
