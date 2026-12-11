
const defaultFests = [
  {
    id: "tech",
    name: "TechNova 2026",
    category: "Technical",
    date: "2026-12-18",
    venue: "Innovation Block",
    fee: 150,
    description: "A celebration of ideas, innovation, coding challenges and emerging technology.",
    icon: "🤖",
    tag: "INNOVATION",
    colors: ["#123d73", "#286de0"]
  },
  {
    id: "rang",
    name: "Rangotsav",
    category: "Cultural",
    date: "2026-12-22",
    venue: "Open Air Theatre",
    fee: 100,
    description: "A vibrant celebration of art, culture, performances and campus spirit.",
    icon: "🎨",
    tag: "CULTURE",
    colors: ["#a52d64", "#f08b48"]
  },
  {
    id: "sound",
    name: "SoundWave",
    category: "Music",
    date: "2027-01-08",
    venue: "Main Grounds",
    fee: 299,
    description: "Experience live music, campus bands and an unforgettable concert night.",
    icon: "🎧",
    tag: "LIVE MUSIC",
    colors: ["#45216f", "#bd3b9e"]
  },
  {
    id: "arena",
    name: "Campus Arena",
    category: "Sports",
    date: "2027-01-15",
    venue: "Sports Complex",
    fee: 80,
    description: "Compete, cheer and push your limits in exciting campus sports events.",
    icon: "🏆",
    tag: "COMPETE",
    colors: ["#7d2028", "#e85b42"]
  },
  {
    id: "pixel",
    name: "Pixel Clash",
    category: "Gaming",
    date: "2027-01-21",
    venue: "Digital Lab",
    fee: 120,
    description: "Gaming tournaments, strategy battles and competitive challenges.",
    icon: "🎮",
    tag: "GAME ON",
    colors: ["#164b46", "#25b99a"]
  },
  {
    id: "nritya",
    name: "Nritya Nights",
    category: "Dance",
    date: "2027-02-02",
    venue: "Central Stage",
    fee: 100,
    description: "Celebrate dance through solo performances and group choreography.",
    icon: "💃",
    tag: "DANCE",
    colors: ["#5b287e", "#d35d9b"]
  }
];

const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];

function load(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

let fests = load("eventra_fests", defaultFests);
let registrations = load("eventra_regs", []);
let currentUser = load("eventra_user", null);
let authMode = "login";

const iconFor = category => ({
  Technical: "🤖",
  Cultural: "🎨",
  Music: "🎧",
  Sports: "🏆",
  Gaming: "🎮",
  Dance: "💃"
}[category] || "🎪");

const colorsFor = category => ({
  Technical: ["#123d73", "#286de0"],
  Cultural: ["#a52d64", "#f08b48"],
  Music: ["#45216f", "#bd3b9e"],
  Sports: ["#7d2028", "#e85b42"],
  Gaming: ["#164b46", "#25b99a"],
  Dance: ["#5b287e", "#d35d9b"]
}[category] || ["#34436e", "#7163d9"]);

function fmtDate(date) {
  return new Date(date + "T00:00:00").toLocaleDateString(
    "en-IN",
    { day: "numeric", month: "short", year: "numeric" }
  );
}

function save() {
  localStorage.setItem("eventra_fests", JSON.stringify(fests));
  localStorage.setItem("eventra_regs", JSON.stringify(registrations));
}

function toast(message) {
  const element = $("#toast");
  element.textContent = message;
  element.classList.add("show");

  clearTimeout(toast.timer);

  toast.timer = setTimeout(() => {
    element.classList.remove("show");
  }, 2600);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[character]));
}

// PAGE NAVIGATION

function showPage(name) {
  $$(".page").forEach(page => {
    page.classList.remove("active");
  });

  const target = $("#" + name + "Page");

  if (!target) return;

  target.classList.add("active");

  $$(".nav-link").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.page === name
    );
  });

  $(".nav-links").classList.remove("open");

  if (name === "explore") renderExplore();
  if (name === "registrations") renderRegistrations();

  window.scrollTo({ top: 0, behavior: "smooth" });
}

$$("[data-page]").forEach(button => {
  button.addEventListener("click", () => {
    showPage(button.dataset.page);
  });
});

$("#menuBtn").addEventListener("click", () => {
  $(".nav-links").classList.toggle("open");
});

// FESTIVAL CARDS

function card(fest) {
  const colors = fest.colors || colorsFor(fest.category);

  return `
    <article class="fest-card" data-id="${escapeHtml(fest.id)}">
      <div class="fest-cover"
        style="background:linear-gradient(125deg,${colors[0]},${colors[1]})">

        <span class="cover-tag">
          ${escapeHtml(fest.tag || fest.category.toUpperCase())}
        </span>

        <span class="cover-icon">
          ${fest.icon || iconFor(fest.category)}
        </span>
      </div>

      <div class="fest-body">

        <div class="fest-meta">
          <span>◷ ${fmtDate(fest.date)}</span>
          <span>⌖ ${escapeHtml(fest.venue)}</span>
        </div>

        <h3>${escapeHtml(fest.name)}</h3>

        <p>${escapeHtml(fest.description)}</p>

        <div class="card-bottom">
          <span>
            ${fest.fee > 0 ? "₹" + fest.fee : "Free"}
            · ${escapeHtml(fest.category)}
          </span>

          <b>View details ↗</b>
        </div>
      </div>
    </article>
  `;
}

