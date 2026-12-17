const MONTH_MAP: Record<string, string> = {
  Ocak: "Jan",
  Şubat: "Feb",
  Mart: "Mar",
  Nisan: "Apr",
  Mayıs: "May",
  Haziran: "Jun",
  Temmuz: "Jul",
  Ağustos: "Aug",
  Eylül: "Sep",
  Ekim: "Oct",
  Kasım: "Nov",
  Aralık: "Dec",
  Oca: "Jan",
  Şub: "Feb",
  Mar: "Mar",
  Nis: "Apr",
  May: "May",
  Haz: "Jun",
  Tem: "Jul",
  Ağu: "Aug",
  Eyl: "Sep",
  Eki: "Oct",
  Kas: "Nov",
  Ara: "Dec",
}

const WEEKDAY_MAP: Record<string, string> = {
  Pazartesi: "Monday",
  Salı: "Tuesday",
  Çarşamba: "Wednesday",
  Perşembe: "Thursday",
  Cuma: "Friday",
  Cumartesi: "Saturday",
  Pazar: "Sunday",
  Pzt: "Mon",
  Sal: "Tue",
  Çar: "Wed",
  Per: "Thu",
  Cum: "Fri",
  Cmt: "Sat",
  Paz: "Sun",
}

type PatternRule = [RegExp, (...args: string[]) => string]

