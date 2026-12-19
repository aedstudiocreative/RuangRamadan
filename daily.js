(function (window, document) {
  'use strict';

  var TIME_ZONE = 'Asia/Jakarta';
  var HIJRI_CALENDAR = 'islamic-umalqura';
  var HIJRI_MONTHS = ['Muharam', 'Safar', 'Rabiulawal', 'Rabiulakhir', 'Jumadilawal', 'Jumadilakhir', 'Rajab', 'Syakban', 'Ramadan', 'Syawal', 'Zulkaidah', 'Zulhijah'];
  var WEEKDAYS = { Sunday: 'Ahad', Monday: 'Senin', Tuesday: 'Selasa', Wednesday: 'Rabu', Thursday: 'Kamis', Friday: 'Jumat', Saturday: 'Sabtu' };
  var GREGORIAN_MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var ESTIMATE_LABEL = 'Kalender Hijriah estimasi; dapat berbeda dari penetapan resmi.';
  var CAPTION = 'Renungan hari ini · Berganti setiap hari, WIB';

  var titles = [
    ['Tenangkan hati', 'Hidupkan Ramadan'],
    ['Mulai dengan syukur', 'Jalani dengan sadar'],
    ['Pelan-pelan pulang', 'Pada niat yang baik'],
    ['Beri ruang hening', 'Dengar yang penting'],
    ['Sederhanakan langkah', 'Perjelas tujuan'],
    ['Jaga kata-kata', 'Rawat suasana'],
    ['Temukan cukup', 'Dalam yang sederhana'],
    ['Datang sepenuhnya', 'Pada hari ini'],
    ['Lembut pada diri', 'Teguh pada niat'],
    ['Sisihkan waktu', 'Untuk hadir dan peduli'],
    ['Terang dari dalam', 'Tumbuh lewat kebiasaan'],
    ['Berhenti sejenak', 'Sebelum melangkah'],
    ['Rawat yang kecil', 'Agar berarti besar'],
    ['Buka pintu maaf', 'Untuk hati yang lega'],
    ['Pilih yang menenangkan', 'Tinggalkan yang melelahkan'],
    ['Jadikan jeda', 'Sebagai kesempatan'],
    ['Hargai proses', 'Yang sedang berjalan'],
    ['Dekat tanpa banyak', 'Hadir tanpa bising'],
    ['Terima hari ini', 'Dengan lapang'],
    ['Niatkan kebaikan', 'Lalu mulai perlahan'],
    ['Belajar mendengar', 'Sebelum menjawab'],
    ['Tumbuhkan sabar', 'Lewat langkah nyata'],
    ['Bersih-bersih batin', 'Dari yang tak perlu'],
    ['Pulang ke tenang', 'Setiap kali tersesat'],
    ['Jaga keseimbangan', 'Antara usaha dan jeda'],
    ['Berbagi secukupnya', 'Agar hangat merata'],
    ['Rayakan kemajuan', 'Meski kecil'],
    ['Hening bukan kosong', 'Ia memberi arah'],
    ['Bawa terang', 'Ke percakapan hari ini'],
    ['Tutup hari dengan', 'Hati yang lebih ringan']
  ];

  function hijriFor(date) {
    // One explicit Hijri calendar for every field; never trust localized long months.
    var formatter = new Intl.DateTimeFormat('en-US-u-ca-islamic-umalqura-nu-latn', {
      calendar: HIJRI_CALENDAR, numberingSystem: 'latn', timeZone: TIME_ZONE,
      weekday: 'long', day: 'numeric', month: 'numeric', year: 'numeric'
    });
    if (formatter.resolvedOptions().calendar !== HIJRI_CALENDAR) throw new Error('Hijri calendar unavailable');
    var parts = formatter.formatToParts(date);
    var day = Number(partValue(parts, 'day'));
    var month = Number(partValue(parts, 'month'));
    var year = Number(partValue(parts, 'year'));
    var weekday = WEEKDAYS[partValue(parts, 'weekday')];
    if (!weekday || !isFinite(day) || !isFinite(month) || !isFinite(year) || day % 1 || month % 1 || year % 1 || day < 1 || day > 30 || month < 1 || month > 12 || year < 1) {
      throw new Error('Invalid Hijri fields');
    }
    return { weekday: weekday, day: String(day), month: HIJRI_MONTHS[month - 1], monthNumber: month, year: String(year) };
  }

  function partValue(parts, type) {
    for (var i = 0; i < parts.length; i += 1) {
      if (parts[i].type === type) return parts[i].value;
    }
    return '';
  }

  function dateKey(date) {
    var value = date instanceof Date ? date : new Date(date);
    if (isNaN(value.getTime())) value = new Date();
    var parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: TIME_ZONE,
      calendar: 'gregory',
      numberingSystem: 'latn',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).formatToParts(value);
    return partValue(parts, 'year') + '-' + partValue(parts, 'month') + '-' + partValue(parts, 'day');
  }

  function gregorianLabel(date, key) {
    var weekday = new Intl.DateTimeFormat('en-US', {
      calendar: 'gregory', timeZone: TIME_ZONE, weekday: 'long'
    }).format(date);
    var name = weekday === 'Sunday' ? 'Minggu' : WEEKDAYS[weekday];
    return name + ', ' + Number(key.slice(8, 10)) + ' ' + GREGORIAN_MONTHS[Number(key.slice(5, 7)) - 1] + ' ' + key.slice(0, 4) + ' · WIB';
  }

  function titleMarkup(date) {
    var key = dateKey(date || new Date());
    var dayNumber = Date.UTC(
      Number(key.slice(0, 4)),
      Number(key.slice(5, 7)) - 1,
      Number(key.slice(8, 10))
    ) / 86400000;
    var index = ((dayNumber % titles.length) + titles.length) % titles.length;
    var title = titles[index];
    return title[0] + '.<br><em>' + title[1] + '.</em>';
  }

  function updateHeader(date) {
    var value = date instanceof Date ? date : new Date(date || Date.now());
    if (isNaN(value.getTime())) value = new Date();
    var key = dateKey(value);
    var dayNode = document.getElementById('hijri-day');
    var dateNode = document.getElementById('hijri-date');
    var calendarNode = document.getElementById('hijri-calendar');
    var gregorianNode = document.getElementById('gregorian-date');
    var gregorianText = gregorianLabel(value, key);
    if (gregorianNode) {
      gregorianNode.textContent = gregorianText;
      gregorianNode.setAttribute('datetime', key);
      gregorianNode.setAttribute('data-gregorian-date', key);
    }
    var hijri;
    try {
      hijri = hijriFor(value);
    } catch (unavailable) {
      // Never attach H to a silently substituted Gregorian date.
      if (dayNode) dayNode.textContent = '';
      if (dateNode) {
      dateNode.textContent = 'Tanggal Hijriah belum tersedia';
      dateNode.removeAttribute('datetime');
      dateNode.removeAttribute('data-gregorian-date');
      }
      if (calendarNode) {
        calendarNode.setAttribute('title', ESTIMATE_LABEL + ' Browser belum mendukung konversi Hijriah.');
        calendarNode.setAttribute('aria-label', 'Tanggal Hijriah belum tersedia. ' + ESTIMATE_LABEL + ' Masehi: ' + gregorianText + '.');
      }
      return { available: false, dateKey: key };
    }
    var weekday = hijri.weekday;
    var day = hijri.day;
    var month = hijri.month;
    var year = hijri.year;

    if (dayNode) dayNode.textContent = weekday;
    if (dateNode) {
      dateNode.textContent = day + ' ' + month + ' ' + year + ' H';
      dateNode.removeAttribute('datetime');
      dateNode.removeAttribute('data-gregorian-date');
    }
    if (calendarNode) {
      calendarNode.setAttribute('title', ESTIMATE_LABEL + ' Tanggal WIB: ' + key + '.');
      calendarNode.setAttribute('aria-label', 'Tanggal Hijriah estimasi: ' + weekday + ', ' + day + ' ' + month + ' ' + year + ' H, WIB. Masehi: ' + gregorianText + '.');
    }
    return { available: true, weekday: weekday, day: day, month: month, monthNumber: hijri.monthNumber, year: year, dateKey: key };
  }

  function refresh() {
    var now = new Date();
    updateHeader(now);
    // Gregorian copyright year follows WIB, like the rest of the daily interface.
    var copyrightYear = dateKey(now).slice(0, 4);
    var copyrightNodes = document.querySelectorAll('#ramadan-copyright, .dialog-copyright');
    for (var i = 0; i < copyrightNodes.length; i += 1) {
      copyrightNodes[i].textContent = '@ ' + copyrightYear + ' | AEDKACRUT';
    }
    var titleNode = document.getElementById('daily-title');
    var captionNode = document.getElementById('daily-caption');
    if (titleNode) titleNode.innerHTML = titleMarkup(now);
    if (captionNode) captionNode.textContent = CAPTION;
  }

  var api = {
    titleMarkup: titleMarkup,
    dateKey: dateKey,
    updateHeader: updateHeader,
    refresh: refresh
  };
  window.RamadanDaily = api;

  function start() {
    refresh();
    window.setInterval(refresh, 60000);
    document.addEventListener('visibilitychange', refresh);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }
}(window, document));
