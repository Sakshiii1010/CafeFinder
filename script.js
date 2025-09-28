// Initialize Leaflet map
const map = L.map("map").setView([28.6139, 77.2090], 13); // Default: New Delhi

// Add OpenStreetMap tiles
L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  attribution: "&copy; OpenStreetMap contributors",
}).addTo(map);

let markers = [];

// Search location using Nominatim (OSM Geocoding)
function searchLocation() {
  const location = document.getElementById("location-input").value;
  if (!location) {
    alert("Please enter a location!");
    return;
  }

  fetch(
    `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
      location
    )}`
  )
    .then((res) => res.json())
    .then((data) => {
      if (data.length > 0) {
        const lat = parseFloat(data[0].lat);
        const lon = parseFloat(data[0].lon);
        map.setView([lat, lon], 14);
        searchCafes(lat, lon);
      } else {
        alert("Location not found!");
      }
    });
}

// Use browser's geolocation
function useCurrentLocation() {
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lon = position.coords.longitude;
        map.setView([lat, lon], 14);
        searchCafes(lat, lon);
      },
      () => {
        alert("Unable to fetch your location.");
      }
    );
  } else {
    alert("Geolocation not supported by your browser.");
  }
}

// Search cafes using Overpass API
function searchCafes(lat, lon) {
  clearMarkers();
  document.getElementById("places-list").innerHTML = "";

  const minRating = parseFloat(
    document.getElementById("rating-filter").value
  );
  // "Open Now" filter not directly available from OSM, kept for UI

  const query = `
    [out:json];
    (
      node["amenity"="cafe"](around:2000,${lat},${lon});
      way["amenity"="cafe"](around:2000,${lat},${lon});
      relation["amenity"="cafe"](around:2000,${lat},${lon});
    );
    out center;
  `;

  fetch("https://overpass-api.de/api/interpreter", {
    method: "POST",
    body: query,
  })
    .then((res) => res.json())
    .then((data) => {
      if (data.elements.length === 0) {
        alert("No cafes found nearby!");
        return;
      }

      data.elements.forEach((place, index) => {
        const name = place.tags.name || "Unnamed Cafe";
        const coords = place.type === "node"
          ? [place.lat, place.lon]
          : [place.center.lat, place.center.lon];

        const marker = L.marker(coords)
          .addTo(map)
          .bindPopup(`<strong>${name}</strong>`);
        markers.push(marker);

        addPlaceToList(name, coords, index + 1);
      });
    });
}

// Add place to sidebar
function addPlaceToList(name, coords, label) {
  const li = document.createElement("li");
  li.innerHTML = `<strong>${label}. ${name}</strong>`;
  li.addEventListener("click", () => {
    map.setView(coords, 16);
    markers[label - 1].openPopup();
  });
  document.getElementById("places-list").appendChild(li);
}

// Clear old markers
function clearMarkers() {
  markers.forEach((m) => map.removeLayer(m));
  markers = [];
}

// Event Listeners
document.getElementById("search-btn").addEventListener("click", searchLocation);
document.getElementById("current-btn").addEventListener("click", useCurrentLocation);
document.getElementById("rating-filter").addEventListener("change", searchLocation);
document.getElementById("open-now").addEventListener("change", searchLocation);