const RULES: PatternRule[] = [
  // Multi-line headlines
  [/^Nerede\nbuluşacaksınız\?$/i, () => "Where\nwill you meet?"],
  [/^Katılımcılara ne\nsöylemek istersin\?$/i, () => "What would you like\nto tell participants?"],
  [/^Başvurunu\ninceliyoruz\.$/i, () => "Reviewing your\napplication."],
  [/^Hesabın\nincelemede\.$/i, () => "Your account is\nunder review."],
  [/^Her adımda\nküçük bir ipucu\.$/i, () => "A small tip\nat every step."],
  [/^Neler seni\nheyecanlandırır\?$/i, () => "What excites\nyou most?"],
  [/^Seni biraz daha\ntanıyalım\.$/i, () => "Let's get to\nknow you."],
  [/^Referansla başlayan\nözel bir topluluk\.$/i, () => "A private community\nthat begins by referral."],
  [/^Bu etkinlik\nkime açık\?$/i, () => "Who can join\nthis event?"],
  [/^Etkinliğine\nbir yüz ver\.$/i, () => "Give your event\na face."],
  [/^Etkinlik\noluşturamıyorsun$/i, () => "You can't\ncreate an event"],
  [/^Seni\nbir yüz ver\.$/i, () => "Put a face\nto your name."],

  // Counts, durations, distances, capacities
  [/^(\d+)\s+sa\s+(\d+)\s+dk\s+kaldı$/, (_, h, m) => `${h}h ${m}m left`],
  [/^(\d+)\s+saat\s+(\d+)\s+dk$/, (_, h, m) => `${h}h ${m}m`],
  [/^(\d+)\s+saat$/, (_, h) => `${h} hr`],
  [/^(\d+)\s+dk$/, (_, m) => `${m} min`],
  [/^(\d+):(\d+)\s+kaldı$/, (_, m, s) => `${m}:${s} left`],
  [/^Süre:\s*(.+)$/, (_, dur) => `Duration: ${translateDurationChunk(dur)}`],
  [/^Kalan süre:\s*(.+)$/, (_, rem) => `Time left: ${translateDurationChunk(rem)}`],
  [/^(\d+)\s+karakter$/, (_, n) => `${n} characters`],
  [/^En az (\d+) karakter yaz \((\d+)\/(\d+)\)\.$/, (_, min, cur, tot) => `Write at least ${min} characters (${cur}/${tot}).`],
  [/^Etkinliği en az (\d+) karakterle açıkla\.$/, (_, min) => `Describe the event in at least ${min} characters.`],
  [/^Zorunlu: etkinliği ve varsa gereksinimleri en az (\d+) karakterle anlat\.$/, (_, min) => `Required: describe the event and any requirements in at least ${min} characters.`],
  [/^(\d+)\s+kişi$/, (_, n) => (n === "1" ? "1 person" : `${n} people`)],
  [/^(\d+)[–-](\d+)\s+kişi$/, (_, a, b) => `${a}–${b} people`],
  [/^En az (\d+) kişi$/, (_, n) => `At least ${n} people`],
  [/^Tam (\d+) kişi$/, (_, n) => `Exactly ${n} people`],
  [/^Tam (\d+) kişilik: dolunca katılım kapanır\.$/, (_, n) => `Exactly ${n} spots: closes when full.`],
  [/^(\d+) kişide etkinlik başlar, (\d+) kişide katılım kapanır\.$/, (_, a, b) => `Starts at ${a} people, closes at ${b}.`],
  [/^(\d+)\s+kişi daha gerekiyor$/, (_, n) => `${n} more needed`],
  [/^·\s*(\d+)\s+kişi daha gerekiyor$/, (_, n) => `· ${n} more needed`],
  [/^(\d+)\s+katılımcı$/, (_, n) => (n === "1" ? "1 participant" : `${n} participants`)],
  [/^(\d+)\s+yer kaldı\. Davet yer ayırmaz: kabul edenler o anda kontenjan uygunsa katılır\.$/, (_, n) => `${n} spots left. Invites don't hold seats: accepted guests join if space is available.`],
  [/^Davet yer ayırmaz: kabul ettiğinde kontenjan uygunsa katılırsın \((\d+) yer kaldı\)\.$/, (_, n) => `Invites don't hold seats: you join when you accept if space is open (${n} spots left).`],
  [/^(\d+)\s+etkinlik bu alanda · toplam (\d+)$/, (_, a, b) => `${a} events in this area · ${b} total`],
  [/^(\d+)\s+etkinlik bu alanda$/, (_, a) => `${a} events in this area`],
  [/^Bu noktada (\d+) etkinlik$/, (_, n) => `${n} events at this spot`],
  [/^(\d+)\s+etkinlik bulundu$/, (_, n) => `${n} events found`],
  [/^(\d+)\s+aktivite$/, (_, n) => `${n} activities`],
  [/^(\d+)\s+kayıt$/, (_, n) => `${n} saved`],
  [/^(\d+)\s+seçildi$/, (_, n) => `${n} selected`],
  [/^·\s*(\d+)\s+seçili$/, (_, n) => `· ${n} selected`],
  [/^·\s*(\d+)\s+davetli$/, (_, n) => `· ${n} invited`],
  [/^(\d+)\/(\d+) seçildi · en az (\d+)$/, (_, a, b, min) => `${a}/${b} selected · min ${min}`],
  [/^Sana en uygun etkinlikleri bulmak için en az (\d+) ilgi alanı seç\. Profil fotoğrafı isteğe bağlı\.$/, (_, min) => `Pick at least ${min} interests so we can match you with the best events. Profile photo is optional.`],
  [/^(\d+)\s+yeni bildirim$/, (_, n) => `${n} new notifications`],
  [/^(\d+)\s+okunmamış mesaj$/, (_, n) => `${n} unread messages`],
  [/^(\d+)\s+arkadaşlık isteği$/, (_, n) => `${n} friend requests`],
  [/^(\d+)\s+referans isteği$/, (_, n) => `${n} reference requests`],
  [/^(\d+)\s+etkinlik daveti$/, (_, n) => `${n} event invitations`],
  [/^Bildirimler,\s*(\d+)\s+okunmamış$/, (_, n) => `Notifications, ${n} unread`],
  [/^Filtreler,\s*(\d+)\s+aktif$/, (_, n) => `Filters, ${n} active`],
  [/^Daha fazla göster \((\d+)\)$/, (_, n) => `Show more (${n})`],
  [/^Davet gönder \((\d+)\)$/, (_, n) => `Send invites (${n})`],
  [/^Uygun kişilerden davet et · (\d+) seçili$/, (_, n) => `Invite available members · ${n} selected`],
  [/^Etkinliği Oluştur · (\d+) kişiyi davet et$/, (_, n) => `Create Event · Invite ${n}`],
  [/^Arkadaşlarını ya da takviminde uygun (\d+) kişiyi davet edebilirsin$/, (_, n) => `You can invite friends or ${n} available members`],
  [/^Takviminde bu tarih, saat ve yer için uygun (\d+) kişi var$/, (_, n) => `${n} people are available for this date, time, and area`],
  [/^(\d+) arkadaşına davet gönderildi\. Kabul ederlerse katılımcı olurlar\.$/, (_, n) => `Invites sent to ${n} friends. They'll join once they accept.`],
  [/^(\d+) kişiye davet gönderildi\. Yanıt vermeleri için 24 saatleri var \(etkinlik daha erken başlıyorsa başlangıca kadar\)\.$/, (_, n) => `Invites sent to ${n} people. They have 24 hours to respond (or until the event starts).`],
  [/^Tekrar gönder \((\d+) sn\)$/, (_, s) => `Resend (${s}s)`],
  [/^Kod (\d+:\d+) içinde geçersiz olacak\.$/, (_, t) => `Code expires in ${t}.`],
  [/^Kod (.+) içinde geçersiz olacak\.$/, (_, t) => `Code expires in ${t}.`],
  [/^(.+) adresine 6 haneli bir kod gönderdik\. Gelen kutunu ve spam klasörünü kontrol et\.$/, (_, email) => `We sent a 6-digit code to ${email}. Check your inbox and spam folder.`],
  [/^(.+) kayıtlıysa bu adrese 6 haneli bir kod gönderdik\. Gelen kutunu ve spam klasörünü kontrol et\.$/, (_, email) => `If ${email} is registered, we sent a 6-digit code. Check your inbox and spam folder.`],
  [/^Üye olmak için en az (\d+) yaşında olmalısın\.$/, (_, age) => `You must be at least ${age} years old to join.`],
  [/^En fazla (\d+) gün ilerisini seçebilirsin\.$/, (_, d) => `You can select up to ${d} days ahead.`],
  [/^Yarıçap (\d+)[–-](\d+) km arasında olmalı\.$/, (_, a, b) => `Radius must be between ${a}–${b} km.`],
  [/^(\d+)\s+kilometre yarıçap$/, (_, n) => `${n} km radius`],
  [/^(.+) · (\d+) km yarıçap$/, (_, place, km) => `${place} · ${km} km radius`],
  [/^(.+) · (\d+) etkinlik$/, (_, place, n) => `${place} · ${n} events`],
  [/^(.+) ve yaklaşık (\d+) km çevresindeki etkinlikler eşleşir\. Daha dar bir alan için haritaya dokun ya da mesafe seç\.$/, (_, city, km) => `Matches events around ${city} within ~${km} km. Tap the map or pick a distance for a narrower area.`],
  [/^Seçtiğin merkezden her yöne (\d+) km uzaklığa kadar olan etkinlikler eşleşir\. Merkezi değiştirmek için haritada başka bir noktaya dokun; merkez noktan diğer kullanıcılara gösterilmez\.$/, (_, km) => `Matches events up to ${km} km from your chosen center. Tap the map to move it; your center point is never shown to others.`],
  [/^(\d+) ilke · 2 zorunlu onay$/, (_, n) => `${n} principles · 2 required consents`],
  [/^(\d+) yıldız$/, (_, n) => `${n} stars`],
  [/^Referans puanın · (\d+) kişi$/, (_, n) => `Reference score · ${n} people`],
  [/^İlgi alanların · (\d+)$/, (_, n) => `Your interests · ${n}`],
  [/^(.+) · Bağlantılar$/, (_, name) => `${name} · Connections`],
  [/^(.+) · Misafir$/, (_, name) => `${name} · Guest`],
  [/^Misafir · (.+)$/, (_, name) => `Guest · ${name}`],
  [/^Katıldın · Misafir (.+)$/, (_, name) => `Joined · Guest ${name}`],
  [/^Diğer katılımcılar seni “Misafir · (.+)” olarak görecek\.$/, (_, name) => `Other participants will see you as “Guest · ${name}”.`],
  [/^"(.+)" için sonuç bulunamadı$/, (_, q) => `No results for "${q}"`],
  [/^"(.+)" ekle$/, (_, q) => `Add "${q}"`],
  [/^(.+) içinde adres veya mek[aâ]n ara…$/, (_, city) => `Search address or venue in ${city}…`],
  [/^(.+) henüz kendinden bahsetmemiş\.$/, (_, name) => `${name} hasn't written a bio yet.`],
  [/^(.+) senden referans istiyor$/, (_, name) => `${name} is asking you for a reference`],
  [/^(.+) sana arkadaşlık isteği gönderdi\.$/, (_, name) => `${name} sent you a friend request.`],
  [/^(.+) kişisine arkadaşlık isteği gönderebilirsin\.$/, (_, name) => `You can send a friend request to ${name}.`],
  [/^(.+) arkadaş listenden çıkarılsın mı\?$/, (_, name) => `Remove ${name} from your friends?`],
  [/^(.+) engellensin mi\?$/, (_, name) => `Block ${name}?`],
  [/^(.+) engellendi\.$/, (_, name) => `${name} has been blocked.`],
  [/^(.+) engellendi\. Ayarlar > Gizlilik ve izinler üzerinden yönetebilirsin\.$/, (_, name) => `${name} has been blocked. You can manage blocks in Settings > Privacy & permissions.`],
  [/^(.+) kullanıcısını neden şikayet ediyorsun\?$/, (_, name) => `Why are you reporting ${name}?`],
  [/^(.+) ile sohbeti ilk mesajınla başlat\.$/, (_, name) => `Start chatting with ${name} by sending the first message.`],
  [/^(.+) ile sohbet$/, (_, name) => `Chat with ${name}`],
  [/^(.+) ile mesajlaş$/, (_, name) => `Message ${name}`],
  [/^(.+) mesajına cevap: (.+)$/, (_, name, msg) => `Reply to ${name}: ${msg}`],
  [/^Cevap veriyorsun: (.+), (.+)$/, (_, name, msg) => `Replying to ${name}: ${msg}`],
  [/^Görüldü · (.+)$/, (_, t) => `Seen · ${t}`],
  [/^Son mesaj (.+)$/, (_, t) => `Last message ${t}`],
  [/^Benim seviyem: (.+)$/, (_, lvl) => `My level: ${lvl}`],
  [/^Seviyem: (.+)$/, (_, lvl) => `My level: ${lvl}`],
  [/^Birlikte: (.+)$/, (_, lvl) => `Play with: ${lvl}`],
  [/^(.+): kendi seviyeni seç\.$/, (_, name) => `${name}: select your level.`],
  [/^(.+): birlikte oynamak istediğin seviyeleri seç\.$/, (_, name) => `${name}: select the levels you want to play with.`],
  [/^Sürüm (.+) · Okumak için dokun$/, (_, v) => `Version ${v} · Tap to read`],
  [/^Sürüm (.+) · (.+)$/, (_, v, rest) => `Version ${v} · ${rest}`],
  [/^Yüklü sürüm: (.+)$/, (_, v) => `Installed version: ${v}`],
  [/^Davet (.+) tarihine kadar geçerli \(24 saat\)\.$/, (_, d) => `Invite valid until ${d} (24 hours).`],
  [/^Davet (.+) tarihine kadar geçerli · (.+)$/, (_, d, rem) => `Invite valid until ${d} · ${translateDurationChunk(rem)}`],
  [/^Davetle katıl · (.+) tarihine kadar geçerli$/, (_, d) => `Join with invite · valid until ${d}`],
  [/^Davete yanıt için (.+)$/, (_, rem) => `${translateDurationChunk(rem)} to respond`],
  [/^Yanıt için (.+)$/, (_, rem) => `${translateDurationChunk(rem)} to respond`],
  [/^(.+) · tek gün$/, (_, d) => `${translateDateTokens(d)} · single day`],
  [/^(.+) – (.+) · (\d+) gün$/, (_, a, b, n) => `${translateDateTokens(a)} – ${translateDateTokens(b)} · ${n} days`],
  [/^(\d+)\. aralık başlangıç saati$/, (_, n) => `Slot ${n} start time`],
  [/^(\d+)\. aralık bitiş saati$/, (_, n) => `Slot ${n} end time`],
  [/^(\d+)\. saat aralığını kaldır$/, (_, n) => `Remove time slot ${n}`],
  [/^Arka plan azaltma (\d+)\. kademe$/, (_, n) => `Background dim level ${n}`],
  [/^“(.+)” seçildi\.$/, (_, x) => `“${x}” selected.`],
  [/^(.+) süresi fark etmez$/, (_, x) => `${x} any duration`],
  [/^en fazla (.+)$/, (_, x) => `up to ${translateDurationChunk(x)}`],
  [/^(.+) en fazla (.+)$/, (_, a, b) => `${a} up to ${translateDurationChunk(b)}`],
  [/^(.+) rehber tamamlandı · Her biri 2–3 kısa adım$/, (_, x) => `${x} guides completed · 2–3 quick steps each`],
  [/^Telefonunun Ayarlar uygulamasından (.+)’i seçebilirsin\.$/, (_, app) => `You can select ${app} in your phone's Settings app.`],
  [/^Etkinlik minimum katılımcı sayısına ulaştığında oda açılacak \((\d+)\s+kişi daha gerekiyor\)\.$/, (_, n) => `The room will open once the event reaches minimum participants (${n} more needed).`],
  [/^Odanın açılması için (\d+) kişi daha gerekiyor$/, (_, n) => `${n} more people needed to open the room`],
  [/^Yedek üye #(\d+)$/, (_, n) => `Waitlist #${n}`],
  [/^Katılımcılar · (\d+)$/, (_, n) => `Participants · ${n}`],
  [/^Onaylı katılımcı:\s*(\d+)$/, (_, n) => `Confirmed: ${n}`],
  [/^📌 Organizatör duyurusu · (.+)$/, (_, rest) => `📌 Organizer announcement · ${rest}`],
  [/^(.+) düzenliyor$/, (_, name) => `Hosted by ${name}`],
  [/^(.+) yazıyor…$/, (_, name) => `${name} is typing…`],

  // Server-generated notification bodies (stored in DB in Turkish)
  [/^Etkinlik sahibi (.+), “(.+)” etkinliğini iptal etti\. Etkinlik odası kapandı\.$/, (_, owner, what) => `Host ${owner} cancelled “${translateDateTokens(what)}”. The event room is now closed.`],
  [/^Yeterli katılımcı olmadığı için etkinlik iptal edildi:\s*(.+)$/, (_, summary) => `Event cancelled due to insufficient participants: ${translateDateTokens(summary)}`],
  [/^Katıldığın etkinlik tamamlandı:\s*(.+)$/, (_, summary) => `Event completed: ${translateDateTokens(summary)}`],
  [/^Katıldığın etkinlik başladı:\s*(.+)$/, (_, what) => `Your event has started: ${translateDateTokens(what)}`],
  [/^(.+) · Katılımcıları ve etkinliği puanla\.$/, (_, summary) => `${translateDateTokens(summary)} · Rate the event and participants.`],
  [/^(.+) etkinliğine katıldı\.$/, (_, name) => `${name === "Bir üye" ? "A member" : name} joined your event.`],
  [/^(.+) etkinlik davetini reddetti\.$/, (_, name) => `${name === "Bir üye" ? "A member" : name} declined your event invite.`],
  [/^(.+) etkinliğinden ayrıldı\.$/, (_, name) => `${name === "Bir üye" ? "A member" : name} left your event.`],
  [/^(.+) etkinlikten ayrıldı\.$/, (_, name) => `${name} left the event.`],
  [/^(.+) arkadaşlık isteğini onayladı\. Artık arkadaşsınız\.$/, (_, name) => `${name} accepted your friend request. You're now friends.`],
  [/^(.+) senden referans istiyor\.$/, (_, name) => `${name} is asking you for a reference.`],
  [/^(.+) bu etkinliğe misafir olarak katıldı\. Bu misafirin katılım sorumluluğu sende\.$/, (_, name) => `${name} joined this event as your guest. You are responsible for their attendance.`],
  [/^(.+) · Misafir:\s*(.+)$/, (_, name, msg) => `${name} · Guest: ${msg}`],
  [/^(.+)\. Katılmak ister misin\?$/, (_, summary) => `${translateDateTokens(summary)}. Would you like to join?`],
  [/^“(.+)” artık herkesin seçebileceği ilgi alanları arasında\.$/, (_, name) => `“${name}” is now available in the shared interests list.`],
  [/^“(.+)” ortak listeye eklenmedi; etkinliklerin bu adla görünmeye devam eder\.$/, (_, name) => `“${name}” wasn't added to the shared list; your events will still use this name.`],
]

function translateDurationChunk(raw: string): string {
  return raw
    .replace(/(\d+)\s+saat/g, "$1 hr")
    .replace(/(\d+)\s+sa\b/g, "$1h")
    .replace(/(\d+)\s+dk/g, "$1 min")
    .replace(/(\d+)\s+gün/g, "$1d")
    .replace(/kaldı/g, "left")
    .replace(/süre fark etmez/g, "any duration")
}

export function translateDateTokens(text: string): string {
  let out = text
  let changed = false
  for (const [tr, en] of Object.entries(MONTH_MAP)) {
    const re = new RegExp(`(?<=^|[\\s,·(–-])${tr}(?=$|[\\s,·).–-])`, "g")
    if (re.test(out)) {
      out = out.replace(re, en)
      changed = true
    }
  }
  for (const [tr, en] of Object.entries(WEEKDAY_MAP)) {
    const re = new RegExp(`(?<=^|[\\s,·(–-])${tr}(?=$|[\\s,·).–-])`, "g")
    if (re.test(out)) {
      out = out.replace(re, en)
      changed = true
    }
  }
  if (/\bBugün\b/.test(out)) { out = out.replace(/\bBugün\b/g, "Today"); changed = true }
  if (/\bYarın\b/.test(out)) { out = out.replace(/\bYarın\b/g, "Tomorrow"); changed = true }
  if (/\bDün\b/.test(out)) { out = out.replace(/\bDün\b/g, "Yesterday"); changed = true }
  return changed ? out : text
}

export function translateDynamicPattern(text: string): string | null {
  for (const [regex, replacer] of RULES) {
    const match = regex.exec(text)
    if (match) {
      return replacer(...match)
    }
  }
  const dateTranslated = translateDateTokens(text)
  if (dateTranslated !== text) return dateTranslated
  return null
}