function attachCards() {
  $$(".fest-card").forEach(element => {
    element.addEventListener("click", () => {
      openDetails(element.dataset.id);
    });
  });
}

function renderHome() {
  $("#featuredGrid").innerHTML =
    fests.slice(0, 3).map(card).join("");

  $("#statFests").textContent =
    String(fests.length).padStart(2, "0");

  attachCards();
}

// SEARCH AND FILTERS

function renderExplore() {
  let list = [...fests];

  const query = $("#searchInput").value.toLowerCase();
  const category = $("#categoryFilter").value;
  const sort = $("#sortFilter").value;

  list = list.filter(fest => {
    const matchesCategory =
      category === "All" || fest.category === category;

    const searchableText = [
      fest.name,
      fest.category,
      fest.venue,
      fest.description
    ].join(" ").toLowerCase();

    return matchesCategory && searchableText.includes(query);
  });

  if (sort === "name") {
    list.sort((a, b) => a.name.localeCompare(b.name));
  } else {
    list.sort((a, b) => a.date.localeCompare(b.date));
  }

  $("#allFestGrid").innerHTML = list.map(card).join("");

  $("#emptyState").classList.toggle(
    "hidden",
    list.length !== 0
  );

  attachCards();
}

$("#searchInput").addEventListener("input", renderExplore);
$("#categoryFilter").addEventListener("change", renderExplore);
$("#sortFilter").addEventListener("change", renderExplore);

// FESTIVAL DETAILS

function openDetails(id) {
  const fest = fests.find(item => item.id === id);

  if (!fest) return;

  const colors = fest.colors || colorsFor(fest.category);

  const registered = registrations.some(registration =>
    registration.festId === id &&
    registration.email === currentUser?.email
  );

  $("#detailContent").innerHTML = `
    <div class="detail-cover"
      style="background:linear-gradient(120deg,${colors[0]},${colors[1]})">
      ${fest.icon || iconFor(fest.category)}
    </div>

    <div class="detail-content">

      <div class="eyebrow">
        ${escapeHtml(fest.category)} FESTIVAL
      </div>

      <h2>${escapeHtml(fest.name)}<span>.</span></h2>

      <p>${escapeHtml(fest.description)}</p>

      <div class="detail-facts">

        <div>
          <small>DATE</small>
          <b>${fmtDate(fest.date)}</b>
        </div>

        <div>
          <small>VENUE</small>
          <b>${escapeHtml(fest.venue)}</b>
        </div>

        <div>
          <small>REGISTRATION</small>
          <b>${fest.fee > 0 ? "₹" + fest.fee : "Free"}</b>
        </div>

        <div>
          <small>CATEGORY</small>
          <b>${escapeHtml(fest.category)}</b>
        </div>

      </div>

      <button class="primary-btn" id="registerBtn"
        ${registered ? "disabled" : ""}>
        ${registered ? "Already registered" : "Register for this fest"}
        <span>↗</span>
      </button>

    </div>
  `;

  $("#detailModal").classList.remove("hidden");

  $("#registerBtn").addEventListener("click", () => {
    registerFor(fest.id);
  });
}

// REGISTRATION

function registerFor(id) {
  if (!currentUser) {
    $("#detailModal").classList.add("hidden");
    openAuth("login");
    toast("Please log in to register.");
    return;
  }

  const alreadyRegistered = registrations.some(registration =>
    registration.festId === id &&
    registration.email === currentUser.email
  );

  if (alreadyRegistered) {
    toast("You are already registered.");
    return;
  }

  registrations.push({
    festId: id,
    email: currentUser.email,
    registeredAt: new Date().toISOString()
  });

  save();

  $("#detailModal").classList.add("hidden");

  toast("Registration saved successfully!");
}

// CREATE FESTIVAL

$("#createForm").addEventListener("submit", event => {
  event.preventDefault();

  if (!currentUser) {
    openAuth("login");
    toast("Log in before creating a festival.");
    return;
  }

  const data = Object.fromEntries(
    new FormData(event.target)
  );

  const fest = {
    id: "fest-" + Date.now(),
    name: data.name.trim(),
    category: data.category,
    date: data.date,
    venue: data.venue.trim(),
    fee: Number(data.fee),
    description: data.description.trim(),
    icon: iconFor(data.category),
    tag: data.category.toUpperCase(),
    colors: colorsFor(data.category)
  };

  fests.unshift(fest);

  save();

  event.target.reset();

  renderHome();

  toast("Your festival has been published!");

  showPage("explore");
});

