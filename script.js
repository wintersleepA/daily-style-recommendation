// script.js
// ==============================
// Main application logic for the Styling Recommendation App.
// This file is deliberately vanilla JavaScript (no build step) and works with the HTML/CSS provided.
// -------------------------------------------------
// CONFIGURATION (replace with your own keys)
const OPENWEATHER_API_KEY = "YOUR_OPENWEATHERMAP_API_KEY"; // <-- obtain a free key from https://openweathermap.org/api
const GOOGLE_CLIENT_ID = "YOUR_GOOGLE_OAUTH_CLIENT_ID"; // <-- obtain from Google Cloud Console (OAuth 2.0 Client IDs)
// -------------------------------------------------

// ----- GLOBAL STATE -------------------------------------------------
let currentTheme = localStorage.getItem("theme") || "female"; // default female
let weatherData = null;
let currentOutfit = null;
let googleToken = null;

// ----- DOM ELEMENTS -------------------------------------------------
const body = document.body;
const femaleBtn = document.getElementById("female-theme");
const maleBtn = document.getElementById("male-theme");
const weatherInfoDiv = document.getElementById("weather-info");
const outfitCardsDiv = document.getElementById("outfit-cards");
const saveBtn = document.getElementById("save-outfit");
const closetSection = document.getElementById("closet-section");
const recommendationSection = document.getElementById("recommendation-section");
const closetListDiv = document.getElementById("closet-list");
const backBtn = document.getElementById("back-to-main");
const eventsListDiv = document.getElementById("events-list");
const gsiButtonDiv = document.getElementById("gsi-button");

// ----- THEME HANDLING ------------------------------------------------
function applyTheme(theme) {
  currentTheme = theme;
  localStorage.setItem("theme", theme);
  body.classList.remove("theme-female", "theme-male");
  body.classList.add(theme === "female" ? "theme-female" : "theme-male");
  // adjust button highlight
  femaleBtn.classList.toggle("ring-2", theme === "female");
  maleBtn.classList.toggle("ring-2", theme === "male");
}
femaleBtn.addEventListener("click", () => applyTheme("female"));
maleBtn.addEventListener("click", () => applyTheme("male"));
applyTheme(currentTheme); // initial apply

