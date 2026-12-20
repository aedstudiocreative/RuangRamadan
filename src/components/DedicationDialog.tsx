import {ArrowRight, Heart, X} from 'lucide-react';

interface DedicationDialogProps {
  open: boolean;
  onClose: () => void;
}

const AL_FATIHAH_ARABIC =
  'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ ۝ اَلْحَمْدُ لِلّٰهِ رَبِّ الْعٰلَمِيْنَۙ ۝ الرَّحْمٰنِ الرَّحِيْمِۙ ۝ مٰلِكِ يَوْمِ الدِّيْنِۗ ۝ اِيَّاكَ نَعْبُدُ وَاِيَّاكَ نَسْتَعِيْنُۗ ۝ اِهْدِنَا الصِّرَاطَ الْمُسْتَقِيْمَۙ ۝ صِرَاطَ الَّذِيْنَ اَنْعَمْتَ عَلَيْهِمْ ەۙ غَيْرِ الْمَغْضُوْبِ عَلَيْهِمْ وَلَا الضَّاۤلِّيْنَ ࣖ';

const AL_FATIHAH_LATIN =
  'Bismillāhir-raḥmānir-raḥīm(i). Al-ḥamdu lillāhi rabbil-‘ālamīn(a). Ar-raḥmānir-raḥīm(i). Māliki yaumid-dīn(i). Iyyāka na‘budu wa iyyāka nasta‘īn(u). Ihdinaṣ-ṣirāṭal-mustaqīm(a). Ṣirāṭal-lażīna an‘amta ‘alaihim, gairil-magḍūbi ‘alaihim wa laḍ-ḍāllīn(a).';

const AL_FATIHAH_TRANSLATION =
  '(1) Dengan nama Allah Yang Maha Pengasih lagi Maha Penyayang. (2) Segala puji bagi Allah, Tuhan semesta alam. (3) Yang Maha Pengasih lagi Maha Penyayang. (4) Pemilik hari Pembalasan. (5) Hanya kepada Engkaulah kami menyembah dan hanya kepada Engkaulah kami memohon pertolongan. (6) Bimbinglah kami ke jalan yang lurus, (7) (yaitu) jalan orang-orang yang telah Engkau beri nikmat, bukan (jalan) mereka yang dimurkai dan bukan (pula jalan) orang-orang yang sesat.';