// MY REGISTRATIONS

function renderRegistrations() {
  if (!currentUser) {
    $("#registrationList").innerHTML =
      '<div class="empty-panel">Log in to see your registrations.</div>';
    return;
  }

  const mine = registrations
    .filter(item => item.email === currentUser.email)
    .map(item => fests.find(fest => fest.id === item.festId))
    .filter(Boolean);

  if (mine.length === 0) {
    $("#registrationList").innerHTML =
      '<div class="empty-panel">No registrations yet. Explore festivals and save your spot.</div>';
    return;
  }

  $("#registrationList").innerHTML = mine.map(fest => {
    const colors = fest.colors || colorsFor(fest.category);

    return `
      <div class="registration-item">

        <div class="registration-icon"
          style="background:linear-gradient(135deg,${colors.join(",")})">
          ${fest.icon || iconFor(fest.category)}
        </div>

        <div class="registration-info">
          <h3>${escapeHtml(fest.name)}</h3>

          <p>
            ${fmtDate(fest.date)}
            · ${escapeHtml(fest.venue)}
            · ${fest.fee ? "₹" + fest.fee : "Free"}
          </p>
        </div>

        <span class="status-pill">✓ Registered</span>

      </div>
    `;
  }).join("");
}

// LOGIN AND SIGNUP DEMO

function openAuth(mode) {
  authMode = mode;

  $("#authTitle").innerHTML =
    mode === "login"
      ? 'Welcome back<span>.</span>'
      : 'Create your account<span>.</span>';

  $("#authSubtitle").textContent =
    mode === "login"
      ? "Log in to manage your campus experience."
      : "Join EVENTRA and start exploring campus events.";

  $("#authSubmit").innerHTML =
    (mode === "login" ? "Login" : "Create account") +
    ' <span>↗</span>';

  $("#authSwitch").innerHTML =
    mode === "login"
      ? 'New to EVENTRA? <button type="button" id="switchAuth">Create an account</button>'
      : 'Already have an account? <button type="button" id="switchAuth">Log in</button>';

  $("#switchAuth").addEventListener("click", () => {
    openAuth(authMode === "login" ? "signup" : "login");
  });

  $("#authModal").classList.remove("hidden");
}

$("#accountBtn").addEventListener("click", () => {
  if (currentUser) {
    logout();
  } else {
    openAuth("login");
  }
});

function updateAccount() {
  $("#accountBtn").textContent = currentUser
    ? `Logout (${currentUser.email.split("@")[0]})`
    : "Login";
}

function logout() {
  currentUser = null;

  localStorage.removeItem("eventra_user");

  updateAccount();
  renderRegistrations();

  toast("You have logged out.");
}

$("#authForm").addEventListener("submit", event => {
  event.preventDefault();

  const data = Object.fromEntries(
    new FormData(event.target)
  );

  const email = data.email.toLowerCase().trim();

  const users = load("eventra_demo_users", {});

  if (authMode === "signup") {
    if (users[email]) {
      toast("An account with this email already exists.");
      return;
    }

    users[email] = data.password;

    localStorage.setItem(
      "eventra_demo_users",
      JSON.stringify(users)
    );

    toast("Demo account created. Please log in.");

    openAuth("login");
    return;
  }

  if (users[email] !== data.password) {
    toast("Login details not found. Create a demo account first.");
    return;
  }

  currentUser = { email };

  localStorage.setItem(
    "eventra_user",
    JSON.stringify(currentUser)
  );

  $("#authModal").classList.add("hidden");

  event.target.reset();

  updateAccount();

  toast("Welcome to EVENTRA!");
});

// PASSWORD VISIBILITY

$("#showPassword").addEventListener("click", () => {
  const password = $("#passwordInput");

  password.type =
    password.type === "password" ? "text" : "password";

  $("#showPassword").textContent =
    password.type === "password" ? "Show" : "Hide";
});

// MODAL CLOSE

$$("[data-close]").forEach(button => {
  button.addEventListener("click", () => {
    button.closest(".modal-backdrop").classList.add("hidden");
  });
});

$$(".modal-backdrop").forEach(modal => {
  modal.addEventListener("click", event => {
    if (event.target === modal) {
      modal.classList.add("hidden");
    }
  });
});

// DARK AND LIGHT MODE

$("#themeToggle").addEventListener("click", () => {
  document.body.classList.toggle("light");

  const theme = document.body.classList.contains("light")
    ? "light"
    : "dark";

  localStorage.setItem("eventra_theme", theme);

  $("#themeToggle").textContent =
    theme === "light" ? "☾" : "☼";
});

if (load("eventra_theme", "dark") === "light") {
  document.body.classList.add("light");
  $("#themeToggle").textContent = "☾";
}

// INITIALIZE WEBSITE

updateAccount();
renderHome();
renderExplore();
