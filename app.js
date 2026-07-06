(() => {
  const MHRS_URL = "https://www.mhrs.gov.tr/vatandas/";
  const STORE_KEY = "randevu-asistani-public-v1";

  const cities = ["İstanbul", "Ankara", "İzmir", "Bursa"];
  const districtsByCity = {
    İstanbul: ["Kadıköy", "Üsküdar", "Ataşehir", "Beşiktaş", "Bakırköy"],
    Ankara: ["Çankaya", "Keçiören", "Yenimahalle"],
    İzmir: ["Konak", "Karşıyaka", "Bornova"],
    Bursa: ["Nilüfer", "Osmangazi", "Yıldırım"],
  };
  const specialties = ["Dermatoloji", "Kulak Burun Boğaz", "Ortopedi", "Psikiyatri", "Dahiliye", "Göz Hastalıkları"];
  const hospitals = [
    { id: "h1", name: "Göztepe Prof. Dr. Süleyman Yalçın Şehir Hastanesi", city: "İstanbul", district: "Kadıköy", address: "Kadıköy, İstanbul", type: "public", specialties: ["Dermatoloji", "Dahiliye", "Göz Hastalıkları", "Ortopedi"] },
    { id: "h2", name: "Haydarpaşa Numune Eğitim ve Araştırma Hastanesi", city: "İstanbul", district: "Üsküdar", address: "Üsküdar, İstanbul", type: "public", specialties: ["Dermatoloji", "Kulak Burun Boğaz", "Psikiyatri", "Dahiliye"] },
    { id: "h3", name: "Erenköy Fizik Tedavi ve Rehabilitasyon Hastanesi", city: "İstanbul", district: "Ataşehir", address: "Ataşehir, İstanbul", type: "public", specialties: ["Ortopedi", "Dahiliye"] },
    { id: "h4", name: "Ankara Bilkent Şehir Hastanesi", city: "Ankara", district: "Çankaya", address: "Çankaya, Ankara", type: "public", specialties: ["Dermatoloji", "Göz Hastalıkları", "Dahiliye", "Psikiyatri"] },
    { id: "h5", name: "İzmir Tepecik Eğitim ve Araştırma Hastanesi", city: "İzmir", district: "Konak", address: "Konak, İzmir", type: "public", specialties: ["Dahiliye", "Göz Hastalıkları", "Kulak Burun Boğaz"] },
    { id: "h6", name: "Bursa Şehir Hastanesi", city: "Bursa", district: "Nilüfer", address: "Nilüfer, Bursa", type: "public", specialties: ["Ortopedi", "Dermatoloji", "Dahiliye"] },
  ];
  const doctors = [
    { id: "d1", name: "Dr. Ayşe Yılmaz", hospitalId: "h1", specialty: "Dermatoloji", sourceConfidence: 88 },
    { id: "d2", name: "Dr. Mehmet Kaya", hospitalId: "h1", specialty: "Dermatoloji", sourceConfidence: 75 },
    { id: "d3", name: "Dr. Zeynep Demir", hospitalId: "h2", specialty: "Dermatoloji", sourceConfidence: 82 },
    { id: "d4", name: "Dr. Can Arslan", hospitalId: "h2", specialty: "Kulak Burun Boğaz", sourceConfidence: 80 },
    { id: "d5", name: "Dr. Selin Aksoy", hospitalId: "h4", specialty: "Göz Hastalıkları", sourceConfidence: 86 },
    { id: "d6", name: "Dr. Ece Tan", hospitalId: "h5", specialty: "Dahiliye", sourceConfidence: 83 },
    { id: "d7", name: "Dr. Murat Şahin", hospitalId: "h6", specialty: "Ortopedi", sourceConfidence: 79 },
    { id: "d8", name: "Dr. İrem Korkmaz", hospitalId: "h6", specialty: "Dermatoloji", sourceConfidence: 84 },
  ];
  const signals = {
    d1: { rating: 4.7, reviewCount: 128, positiveThemes: ["akne", "ben takibi", "açıklayıcı iletişim"], negativeThemes: ["yoğun sıra"] },
    d2: { rating: 4.3, reviewCount: 74, positiveThemes: ["egzama", "hızlı muayene", "net yönlendirme"], negativeThemes: ["kısa görüşme"] },
    d3: { rating: 4.5, reviewCount: 92, positiveThemes: ["cilt lekesi", "güleryüz", "detaylı açıklama"], negativeThemes: ["randevu bulmak zor"] },
    d4: { rating: 4.4, reviewCount: 83, positiveThemes: ["sinüzit", "çocuk hasta", "açıklayıcı"], negativeThemes: ["bekleme süresi"] },
    d5: { rating: 4.8, reviewCount: 160, positiveThemes: ["göz muayenesi", "katarakt", "sabırlı anlatım"], negativeThemes: [] },
    d6: { rating: 4.6, reviewCount: 118, positiveThemes: ["kronik takip", "tetkik açıklama", "sakin yaklaşım"], negativeThemes: ["laboratuvar sırası"] },
    d7: { rating: 4.2, reviewCount: 69, positiveThemes: ["diz ağrısı", "spor yaralanması", "net plan"], negativeThemes: ["kontrol tarihi zor"] },
    d8: { rating: 4.6, reviewCount: 101, positiveThemes: ["cilt alerjisi", "ilaç açıklaması", "takip düzeni"], negativeThemes: [] },
  };

  const statusLabels = {
    active: "Aktif",
    paused: "Duraklatıldı",
    completed: "Tamamlandı",
  };

  const app = document.getElementById("app");
  let flashMessage = "";
  let flashTimer = 0;
  let store = readStore();

  let form = store.lastSearch || {
    city: "İstanbul",
    districts: ["Kadıköy", "Üsküdar"],
    maxDistanceKm: 25,
    hospitalPreference: "public",
    specialty: "Dermatoloji",
    hospitalIds: ["h1", "h2"],
  };
  let results = store.lastResults || { hospitals: [], doctors: [] };

  function readStore() {
    const fallback = {
      sessionId: uid("usr"),
      watches: [],
      events: [],
      consent: { enabled: false, provider: "manual", scopesSummary: "Sadece randevu hatırlatma meta verileri.", updatedAt: null },
      searches: [],
      lastSearch: null,
      lastResults: null,
    };
    try {
      return { ...fallback, ...JSON.parse(localStorage.getItem(STORE_KEY) || "{}") };
    } catch {
      return fallback;
    }
  }

  function saveStore() {
    localStorage.setItem(STORE_KEY, JSON.stringify(store));
  }

  function uid(prefix) {
    const random = crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    return `${prefix}_${random}`;
  }

  function escapeHtml(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function todayPlus(days) {
    const date = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
    return date.toISOString().slice(0, 10);
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function getRoute() {
    return (location.hash || "#home").replace(/^#/, "") || "home";
  }

  function isRoute(name) {
    const route = getRoute();
    if (name === "home") return route === "home";
    return route === name || route.startsWith(`${name}:`);
  }

  function hospitalById(id) {
    return hospitals.find((hospital) => hospital.id === id);
  }

  function doctorById(id) {
    return doctors.find((doctor) => doctor.id === id);
  }

  function doctorName(id) {
    return doctorById(id)?.name || id;
  }

  function hospitalName(id) {
    return hospitalById(id)?.name || id;
  }

  function matchingHospitals(input) {
    return hospitals.filter((hospital) => {
      const cityMatch = hospital.city === input.city;
      const districtMatch = input.districts.length === 0 || input.districts.includes(hospital.district);
      const specialtyMatch = hospital.specialties.includes(input.specialty);
      const typeMatch = input.hospitalPreference === "any" || hospital.type === input.hospitalPreference;
      return cityMatch && districtMatch && specialtyMatch && typeMatch;
    });
  }

  function rankDoctors(input) {
    return doctors
      .filter((doctor) => {
        const hospital = hospitalById(doctor.hospitalId);
        if (!hospital) return false;
        return doctor.specialty === input.specialty
          && (input.hospitalIds.length === 0 || input.hospitalIds.includes(doctor.hospitalId))
          && hospital.city === input.city
          && (input.districts.length === 0 || input.districts.includes(hospital.district))
          && (input.hospitalPreference === "any" || hospital.type === input.hospitalPreference);
      })
      .map((doctor) => {
        const hospital = hospitalById(doctor.hospitalId);
        const signal = signals[doctor.id];
        const score = Math.round(clamp(
          30 + 18 + 14 + 8 + (signal.rating / 5) * 15 + Math.log10(signal.reviewCount + 1) * 5 + (doctor.sourceConfidence / 100) * 10 - signal.negativeThemes.length * 2,
          0,
          100,
        ));
        return {
          ...doctor,
          hospitalName: hospital.name,
          score,
          confidence: Math.round(clamp((doctor.sourceConfidence + signal.reviewCount / 2) / 1.5, 30, 96)),
          reviewCount: signal.reviewCount,
          reasons: [
            `${input.specialty} branşı eşleşiyor.`,
            `${hospital.district} lokasyon tercihin içinde.`,
            `Kamuya açık sinyallerde ${signal.rating}/5 benzeri olumlu puan var.`,
            `${signal.reviewCount} yorum/sinyal hacmi var.`,
          ],
          positiveThemes: signal.positiveThemes,
          negativeThemes: signal.negativeThemes,
          sourceUrl: MHRS_URL,
        };
      })
      .sort((a, b) => b.score - a.score);
  }

  function runSearch() {
    const hospitalsFound = matchingHospitals(form);
    const hospitalIds = form.hospitalIds.length ? form.hospitalIds : hospitalsFound.map((hospital) => hospital.id);
    const normalized = { ...form, hospitalIds };
    const doctorsFound = rankDoctors(normalized);
    const search = {
      id: uid("search"),
      userId: store.sessionId,
      ...normalized,
      status: "active",
      createdAt: new Date().toISOString(),
    };
    results = { hospitals: hospitalsFound, doctors: doctorsFound };
    store.searches = [search, ...store.searches].slice(0, 25);
    store.lastSearch = normalized;
    store.lastResults = results;
    saveStore();
    flash(`${doctorsFound.length} doktor ve ${hospitalsFound.length} hastane bulundu.`);
  }

  function addEvent(watchId, type, metadata = {}) {
    store.events.unshift({
      id: uid("event"),
      userId: store.sessionId,
      watchId,
      type,
      source: "browser",
      metadata,
      createdAt: new Date().toISOString(),
    });
    store.events = store.events.slice(0, 100);
  }

  function createWatch(doctorId) {
    const doctor = results.doctors.find((item) => item.id === doctorId) || doctors.find((item) => item.id === doctorId);
    if (!doctor) {
      flash("Takip oluşturmak için önce doktor seç.");
      return;
    }
    const watch = {
      id: uid("watch"),
      userId: store.sessionId,
      searchId: store.searches[0]?.id || null,
      doctorId: doctor.id,
      hospitalId: doctor.hospitalId,
      specialty: doctor.specialty,
      preferredDateStart: todayPlus(1),
      preferredDateEnd: todayPlus(15),
      preferredTimes: ["morning"],
      urgency: "medium",
      status: "active",
      reminderCadence: "daily",
      createdAt: new Date().toISOString(),
    };
    store.watches.unshift(watch);
    addEvent(watch.id, "watch.created", { doctorId: doctor.id, hospitalId: doctor.hospitalId });
    saveStore();
    flash(`${doctor.name} için takip oluşturuldu.`);
    location.hash = `watch:${watch.id}`;
  }

  function updateWatch(id, status) {
    const watch = store.watches.find((item) => item.id === id);
    if (!watch) {
      flash("Takip bulunamadı.");
      return;
    }
    watch.status = status;
    addEvent(watch.id, "watch.status_changed", { status });
    saveStore();
    flash(`Takip durumu ${statusLabels[status]} olarak güncellendi.`);
    render();
  }

  function deleteWatch(id) {
    const watch = store.watches.find((item) => item.id === id);
    store.watches = store.watches.filter((item) => item.id !== id);
    addEvent(id, "watch.deleted", { doctorId: watch?.doctorId || null });
    saveStore();
    flash("Takip silindi.");
    location.hash = "watches";
  }

  function toggleConsent(enabled) {
    store.consent = {
      enabled,
      provider: "manual",
      scopesSummary: "Sadece randevu hatırlatma meta verileri.",
      updatedAt: new Date().toISOString(),
    };
    saveStore();
    flash(enabled ? "Bildirim izni kaydedildi." : "Bildirim izni kapatıldı.");
    render();
  }

  function resetDemoData() {
    store.watches = [];
    store.events = [];
    store.searches = [];
    store.lastResults = null;
    results = { hospitals: [], doctors: [] };
    saveStore();
    flash("Tarayıcıdaki takip ve olay verileri temizlendi.");
    render();
  }

  function seedDemoData() {
    form = {
      city: "İstanbul",
      districts: ["Kadıköy", "Üsküdar"],
      maxDistanceKm: 25,
      hospitalPreference: "public",
      specialty: "Dermatoloji",
      hospitalIds: ["h1", "h2"],
    };
    runSearch();
    const first = results.doctors[0];
    if (first) createWatch(first.id);
  }

  function runSelfTest() {
    const before = store.watches.length;
    const testForm = {
      city: "İstanbul",
      districts: ["Kadıköy", "Üsküdar"],
      maxDistanceKm: 25,
      hospitalPreference: "public",
      specialty: "Dermatoloji",
      hospitalIds: ["h1", "h2"],
    };
    const found = rankDoctors(testForm);
    if (!found.length) {
      flash("Kontrol başarısız: doktor sıralaması boş döndü.");
      return;
    }
    const watch = {
      id: uid("watch"),
      userId: store.sessionId,
      searchId: null,
      doctorId: found[0].id,
      hospitalId: found[0].hospitalId,
      specialty: found[0].specialty,
      preferredDateStart: todayPlus(2),
      preferredDateEnd: todayPlus(10),
      preferredTimes: ["morning"],
      urgency: "medium",
      status: "active",
      reminderCadence: "daily",
      createdAt: new Date().toISOString(),
    };
    store.watches.unshift(watch);
    updateWatch(watch.id, "paused");
    const created = store.watches.length === before + 1;
    const updated = store.watches[0]?.status === "paused";
    if (created && updated) {
      flash("Yerel kontrol geçti: arama, takip oluşturma ve durum güncelleme çalışıyor.");
    } else {
      flash("Yerel kontrol başarısız: takip akışı beklenen sonucu vermedi.");
    }
  }

  function flash(message) {
    flashMessage = message;
    window.clearTimeout(flashTimer);
    flashTimer = window.setTimeout(() => {
      flashMessage = "";
      render();
    }, 5200);
    render();
  }

  function nav() {
    const items = [
      ["home", "Özet"],
      ["search", "Arama"],
      ["watches", "Takipler"],
      ["doctors", "Doktorlar"],
      ["hospitals", "Hastaneler"],
      ["privacy", "Gizlilik"],
    ];
    return `
      <header class="topbar">
        <div class="topbar-inner">
          <a class="brand" href="#home" aria-label="Randevu Asistanı ana sayfa">
            <span class="brand-mark">+</span>
            <span>Randevu Asistanı</span>
          </a>
          <nav class="nav" aria-label="Ana menü">
            ${items.map(([route, label]) => `<a href="#${route}" ${isRoute(route) ? 'aria-current="page"' : ""}>${label}</a>`).join("")}
            <a href="${MHRS_URL}" target="_blank" rel="noreferrer">MHRS</a>
          </nav>
        </div>
      </header>
    `;
  }

  function hero() {
    const active = store.watches.filter((watch) => watch.status === "active").length;
    return `
      <section class="hero" data-testid="hero">
        <div class="hero-copy">
          <p class="eyebrow">Güvenli MHRS randevu asistanı</p>
          <h1>Randevu bulma sürecini yönetilebilir yap.</h1>
          <p class="lead">
            Şehir, ilçe, branş ve hastane tercihlerini seç. Uygulama doktorları şeffaf sinyallerle sıralar,
            takip oluşturur ve resmi işlemler için yalnızca MHRS'ye yönlendirir.
          </p>
          <div class="actions">
            <a class="btn btn-primary" href="#search">Yeni arama</a>
            <a class="btn btn-secondary" href="#watches">Takipleri aç</a>
            <a class="btn btn-secondary" href="${MHRS_URL}" target="_blank" rel="noreferrer">Resmi MHRS</a>
          </div>
        </div>
        <aside class="card card-pad status-panel" aria-label="Canlı durum">
          <div>
            <p class="eyebrow">Canlı durum</p>
            <h2>Tarayıcı oturumu hazır</h2>
            <p class="muted small">Oturum: ${escapeHtml(store.sessionId.slice(0, 18))}</p>
          </div>
          <div class="metric-grid">
            <div class="metric"><strong>${results.doctors.length}</strong><span>Doktor</span></div>
            <div class="metric"><strong>${results.hospitals.length}</strong><span>Hastane</span></div>
            <div class="metric"><strong>${active}</strong><span>Aktif takip</span></div>
          </div>
          <div class="notice">
            <strong>Güvenlik sınırı:</strong> Bu uygulama MHRS'ye giriş yapmaz, şifre saklamaz, otomatik randevu almaz.
          </div>
        </aside>
      </section>
    `;
  }

  function searchPage() {
    const availableDistricts = districtsByCity[form.city] || [];
    const availableHospitals = hospitals.filter((hospital) => hospital.city === form.city);
    return `
      <section class="section grid" data-testid="search-page">
        <div class="row-between">
          <div>
            <p class="eyebrow">Arama</p>
            <h2>Doktorları sırala</h2>
          </div>
          <button class="btn btn-secondary" data-action="seed-demo">Örnek akış oluştur</button>
        </div>
        <form id="search-form" class="card card-pad grid">
          <div class="two-col">
            <label class="input-group">Şehir
              <select class="input" name="city" data-testid="city-select">
                ${cities.map((city) => `<option ${city === form.city ? "selected" : ""}>${escapeHtml(city)}</option>`).join("")}
              </select>
            </label>
            <label class="input-group">Branş
              <select class="input" name="specialty" data-testid="specialty-select">
                ${specialties.map((specialty) => `<option ${specialty === form.specialty ? "selected" : ""}>${escapeHtml(specialty)}</option>`).join("")}
              </select>
            </label>
          </div>
          <div>
            <p class="input-group">İlçeler</p>
            <div class="choice-grid">
              ${availableDistricts.map((district) => `
                <label class="choice">
                  <input type="checkbox" name="districts" value="${escapeHtml(district)}" ${form.districts.includes(district) ? "checked" : ""} />
                  <span>${escapeHtml(district)}</span>
                </label>
              `).join("")}
            </div>
          </div>
          <label class="input-group">Hastane tercihi
            <select class="input" name="hospitalPreference">
              <option value="public" ${form.hospitalPreference === "public" ? "selected" : ""}>Sadece devlet hastanesi</option>
              <option value="private" ${form.hospitalPreference === "private" ? "selected" : ""}>Özel hastane de olabilir</option>
              <option value="any" ${form.hospitalPreference === "any" ? "selected" : ""}>Fark etmez</option>
            </select>
          </label>
          <div>
            <p class="input-group">Öncelikli hastaneler</p>
            <div class="choice-list">
              ${availableHospitals.map((hospital) => `
                <label class="choice">
                  <input type="checkbox" name="hospitalIds" value="${escapeHtml(hospital.id)}" ${form.hospitalIds.includes(hospital.id) ? "checked" : ""} />
                  <span><strong>${escapeHtml(hospital.name)}</strong><small>${escapeHtml(hospital.district)} - ${hospital.type === "public" ? "Devlet" : "Özel"}</small></span>
                </label>
              `).join("")}
            </div>
          </div>
          <button class="btn btn-primary" type="submit" data-testid="run-search">Doktorları sırala</button>
        </form>
        ${resultsMarkup()}
      </section>
    `;
  }

  function resultsMarkup() {
    if (!results.doctors.length) {
      return `<div class="empty" data-testid="empty-results">Filtreleri seçip doktorları sıralayın.</div>`;
    }
    return `
      <div class="result-list" data-testid="results">
        ${results.doctors.map((doctor) => `
          <article class="card card-pad doctor-card" data-testid="doctor-card">
            <div class="doctor-head">
              <div>
                <h3>${escapeHtml(doctor.name)}</h3>
                <p class="muted">${escapeHtml(doctor.specialty)} - ${escapeHtml(doctor.hospitalName)}</p>
              </div>
              <div class="score"><strong>${doctor.score}</strong><span>puan</span></div>
            </div>
            <p class="small muted">${doctor.reasons.map(escapeHtml).join(" ")}</p>
            <div class="tag-row">
              ${doctor.positiveThemes.map((theme) => `<span class="tag">${escapeHtml(theme)}</span>`).join("")}
              ${doctor.negativeThemes.map((theme) => `<span class="tag tag-warn">${escapeHtml(theme)}</span>`).join("")}
            </div>
            <div class="actions">
              <button class="btn btn-primary" data-action="create-watch" data-doctor-id="${escapeHtml(doctor.id)}" data-testid="create-watch">Takip başlat</button>
              <a class="btn btn-secondary" href="${MHRS_URL}" target="_blank" rel="noreferrer">Resmi MHRS</a>
            </div>
          </article>
        `).join("")}
      </div>
    `;
  }

  function watchesPage() {
    const active = store.watches.filter((watch) => watch.status === "active").length;
    return `
      <section class="section grid" data-testid="watches-page">
        <div class="row-between">
          <div>
            <p class="eyebrow">Takipler</p>
            <h2>Randevu takipleri</h2>
            <p class="muted small">${store.watches.length} toplam takip, ${active} aktif takip.</p>
          </div>
          <a class="btn btn-primary" href="#search">Yeni takip oluştur</a>
        </div>
        ${store.watches.length ? `
          <div class="watch-list">
            ${store.watches.map(watchCard).join("")}
          </div>
        ` : `<div class="empty">Henüz takip yok. Arama yapıp bir doktor için takip başlatın.</div>`}
      </section>
    `;
  }

  function watchCard(watch) {
    return `
      <article class="card card-pad watch-card" data-testid="watch-card">
        <div class="watch-head">
          <div>
            <h3><a href="#watch:${escapeHtml(watch.id)}">${escapeHtml(doctorName(watch.doctorId))}</a></h3>
            <p class="muted">${escapeHtml(watch.specialty)} - ${escapeHtml(hospitalName(watch.hospitalId))}</p>
            <p class="small muted">${escapeHtml(watch.preferredDateStart)} - ${escapeHtml(watch.preferredDateEnd)} · ${escapeHtml(watch.reminderCadence)}</p>
          </div>
          <span class="status ${escapeHtml(watch.status)}">${escapeHtml(statusLabels[watch.status] || watch.status)}</span>
        </div>
        <div class="actions">
          <button class="btn btn-secondary" data-action="watch-status" data-id="${escapeHtml(watch.id)}" data-status="active">Aktif</button>
          <button class="btn btn-secondary" data-action="watch-status" data-id="${escapeHtml(watch.id)}" data-status="paused" data-testid="pause-watch">Duraklat</button>
          <button class="btn btn-secondary" data-action="watch-status" data-id="${escapeHtml(watch.id)}" data-status="completed">Tamamlandı</button>
          <a class="btn btn-secondary" href="#watch:${escapeHtml(watch.id)}">Detay</a>
        </div>
      </article>
    `;
  }

  function watchDetail(id) {
    const watch = store.watches.find((item) => item.id === id);
    if (!watch) {
      return `
        <section class="section grid">
          <div class="empty">Takip bulunamadı.</div>
          <a class="btn btn-secondary" href="#watches">Takiplere dön</a>
        </section>
      `;
    }
    const events = store.events.filter((event) => event.watchId === watch.id);
    return `
      <section class="section grid" data-testid="watch-detail">
        <div class="row-between">
          <div>
            <p class="eyebrow">Takip detayı</p>
            <h2>${escapeHtml(doctorName(watch.doctorId))}</h2>
            <p class="muted">${escapeHtml(watch.specialty)} - ${escapeHtml(hospitalName(watch.hospitalId))}</p>
          </div>
          <span class="status ${escapeHtml(watch.status)}">${escapeHtml(statusLabels[watch.status] || watch.status)}</span>
        </div>
        <div class="two-col">
          <div class="card card-pad grid">
            <h3>Tercihler</h3>
            <p class="small muted">Tarih aralığı: ${escapeHtml(watch.preferredDateStart)} - ${escapeHtml(watch.preferredDateEnd)}</p>
            <p class="small muted">Saat: ${watch.preferredTimes.map(escapeHtml).join(", ") || "Fark etmez"}</p>
            <p class="small muted">Öncelik: ${escapeHtml(watch.urgency)} · Hatırlatma: ${escapeHtml(watch.reminderCadence)}</p>
            <div class="actions">
              <button class="btn btn-secondary" data-action="watch-status" data-id="${escapeHtml(watch.id)}" data-status="active">Aktif</button>
              <button class="btn btn-secondary" data-action="watch-status" data-id="${escapeHtml(watch.id)}" data-status="paused">Duraklat</button>
              <button class="btn btn-secondary" data-action="watch-status" data-id="${escapeHtml(watch.id)}" data-status="completed">Tamamlandı</button>
              <button class="btn btn-danger" data-action="delete-watch" data-id="${escapeHtml(watch.id)}">Sil</button>
            </div>
          </div>
          <div class="card card-pad grid">
            <h3>Olay geçmişi</h3>
            ${events.length ? `
              <div class="timeline">
                ${events.map((event) => `
                  <div class="timeline-item">
                    <strong>${escapeHtml(event.type)}</strong>
                    <span class="small muted">${new Date(event.createdAt).toLocaleString("tr-TR")}</span>
                  </div>
                `).join("")}
              </div>
            ` : `<p class="muted">Henüz olay yok.</p>`}
          </div>
        </div>
      </section>
    `;
  }

  function hospitalsPage() {
    return `
      <section class="section grid">
        <p class="eyebrow">Hastaneler</p>
        <h2>Desteklenen hastane verisi</h2>
        <div class="three-col">
          ${hospitals.map((hospital) => `
            <article class="card card-pad hospital-card">
              <h3>${escapeHtml(hospital.name)}</h3>
              <p class="muted">${escapeHtml(hospital.city)} - ${escapeHtml(hospital.district)}</p>
              <div class="tag-row">${hospital.specialties.map((specialty) => `<span class="tag">${escapeHtml(specialty)}</span>`).join("")}</div>
            </article>
          `).join("")}
        </div>
      </section>
    `;
  }

  function doctorsPage() {
    return `
      <section class="section grid">
        <p class="eyebrow">Doktorlar</p>
        <h2>Doktor araştırması</h2>
        <div class="three-col">
          ${doctors.map((doctor) => `
            <article class="card card-pad">
              <h3>${escapeHtml(doctor.name)}</h3>
              <p class="muted">${escapeHtml(doctor.specialty)}</p>
              <p class="small muted">${escapeHtml(hospitalName(doctor.hospitalId))}</p>
              <div class="actions"><a class="btn btn-secondary" href="#search">Bu branşta ara</a></div>
            </article>
          `).join("")}
        </div>
      </section>
    `;
  }

  function onboardingPage() {
    return `
      <section class="section grid">
        <p class="eyebrow">Başlangıç</p>
        <h2>Randevu takibini kur</h2>
        <div class="three-col">
          ${[
            ["1", "Konumu seç", "Şehir, ilçe ve hastane tercihlerini daralt."],
            ["2", "Doktorları incele", "Sıralama nedenlerini, sinyal hacmini ve temaları karşılaştır."],
            ["3", "Takip başlat", "Takibi kaydet ve resmi işlem için MHRS bağlantısını kullan."],
          ].map(([step, title, body]) => `
            <article class="card card-pad">
              <div class="score"><strong>${step}</strong><span>adım</span></div>
              <h3>${title}</h3>
              <p class="muted">${body}</p>
            </article>
          `).join("")}
        </div>
      </section>
    `;
  }

  function privacyPage() {
    return `
      <section class="section grid" data-testid="privacy-page">
        <p class="eyebrow">Gizlilik</p>
        <h2>Kontrol sende</h2>
        <div class="two-col">
          <article class="card card-pad grid">
            <h3>Bildirim izni</h3>
            <p class="muted">Bu statik sürüm verileri sadece tarayıcının yerel depolamasında tutar.</p>
            <p class="small muted">Durum: <strong>${store.consent.enabled ? "Açık" : "Kapalı"}</strong></p>
            <div class="actions">
              <button class="btn btn-primary" data-action="consent-on">İzni aç</button>
              <button class="btn btn-secondary" data-action="consent-off">İzni kapat</button>
            </div>
          </article>
          <article class="card card-pad grid">
            <h3>Veri yönetimi</h3>
            <p class="muted">Takipler, arama geçmişi ve olaylar bu cihazdaki localStorage alanına yazılır.</p>
            <div class="actions">
              <button class="btn btn-danger" data-action="reset-demo">Yerel verileri temizle</button>
            </div>
          </article>
        </div>
        <div class="notice danger-note">
          Randevu Asistanı MHRS hesabı istemez, şifre saklamaz, ekran kazıma yapmaz ve randevuyu sizin adınıza almaz.
        </div>
      </section>
    `;
  }

  function adminPage() {
    return `
      <section class="section grid" data-testid="admin-page">
        <p class="eyebrow">Sistem</p>
        <h2>Yerel sağlık kontrolü</h2>
        <div class="three-col">
          <div class="metric"><strong>ok</strong><span>Statik uygulama</span></div>
          <div class="metric"><strong>${store.watches.length}</strong><span>Takip kaydı</span></div>
          <div class="metric"><strong>${store.events.length}</strong><span>Olay kaydı</span></div>
        </div>
        <div class="card card-pad grid">
          <h3>Kontrol çalıştır</h3>
          <p class="muted">Arama, takip oluşturma ve durum güncelleme akışını tarayıcı depolaması üzerinde test eder.</p>
          <div class="actions">
            <button class="btn btn-primary" data-action="self-test" data-testid="self-test">Yerel kontrolü çalıştır</button>
            <button class="btn btn-secondary" data-action="seed-demo">Örnek veri oluştur</button>
          </div>
        </div>
      </section>
    `;
  }

  function routeMarkup() {
    const route = getRoute();
    if (route === "search") return searchPage();
    if (route === "watches") return watchesPage();
    if (route.startsWith("watch:")) return watchDetail(route.split(":")[1]);
    if (route === "doctors") return doctorsPage();
    if (route === "hospitals") return hospitalsPage();
    if (route === "privacy") return privacyPage();
    if (route === "onboarding") return onboardingPage();
    if (route === "admin") return adminPage();
    return `${hero()}${searchPage()}${watchesPage()}${privacyPage()}`;
  }

  function footer() {
    return `
      <footer class="footer">
        <p>Randevu Asistanı - resmi MHRS işlemleri kullanıcı tarafından yapılır. Bu uygulama karar destek ve takip aracıdır.</p>
      </footer>
    `;
  }

  function toast() {
    return flashMessage ? `<div class="toast" role="status" data-testid="toast">${escapeHtml(flashMessage)}</div>` : "";
  }

  function render() {
    app.innerHTML = `${nav()}<main class="page">${routeMarkup()}</main>${footer()}${toast()}`;
    bind();
  }

  function syncFormFromDom(formElement) {
    const data = new FormData(formElement);
    form = {
      city: String(data.get("city") || "İstanbul"),
      districts: data.getAll("districts").map(String),
      maxDistanceKm: 25,
      hospitalPreference: String(data.get("hospitalPreference") || "public"),
      specialty: String(data.get("specialty") || "Dermatoloji"),
      hospitalIds: data.getAll("hospitalIds").map(String),
    };
  }

  function bind() {
    const searchForm = document.getElementById("search-form");
    if (searchForm) {
      searchForm.addEventListener("change", (event) => {
        syncFormFromDom(searchForm);
        if (event.target?.name === "city") {
          form.districts = [];
          form.hospitalIds = [];
          results = { hospitals: [], doctors: [] };
        }
        store.lastSearch = form;
        saveStore();
        render();
      });
      searchForm.addEventListener("submit", (event) => {
        event.preventDefault();
        syncFormFromDom(searchForm);
        runSearch();
      });
    }

    document.querySelectorAll("[data-action]").forEach((node) => {
      node.addEventListener("click", () => {
        const action = node.dataset.action;
        if (action === "create-watch") createWatch(node.dataset.doctorId);
        if (action === "watch-status") updateWatch(node.dataset.id, node.dataset.status);
        if (action === "delete-watch") deleteWatch(node.dataset.id);
        if (action === "consent-on") toggleConsent(true);
        if (action === "consent-off") toggleConsent(false);
        if (action === "reset-demo") resetDemoData();
        if (action === "seed-demo") seedDemoData();
        if (action === "self-test") runSelfTest();
      });
    });
  }

  window.addEventListener("hashchange", render);
  if (!location.hash) location.hash = "home";
  render();
})();