export function DedicationDialog({open, onClose}: DedicationDialogProps) {
  if (!open) return null;
  const year = new Date().getFullYear();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-white/80 dark:bg-[#071718]/85"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dedication-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl rounded-3xl border border-[var(--line-strong)] bg-[var(--panel-solid)] text-[var(--text)] relative shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.06]"
          style={{
            backgroundImage: 'url("/assets/islamic-pattern.svg")',
            backgroundSize: '84px 84px',
          }}
          aria-hidden="true"
        />

        <div className="relative z-10 overflow-y-auto p-5 sm:p-7 space-y-5">
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dedikasi"
            className="absolute top-4 right-4 p-2 rounded-xl border border-[var(--line)] bg-[var(--panel)] text-[var(--muted)] hover:text-[var(--text)] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Header */}
          <div className="text-center pt-1">
            <div className="mx-auto w-12 h-12 rounded-2xl border border-[var(--line-strong)] bg-[var(--gold-soft)] text-[var(--gold)] grid place-items-center">
              <Heart className="w-5 h-5" />
            </div>

            <p className="mt-4 text-[11px] font-medium tracking-wide uppercase text-[var(--gold)]">
              Sebuah Dedikasi
            </p>
            <h2
              id="dedication-modal-title"
              className="mt-1.5 font-display text-[26px] sm:text-[32px] leading-tight text-[var(--text)]"
            >
              Untuk Almarhum Ayah &amp;{' '}
              <em className="italic font-normal text-[var(--mint)]">Almarhumah Ibu</em>
            </h2>
            <p className="mt-2.5 text-[13px] sm:text-[14px] text-[var(--muted)] leading-relaxed max-w-md mx-auto">
              Aplikasi Ruang Ramadan ini didedikasikan sepenuh hati untuk kedua almarhum dan
              almarhumah orang tua tercinta. Semoga setiap manfaat dan huruf kebaikan yang dibaca di
              dalamnya mengalir menjadi amal jariyah untuk keduanya.
            </p>
          </div>

          {/* Doa untuk kedua almarhum/almarhumah orang tua */}
          <section className="rounded-2xl border border-[var(--line)] bg-[var(--bg-elevated)] p-4 space-y-2.5 text-center">
            <p className="text-[11px] font-semibold text-[var(--gold)] uppercase tracking-wide">
              Doa untuk Kedua Orang Tua
            </p>
            <p className="font-arabic text-[22px] sm:text-[24px] leading-[2.1] text-[var(--text)]">
              اَللّٰهُمَّ اغْفِرْ لَهُمَا وَارْحَمْهُمَا وَعَافِهِمَا وَاعْفُ عَنْهُمَا، رَبِّ
              اغْفِرْ لِيْ وَلِوَالِدَيَّ وَارْحَمْهُمَا كَمَا رَبَّيَانِيْ صَغِيْرًا
            </p>
            <p className="text-[12px] italic text-[var(--mint)] leading-relaxed">
              Allāhummaghfir lahumā warhamhumā wa ‘āfihimā wa‘fu ‘anhumā. Rabbighfir lī wa
              liwālidayya warhamhumā kamā rabbayānī shaghīrā.
            </p>
            <p className="text-[13px] text-[var(--muted)] leading-relaxed">
              “Ya Allah, ampunilah keduanya (almarhum Ayah dan almarhumah Ibu), rahmatilah keduanya,
              sejahterakanlah dan maafkanlah segala kekhilafannya. Ya Tuhanku, ampunilah aku dan
              kedua orang tuaku, serta sayangilah keduanya sebagaimana mereka telah menyayangiku
              sewaktu aku kecil. Lapangkanlah kubur keduanya, terangi dengan cahaya rahmat-Mu, dan
              tempatkanlah keduanya di tempat terbaik di sisi-Mu. Āmīn Yā Rabbal-‘Ālamīn.”
            </p>
          </section>

          {/* Surah Al-Fatihah */}
          <section className="rounded-2xl border border-[var(--line-strong)] bg-[var(--panel)] p-4 sm:p-5 space-y-2.5 text-center">
            <div className="space-y-0.5">
              <p className="text-[11px] font-semibold text-[var(--mint)] uppercase tracking-wide">
                Hadiah Bacaan · QS. Al-Fatihah (1–7)
              </p>
              <p className="text-[12px] text-[var(--muted)]">
                Mari sejenak menghadiahkan bacaan Ummul Kitab untuk almarhum Ayah &amp; almarhumah
                Ibu.
              </p>
            </div>
            <p className="font-arabic text-[22px] sm:text-[25px] leading-[2.2] text-[var(--text)] pt-1">
              {AL_FATIHAH_ARABIC}
            </p>
            <p className="text-[12px] italic text-[var(--mint)] leading-relaxed">
              {AL_FATIHAH_LATIN}
            </p>
            <p className="text-[12px] text-[var(--muted)] leading-relaxed border-t border-[var(--line)] pt-2.5">
              {AL_FATIHAH_TRANSLATION}
            </p>
            <p className="text-[11px] text-[var(--muted)]/80">
              Sumber: Al-Qur’an Terjemahan Kemenag RI
            </p>
          </section>

          {/* Doa untuk pembaca & pengguna aplikasi */}
          <section className="rounded-2xl border border-[var(--line)] bg-[var(--bg-elevated)] p-4 text-center space-y-1.5">
            <p className="text-[11px] font-semibold text-[var(--gold)] uppercase tracking-wide">
              Doa untuk Para Pembaca &amp; Pengguna
            </p>
            <p className="text-[13px] text-[var(--text)] leading-relaxed">
              Semoga setiap pembaca dan pengguna aplikasi ini senantiasa diberikan kesehatan lahir
              batin, ketenangan hati, kelapangan rezeki yang halal lagi berkah, kemudahan dalam
              segala urusan, serta istiqamah dalam ibadah dan amal saleh. Bagi orang tua kita yang
              telah tiada, semoga mendapat rahmat dan maghfirah Allah; dan yang masih ada, semoga
              dipanjangkan umurnya dalam keberkahan. Āmīn Yā Rabbal-‘Ālamīn.
            </p>
          </section>

          <button
            type="button"
            onClick={onClose}
            className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[var(--mint)] text-white dark:text-[#071718] font-semibold text-[14px] hover:opacity-90 transition-opacity"
          >
            <span>Āmīn, Lanjut ke Beranda</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <p className="pt-2 border-t border-[var(--line)] text-center text-[11px] text-[var(--muted)]">
            @ {year} | Aed Studio Creative
          </p>
        </div>
      </div>
    </div>
  );
}
