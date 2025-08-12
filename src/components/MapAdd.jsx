import React, { useEffect, useRef, useState, useCallback } from "react";
import { Loader } from "@googlemaps/js-api-loader";

/** Props:
 *  - onPick(detailsOrName)
 *  - title (string)
 *  - activeCuisine (string)   -> keyword for Places
 *  - filters: { openNow, minPrice, maxPrice, minRating, sortBy }
 */
const MapAdd = ({ onPick, title = "Add via Google Maps", activeCuisine = "", filters = {} }) => {
  const mapRef = useRef(null);
  const inputRef = useRef(null);

  const [status, setStatus] = useState("idle"); // idle | loading | ready | error
  const [errorMsg, setErrorMsg] = useState("");
  const [resultsCount, setResultsCount] = useState(0);
  const [radius, setRadius] = useState(1500); // meters
  const [nearby, setNearby] = useState([]);
  const [areaMode, setAreaMode] = useState(false); // << NEW: awaiting a click to search

  const mapInstanceRef = useRef(null);
  const userMarkerRef = useRef(null);
  const selectedMarkerRef = useRef(null);
  const areaMarkerRef = useRef(null);             // << NEW: shows where you searched
  const placeMarkersRef = useRef([]);
  const placesServiceRef = useRef(null);
  const infoWindowRef = useRef(null);
  const searchAreaArmedRef = useRef(false);       // << NEW

  const clearPlaceMarkers = useCallback(() => {
    placeMarkersRef.current.forEach((m) => m.setMap(null));
    placeMarkersRef.current = [];
    setResultsCount(0);
    setNearby([]);
  }, []);

  const getLatLng = (place) => {
    const loc = place?.geometry?.location;
    if (!loc) return { lat: undefined, lng: undefined };
    const lat = typeof loc.lat === "function" ? loc.lat() : loc.lat;
    const lng = typeof loc.lng === "function" ? loc.lng() : loc.lng;
    return { lat, lng };
  };

  const openInfoForPlace = useCallback(
    (placeLike, marker) => {
      if (!infoWindowRef.current) infoWindowRef.current = new window.google.maps.InfoWindow();
      const service =
        placesServiceRef.current ||
        (placesServiceRef.current = new window.google.maps.places.PlacesService(
          mapInstanceRef.current
        ));
      const placeId = placeLike.place_id;

      const show = (details, anchorMarker) => {
        const { lat, lng } = getLatLng(details);
        const mapsUrl =
          lat != null && lng != null
            ? `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`
            : details.url || "";

        const btnId = `add-${(details.place_id || details.name || Math.random())
          .toString()
          .replace(/\s+/g, "-")}`;

        const rating =
          details.rating != null
            ? `<div style="margin-top:6px;font-size:12px;opacity:.8">Rating: ${details.rating} (${details.user_ratings_total || 0})</div>`
            : "";

        const phone = details.international_phone_number
          ? `<div style="font-size:12px;opacity:.9;margin-top:6px">${escapeHtml(details.international_phone_number)}</div>`
          : "";

        const hours = details.opening_hours?.weekday_text
          ? `<details style="margin-top:6px"><summary style="cursor:pointer;font-size:12px;">Hours</summary>
               <div style="font-size:12px;opacity:.9">${details.opening_hours.weekday_text
                 .map((h) => escapeHtml(h))
                 .join("<br/>")}</div></details>`
          : "";

        const content = `
          <div style="max-width:280px;font-family:system-ui,-apple-system,Segoe UI,Roboto,Inter,Arial">
            <div style="font-weight:700;margin-bottom:4px">${escapeHtml(details.name || "Restaurant")}</div>
            <div style="font-size:12px;opacity:.9">${escapeHtml(details.formatted_address || details.vicinity || "")}</div>
            ${rating}
            ${phone}
            ${hours}
            <div style="display:flex;gap:8px;align-items:center;margin-top:10px;flex-wrap:wrap">
              <button id="${btnId}" style="padding:8px 10px;border:none;border-radius:8px;background:linear-gradient(90deg,#ff7e5f,#feb47b);color:white;cursor:pointer;">Add to list</button>
              ${
                mapsUrl
                  ? `<a href="${mapsUrl}" target="_blank" rel="noreferrer" style="font-size:12px;">Directions</a>`
                  : ""
              }
              ${
                details.website
                  ? `<a href="${details.website}" target="_blank" rel="noreferrer" style="font-size:12px;">Website</a>`
                  : ""
              }
            </div>
          </div>
        `;

        infoWindowRef.current.setContent(content);
        if (anchorMarker) {
          infoWindowRef.current.open({ map: mapInstanceRef.current, anchor: anchorMarker });
        } else if (lat != null && lng != null) {
          infoWindowRef.current.setPosition({ lat, lng });
          infoWindowRef.current.open(mapInstanceRef.current);
        } else {
          infoWindowRef.current.open(mapInstanceRef.current);
        }

        window.google.maps.event.addListenerOnce(infoWindowRef.current, "domready", () => {
          const btn = document.getElementById(btnId);
          if (btn) {
            btn.addEventListener("click", () => {
              const payload = {
                name: details.name || placeLike.name,
                formatted_address: details.formatted_address || placeLike.vicinity,
                ...getLatLng(details),
                place_id: details.place_id || placeLike.place_id,
              };
              if (payload.name) onPick(payload);
              if (anchorMarker) anchorMarker.setAnimation(window.google.maps.Animation.DROP);
            });
          }
        });
      };

      if (placeId) {
        service.getDetails(
          {
            placeId,
            fields: [
              "name",
              "formatted_address",
              "rating",
              "user_ratings_total",
              "url",
              "website",
              "geometry",
              "place_id",
              "international_phone_number",
              "opening_hours",
            ],
          },
          (details, s) => {
            if (s !== window.google.maps.places.PlacesServiceStatus.OK || !details) {
              const basic = {
                name: placeLike.name || "Unknown place",
                formatted_address: placeLike.vicinity || "",
                rating: placeLike.rating,
                user_ratings_total: placeLike.user_ratings_total,
                geometry: placeLike.geometry,
                place_id: placeLike.place_id,
              };
              show(basic, marker);
              return;
            }
            show(details, marker);
          }
        );
      } else {
        const basic = {
          name: placeLike.name || "Unknown place",
          formatted_address: placeLike.vicinity || "",
          rating: placeLike.rating,
          user_ratings_total: placeLike.user_ratings_total,
          geometry: placeLike.geometry,
          place_id: placeLike.place_id,
        };
        show(basic, marker);
      }

      function escapeHtml(s) {
        return (s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
      }
    },
    [onPick]
  );

  const dropPlaceMarker = useCallback(
    (place) => {
      if (!place.geometry || !place.geometry.location) return null;
      const marker = new window.google.maps.Marker({
        map: mapInstanceRef.current,
        position: place.geometry.location,
        title: place.name,
      });
      marker.addListener("click", () => {
        mapInstanceRef.current.panTo(place.geometry.location);
        mapInstanceRef.current.setZoom(15);
        openInfoForPlace(place, marker);
        if (selectedMarkerRef.current) selectedMarkerRef.current.setAnimation(null);
        selectedMarkerRef.current = marker;
      });
      return marker;
    },
    [openInfoForPlace]
  );

  // Nearby search around a center point, with cuisine keyword + filters
  const doNearbySearch = useCallback(
    (centerLatLng, keyword) => {
      if (!placesServiceRef.current) {
        placesServiceRef.current = new window.google.maps.places.PlacesService(
          mapInstanceRef.current
        );
      }
      clearPlaceMarkers();

      const request = {
        location: centerLatLng,
        radius,
        type: "restaurant",
      };

      if (keyword) request.keyword = keyword;
      if (filters?.openNow) request.openNow = true;
      if (typeof filters?.minPrice === "number") request.minPriceLevel = filters.minPrice;
      if (typeof filters?.maxPrice === "number") request.maxPriceLevel = filters.maxPrice;

      placesServiceRef.current.nearbySearch(request, (results, s) => {
        if (s !== window.google.maps.places.PlacesServiceStatus.OK || !results) {
          setResultsCount(0);
          setNearby([]);
          return;
        }

        // Client-side filter by rating
        let list = results;
        if (filters?.minRating) {
          list = list.filter((r) => (r.rating || 0) >= filters.minRating);
        }

        // Annotate distance and sort if needed
        const centerLL = new window.google.maps.LatLng(centerLatLng.lat, centerLatLng.lng);
        list.forEach((r) => {
          const pos = r.geometry?.location;
          r.__distance =
            pos ? window.google.maps.geometry.spherical.computeDistanceBetween(pos, centerLL) : Infinity;
        });

        if (filters?.sortBy === "distance") {
          list.sort((a, b) => (a.__distance || Infinity) - (b.__distance || Infinity));
        } else if (filters?.sortBy === "rating") {
          list.sort((a, b) => (b.rating || 0) - (a.rating || 0));
        }

        const bounds = new window.google.maps.LatLngBounds();
        list.forEach((r) => {
          const m = dropPlaceMarker(r);
          if (m && r.geometry?.location) bounds.extend(r.geometry.location);
        });

        if (userMarkerRef.current?.getPosition()) bounds.extend(userMarkerRef.current.getPosition());
        if (!bounds.isEmpty()) mapInstanceRef.current.fitBounds(bounds);

        setResultsCount(list.length);
        setNearby(list);
      });
    },
    [clearPlaceMarkers, dropPlaceMarker, radius, filters]
  );

  // Geolocate and run nearby search
  const handleUseMyLocation = useCallback(() => {
    if (!("geolocation" in navigator)) {
      setErrorMsg("Geolocation not supported by this browser.");
      return;
    }
    setErrorMsg("");

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const center = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        mapInstanceRef.current.panTo(center);
        mapInstanceRef.current.setZoom(14);

        if (userMarkerRef.current) userMarkerRef.current.setMap(null);
        userMarkerRef.current = new window.google.maps.Marker({
          map: mapInstanceRef.current,
          position: center,
          title: "You are here",
          icon: {
            path: window.google.maps.SymbolPath.CIRCLE,
            scale: 8,
            fillColor: "#1a73e8",
            fillOpacity: 1,
            strokeColor: "#ffffff",
            strokeWeight: 2,
          },
        });

        doNearbySearch(center, activeCuisine || undefined);
      },
      (err) => {
        const codes = { 1: "Permission denied. Please allow location access.", 2: "Position unavailable.", 3: "Location request timed out." };
        setErrorMsg(codes[err.code] || "Could not get your location.");
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  }, [doNearbySearch, activeCuisine]);

  // Arm “search this area” and wait for a map click
  const armSearchThisArea = useCallback(() => {
    searchAreaArmedRef.current = true;
    setAreaMode(true);
    mapInstanceRef.current?.setOptions({ draggableCursor: "crosshair" });
  }, []);

  // Boot Maps (add geometry lib for distance calc)
  useEffect(() => {
    const apiKey = process.env.REACT_APP_GOOGLE_MAPS_API_KEY;
    if (!apiKey) {
      setStatus("error");
      setErrorMsg("Google Maps is not configured. Add REACT_APP_GOOGLE_MAPS_API_KEY and restart.");
      return;
    }

    setStatus("loading");
    const loader = new Loader({ apiKey, version: "weekly", libraries: ["places", "geometry"] });

    loader
      .load()
      .then(() => {
        const map = new window.google.maps.Map(mapRef.current, {
          center: { lat: 40.7128, lng: -74.006 },
          zoom: 12,
          clickableIcons: true,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: false,
        });
        mapInstanceRef.current = map;

        infoWindowRef.current = new window.google.maps.InfoWindow();

        const autocomplete = new window.google.maps.places.Autocomplete(inputRef.current, {
          fields: ["place_id", "name", "formatted_address", "geometry"],
          types: ["establishment"],
        });

        autocomplete.addListener("place_changed", () => {
          const place = autocomplete.getPlace();
          if (!place || !place.geometry) return;

          map.panTo(place.geometry.location);
          map.setZoom(15);

          if (selectedMarkerRef.current) selectedMarkerRef.current.setMap(null);
          const marker = new window.google.maps.Marker({ map, position: place.geometry.location, title: place.name });
          selectedMarkerRef.current = marker;

          openInfoForPlace(place, marker);
        });

        // Click handler
        map.addListener("click", (e) => {
          // If armed: any click triggers a search here
          if (searchAreaArmedRef.current) {
            searchAreaArmedRef.current = false;
            setAreaMode(false);
            map.setOptions({ draggableCursor: null });

            const ll = e.latLng;
            const center = { lat: ll.lat(), lng: ll.lng() };

            if (areaMarkerRef.current) areaMarkerRef.current.setMap(null);
            areaMarkerRef.current = new window.google.maps.Marker({
              map,
              position: ll,
              title: "Search center",
              icon: {
                path: window.google.maps.SymbolPath.CIRCLE,
                scale: 7,
                fillColor: "#ff7e5f",
                fillOpacity: 1,
                strokeColor: "#ffffff",
                strokeWeight: 2,
              },
            });

            doNearbySearch(center, activeCuisine || undefined);
            return; // don’t open POI details when in this mode
          }

          // Normal behavior: click POIs to see details
          if (!e.placeId) return;
          e.stop(); // suppress default info window
          const service =
            placesServiceRef.current ||
            (placesServiceRef.current = new window.google.maps.places.PlacesService(map));

          service.getDetails(
            {
              placeId: e.placeId,
              fields: [
                "name",
                "formatted_address",
                "rating",
                "user_ratings_total",
                "url",
                "website",
                "geometry",
                "place_id",
                "international_phone_number",
                "opening_hours",
              ],
            },
            (details, s) => {
              if (s !== window.google.maps.places.PlacesServiceStatus.OK || !details) return;
              const pos = details.geometry?.location;
              if (pos) {
                map.panTo(pos);
                map.setZoom(15);
              }
              if (selectedMarkerRef.current) selectedMarkerRef.current.setMap(null);
              const marker = pos ? new window.google.maps.Marker({ map, position: pos, title: details.name }) : null;
              selectedMarkerRef.current = marker || null;
              openInfoForPlace(details, marker || null);
            }
          );
        });

        setStatus("ready");
      })
      .catch((err) => {
        console.error("Maps loader error:", err);
        setStatus("error");
        setErrorMsg("Failed to load Google Maps. Check your API key and network.");
      });

    return () => {
      clearPlaceMarkers();
      if (userMarkerRef.current) { userMarkerRef.current.setMap(null); userMarkerRef.current = null; }
      if (selectedMarkerRef.current) { selectedMarkerRef.current.setMap(null); selectedMarkerRef.current = null; }
      if (areaMarkerRef.current) { areaMarkerRef.current.setMap(null); areaMarkerRef.current = null; }
      mapInstanceRef.current = null;
      placesServiceRef.current = null;
      infoWindowRef.current = null;
    };
  }, [clearPlaceMarkers, openInfoForPlace, doNearbySearch, activeCuisine]);

  // Re-run nearby search when cuisine or filters change
  useEffect(() => {
    if (!mapInstanceRef.current) return;
    const pos =
      userMarkerRef.current?.getPosition?.() ||
      mapInstanceRef.current.getCenter?.();
    if (!pos) return;

    const center =
      typeof pos.lat === "function" ? { lat: pos.lat(), lng: pos.lng() } : pos;

    doNearbySearch(center, activeCuisine || undefined);
  }, [activeCuisine, filters, doNearbySearch]);

  const rerunNearbyIfPossible = () => {
    const pos = userMarkerRef.current?.getPosition();
    if (pos) {
      doNearbySearch({ lat: pos.lat(), lng: pos.lng() }, activeCuisine || undefined);
    }
  };

  return (
    <div className="panel" style={{ background: "linear-gradient(145deg, #e0f7fa, #fff1f8)" }}>
      <h3 className="mb-12">{title}</h3>

      <div className="controls" style={{ marginBottom: 12, gap: 10 }}>
        <button
          type="button"
          className="btn-primary"
          onClick={handleUseMyLocation}
          disabled={status !== "ready"}
          title={status !== "ready" ? "Map still loading…" : "Use my location"}
        >
          Use my location
        </button>

        {/* NEW: Search this area */}
        <button
          type="button"
          className="btn-ghost"
          onClick={armSearchThisArea}
          disabled={status !== "ready" || areaMode}
          title={areaMode ? "Click the map to choose a spot…" : "Click, then click the map to search there"}
        >
          {areaMode ? "Click map…" : "Search this area"}
        </button>

        <select
          className="select-pill"
          value={radius}
          onChange={(e) => { setRadius(Number(e.target.value)); rerunNearbyIfPossible(); }}
          title="Search radius"
        >
          <option value={750}>Radius: 0.75 km</option>
          <option value={1500}>Radius: 1.5 km</option>
          <option value={3000}>Radius: 3 km</option>
          <option value={5000}>Radius: 5 km</option>
        </select>

        <span className="small" aria-live="polite">
          {areaMode ? "Click the map to search here…" : resultsCount > 0 ? `${resultsCount} nearby restaurants` : ""}
        </span>
      </div>

      <input ref={inputRef} type="text" placeholder="Search for a restaurant…" style={{ marginBottom: 12 }} disabled={status !== "ready"} />

      <div
        ref={mapRef}
        style={{
          width: "100%",
          height: "var(--map-h, 360px)",
          borderRadius: 12,
          overflow: "hidden",
          boxShadow: "var(--shadow)",
          opacity: status === "loading" ? 0.6 : 1,
          filter: status === "loading" ? "grayscale(0.2)" : "none",
        }}
        role="img"
        aria-label="Map"
      />

      {errorMsg ? (
        <p className="helper" style={{ marginTop: 8 }}>{errorMsg}</p>
      ) : (
        <p className="helper" style={{ marginTop: 8 }}>
          Tip: click any restaurant pin or label to see details and add it.
        </p>
      )}

      {nearby.length > 0 && (
        <div style={{ marginTop: 12 }}>
          <h4 className="mb-12">Nearby {activeCuisine ? `${activeCuisine} ` : ""}restaurants</h4>
          <div style={{ maxHeight: 220, overflow: "auto", borderRadius: 12 }}>
            {nearby.map((p) => (
              <div
                key={p.place_id || p.name}
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr auto",
                  gap: 8,
                  padding: "10px 12px",
                  background: "rgba(255,255,255,.7)",
                  marginBottom: 8,
                  borderRadius: 10,
                  boxShadow: "0 4px 12px rgba(0,0,0,.08)",
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {p.name}
                  </div>
                  <div className="small">
                    {p.vicinity || p.formatted_address || ""}
                    {p.rating != null && (
                      <> · ⭐ {p.rating} ({p.user_ratings_total || 0})</>
                    )}
                  </div>
                </div>
                <div className="controls">
                  <button
                    className="btn-ghost"
                    onClick={() => {
                      if (p.geometry?.location) {
                        mapInstanceRef.current.panTo(p.geometry.location);
                        mapInstanceRef.current.setZoom(15);
                      }
                      const m = placeMarkersRef.current.find(
                        (mk) =>
                          mk.getPosition()?.lat() === p.geometry?.location?.lat() &&
                          mk.getPosition()?.lng() === p.geometry?.location?.lng()
                      );
                      openInfoForPlace(
                        p,
                        m ||
                          new window.google.maps.Marker({
                            map: mapInstanceRef.current,
                            position: p.geometry?.location,
                            title: p.name,
                          })
                      );
                    }}
                  >
                    Details
                  </button>
                  <button
                    className="btn-primary"
                    onClick={() =>
                      onPick({
                        name: p.name,
                        formatted_address: p.vicinity || p.formatted_address,
                        ...getLatLng(p),
                        place_id: p.place_id,
                      })
                    }
                  >
                    Add
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default MapAdd;