// ----- WEATHER FETCH ------------------------------------------------
function fetchWeather(lat, lon) {
  const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=metric&appid=${OPENWEATHER_API_KEY}`;
  fetch(url)
    .then((res) => res.json())
    .then((data) => {
      weatherData = data;
      renderWeather();
      generateOutfit();
    })
    .catch((err) => {
      weatherInfoDiv.textContent = "Failed to load weather data.";
      console.error(err);
    });
}
function requestLocationAndWeather() {
  if (!navigator.geolocation) {
    weatherInfoDiv.textContent = "Geolocation not supported.";
    return;
  }
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const { latitude, longitude } = pos.coords;
      fetchWeather(latitude, longitude);
    },
    (err) => {
      weatherInfoDiv.textContent = "Location permission denied.";
      console.error(err);
    }
  );
}
function renderWeather() {
  if (!weatherData) return;
  const { main, weather, name } = weatherData;
  const temp = Math.round(main.temp);
  const description = weather[0].description;
  weatherInfoDiv.innerHTML = `
    <div class="flex items-center">
      <span class="text-4xl mr-2">${temp}°C</span>
      <span class="capitalize">${description}</span>
    </div>
    <div class="mt-1 text-sm text-gray-600">Location: ${name}</div>
  `;
}
// -------------------------------------------------
requestLocationAndWeather();

// ----- OUTFIT RECOMMENDATION ENGINE ------------------------------------------------
// Simple static data sets per theme. Emojis act as visual placeholders.
const DATA = {
  female: {
    tops: ["👚 Blouse", "👕 T‑shirt", "🧥 Light Jacket", "🧶 Sweater"],
    bottoms: ["👗 Dress", "🩳 Shorts", "🧣 Skirt", "👖 Jeans"],
    outer: ["🧥 Coat", "🧣 Cardigan", "🧥 Trench"],
    shoes: ["👠 Heels", "👟 Sneakers", "🥿 Flats"],
    hair: ["💇‍♀️ Ponytail", "💁‍♀️ Braids", "🪮 Curly"],
    accessories: ["💍 Ring", "👜 Handbag", "🎀 Bow"],
  },
  male: {
    tops: ["👕 T‑shirt", "👔 Shirt", "🧥 Hoodie", "🧥 Light Jacket"],
    bottoms: ["👖 Jeans", "🩳 Shorts", "🩲 Cargo Pants", "🩱 Joggers"],
    outer: ["🧥 Coat", "🚀 Space Jacket", "🧥 Parka"],
    shoes: ["👞 Dress Shoes", "👟 Sneakers", "🧦 Boots"],
    hair: ["🧔 Beard", "👱‍♂️ Short Hair", "🪮 Messy Hair"],
    accessories: ["⌚ Watch", "🕶️ Sunglasses", "🧢 Cap"],
  },
};

function pickItem(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function generateOutfit() {
  if (!weatherData) return;
  const temp = weatherData.main.temp;
  // simple rule: cold (<10) -> outerwear; mild (10‑20) -> light jacket; warm (>20) -> t‑shirt
  const themeData = DATA[currentTheme];
  const outfit = {
    top: pickItem(themeData.tops),
    bottom: pickItem(themeData.bottoms),
    outer: temp < 10 ? pickItem(themeData.outer) : "",
    shoes: pickItem(themeData.shoes),
    hair: pickItem(themeData.hair),
    accessory: pickItem(themeData.accessories),
    temperature: Math.round(temp),
    timestamp: new Date().toISOString(),
    theme: currentTheme,
  };
  currentOutfit = outfit;
  renderOutfit();
}

function renderOutfit() {
  outfitCardsDiv.innerHTML = "";
  if (!currentOutfit) return;
  // Helper to create a card
  function createCard(label, value) {
    const card = document.createElement("div");
    card.className = "outfit-card";
    const emojiSpan = document.createElement("span");
    emojiSpan.className = "emoji";
    // extract the emoji part (first character) for visual cue
    const emoji = value.split(" ")[0];
    emojiSpan.textContent = emoji;
    const text = document.createElement("p");
    text.textContent = value;
    card.appendChild(emojiSpan);
    card.appendChild(text);
    return card;
  }
  // Add cards for each present piece
  const keys = ["top", "bottom", "outer", "shoes", "hair", "accessory"];
  keys.forEach((k) => {
    const val = currentOutfit[k];
    if (val) outfitCardsDiv.appendChild(createCard(k, val));
  });
  saveBtn.classList.remove("hidden");
}

// ----- SAVE / MY CLOSET ------------------------------------------------
function getSavedOutfits() {
  const raw = localStorage.getItem("savedOutfits");
  return raw ? JSON.parse(raw) : [];
}
function saveCurrentOutfit() {
  if (!currentOutfit) return;
  const saved = getSavedOutfits();
  saved.push(currentOutfit);
  localStorage.setItem("savedOutfits", JSON.stringify(saved));
  alert("Outfit saved!");
}
saveBtn.addEventListener("click", saveCurrentOutfit);

function showCloset() {
  recommendationSection.classList.add("hidden");
  closetSection.classList.remove("hidden");
  renderCloset();
}
function renderCloset() {
  const outfits = getSavedOutfits();
  closetListDiv.innerHTML = "";
  if (outfits.length === 0) {
    closetListDiv.textContent = "No outfits saved yet.";
    return;
  }
  outfits.forEach((outfit, idx) => {
    const card = document.createElement("div");
    card.className = "outfit-card";
    const title = document.createElement("h3");
    title.className = "font-bold text-sm mb-2";
    title.textContent = `${outfit.theme.charAt(0).toUpperCase() + outfit.theme.slice(1)} Outfit – ${new Date(outfit.timestamp).toLocaleString()}`;
    card.appendChild(title);
    const list = document.createElement("ul");
    list.className = "list-disc list-inside text-sm";
    Object.entries(outfit).forEach(([k, v]) => {
      if (["theme", "timestamp", "temperature"].includes(k)) return;
      if (!v) return;
      const li = document.createElement("li");
      li.textContent = `${k}: ${v}`;
      list.appendChild(li);
    });
    card.appendChild(list);
    const delBtn = document.createElement("button");
    delBtn.className = "mt-2 px-2 py-1 bg-red-500 text-white rounded text-xs";
    delBtn.textContent = "Delete";
    delBtn.addEventListener("click", () => deleteOutfit(idx));
    card.appendChild(delBtn);
    closetListDiv.appendChild(card);
  });
}
function deleteOutfit(index) {
  const saved = getSavedOutfits();
  saved.splice(index, 1);
  localStorage.setItem("savedOutfits", JSON.stringify(saved));
  renderCloset();
}
backBtn.addEventListener("click", () => {
  closetSection.classList.add("hidden");
  recommendationSection.classList.remove("hidden");
});
// Provide a quick navigation button (added dynamically)
const navBtn = document.createElement("button");
navBtn.textContent = "My Closet";
navBtn.className = "px-4 py-2 bg-indigo-600 text-white rounded ml-2";
navBtn.addEventListener("click", showCloset);
document.querySelector("header").appendChild(navBtn);

// ----- GOOGLE SIGN‑IN & CALENDAR ------------------------------------------------
function initializeGoogleSignIn() {
  if (!GOOGLE_CLIENT_ID || GOOGLE_CLIENT_ID.includes("YOUR_GOOGLE_OAUTH_CLIENT_ID")) {
    gsiButtonDiv.textContent = "Google Sign‑In not configured.";
    return;
  }
  window.google.accounts.id.initialize({
    client_id: GOOGLE_CLIENT_ID,
    callback: handleGoogleCredentialResponse,
  });
  window.google.accounts.id.renderButton(gsiButtonDiv, {
    theme: "outline",
    size: "large",
    text: "signin_with",
  });
}
function handleGoogleCredentialResponse(response) {
  // The response contains a JWT ID token. For Calendar read‑only we need an access token.
  // In a production app you would exchange this token for an access token via your backend.
  // Here we simply store the ID token and note that Calendar calls will not work without proper OAuth flow.
  googleToken = response.credential;
  gsiButtonDiv.innerHTML = `<span class="text-green-600">Signed in</span>`;
  // Placeholder: attempt to load Google API client
  loadGoogleClient();
}
function loadGoogleClient() {
  const script = document.createElement("script");
  script.src = "https://apis.google.com/js/api.js";
  script.onload = () => {
    gapi.load("client", initGapiClient);
  };
  document.body.appendChild(script);
}
function initGapiClient() {
  gapi.client.init({
    apiKey: "YOUR_GOOGLE_API_KEY", // <-- replace with your API key if needed
    discoveryDocs: ["https://www.googleapis.com/discovery/v1/apis/calendar/v3/rest"],
  }).then(() => {
    // The client is ready – we will request events when a date is selected.
  });
}
// Simple date picker UI
const dateInput = document.createElement("input");
dateInput.type = "date";
dateInput.className = "border rounded p-1 mb-2";
dateInput.valueAsDate = new Date();
calendarSection.insertBefore(dateInput, eventsListDiv);
dateInput.addEventListener("change", fetchCalendarEvents);
function fetchCalendarEvents() {
  if (!googleToken) {
    eventsListDiv.textContent = "Please sign in with Google first.";
    return;
  }
  const selectedDate = dateInput.value; // format YYYY-MM-DD
  if (!selectedDate) return;
  // Build RFC3339 timestamps for the selected day.
  const start = new Date(selectedDate + "T00:00:00");
  const end = new Date(selectedDate + "T23:59:59");
  gapi.client.calendar.events.list({
    calendarId: "primary",
    timeMin: start.toISOString(),
    timeMax: end.toISOString(),
    singleEvents: true,
    orderBy: "startTime",
  })
    .then((response) => {
      const events = response.result.items || [];
      renderEvents(events);
    })
    .catch((err) => {
      console.error(err);
      eventsListDiv.textContent = "Failed to load events. Check OAuth configuration.";
    });
}
function renderEvents(events) {
  if (events.length === 0) {
    eventsListDiv.textContent = "No events for this day.";
    return;
  }
  const ul = document.createElement("ul");
  ul.className = "list-disc list-inside";
  events.forEach((ev) => {
    const li = document.createElement("li");
    li.className = "event-item";
    const start = ev.start.dateTime || ev.start.date;
    li.textContent = `${ev.summary} (${new Date(start).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })})`;
    ul.appendChild(li);
  });
  eventsListDiv.innerHTML = "";
  eventsListDiv.appendChild(ul);
}
// Initialize Google Sign‑In on load
initializeGoogleSignIn();

// End of script.js
