import React, { useState, useEffect, useContext, useMemo } from "react";
import {
  addNewRestaurant,
  deleteRestaurant,
  getRestaurants,
  updateRestaurantName,
  starRestaurant,
} from "../../api/restaurants";
import RestaurantsContext from "../../provider/restaurants";
import Restaurant from "./Restaurant";
import MapAdd from "../MapAdd";
import { useToast } from "../../provider/toast";

const CUISINES = [
  "All",
  "Italian",
  "Chinese",
  "Mexican",
  "Thai",
  "Japanese",
  "Indian",
  "Mediterranean",
  "BBQ",
  "Burger",
  "Pizza",
  "Vegan",
  "Cafe",
];

const DEFAULT_FILTERS = {
  openNow: false,
  minPrice: 0, // 0=$ ... 4=$$$$$ (Google price levels are 0-4)
  maxPrice: 4,
  minRating: 0,
  sortBy: "relevance", // relevance | distance | rating
};

const Restaurants = () => {
  const {
    state: { restaurants },
    dispatch,
  } = useContext(RestaurantsContext);

  const { show } = useToast();

  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState("recent"); // list sort
  const [activeCuisine, setActiveCuisine] = useState(""); // keyword for Places
  const [filters, setFilters] = useState(DEFAULT_FILTERS);

  useEffect(() => {
    async function fetchData() {
      try {
        const restaurantsData = await getRestaurants();
        dispatch({ type: "LOADED_RESTAURANTS", payload: restaurantsData });
      } catch (e) {
        setErr("Couldn’t load restaurants. Try again.");
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [dispatch]);

  const existsByName = (name) => {
    const trimmed = (name || "").trim().toLowerCase();
    return restaurants.some((r) => (r.name || "").trim().toLowerCase() === trimmed);
  };

  const onDeleteRestaurant = async (restaurant) => {
    if (!window.confirm(`Delete “${restaurant.name}”?`)) return;
    const responseStatus = await deleteRestaurant(restaurant.id);
    if (responseStatus !== 200) return show("Deleting failed", "error");
    dispatch({ type: "DELETE_RESTAURANT", payload: restaurant.id });
    show("Deleted ✔︎", "success");
  };

  const onStarRestaurant = async (id) => {
    const { data, status } = await starRestaurant(id);
    if (status !== 200) return show("Starring failed", "error");
    dispatch({ type: "STAR_RESTAURANT", payload: data });
    show("Starred ⭐", "success");
  };

  const onUpdateRestaurant = async (id, newName) => {
    const trimmed = (newName || "").trim();
    if (!trimmed) return;

    const dup = restaurants.find(
      (r) => r.id !== id && (r.name || "").trim().toLowerCase() === trimmed.toLowerCase()
    );
    if (dup) {
      show(`Another “${trimmed}” already exists.`, "error");
      return;
    }

    const responseStatus = await updateRestaurantName(id, trimmed);
    if (responseStatus !== 200) return show("Updating failed", "error");
    dispatch({ type: "UPDATE_RESTAURANT_NAME", payload: { id, newName: trimmed } });
    show("Updated ✔︎", "success");
  };

  const viewRestaurants = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = q
      ? restaurants.filter((r) => (r.name || "").toLowerCase().includes(q))
      : restaurants.slice();

    switch (sortBy) {
      case "name-asc":
        return filtered.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
      case "name-desc":
        return filtered.sort((a, b) => (b.name || "").localeCompare(a.name || ""));
      case "recent":
      default:
        return filtered.sort((a, b) => (b.createdAt || b.id || 0) - (a.createdAt || a.id || 0));
    }
  }, [restaurants, query, sortBy]);

  const onPickFromMap = async (detailsOrName) => {
    const details = typeof detailsOrName === "string" ? { name: detailsOrName } : detailsOrName;
    const trimmed = (details.name || "").trim();
    if (!trimmed) return;

    if (existsByName(trimmed)) {
      show(`“${trimmed}” is already in your list.`, "error");
      return;
    }
    try {
      const newRestaurant = await addNewRestaurant(details);
      dispatch({ type: "ADD_NEW_RESTAURANT", payload: newRestaurant });
      show("Added from map ✔︎", "success");
    } catch {
      show("Couldn’t add from map.", "error");
    }
  };

  return (
    <>
      {/* Split: left options · right map */}
      <div className="main-split mb-16">
        <aside className="filters-panel">
          <h3 className="mb-12">Explore by cuisine</h3>
          <div className="chips">
            {CUISINES.map((c) => {
              const key = c.toLowerCase();
              const isActive = (activeCuisine || "all") === key;
              return (
                <button
                  key={c}
                  className={`chip ${isActive ? "active" : ""}`}
                  onClick={() => setActiveCuisine(key === "all" ? "" : key)}
                  title={`Show ${c} near the current map area`}
                >
                  {c}
                </button>
              );
            })}
          </div>

          {/* NEW: Filters */}
          <h4 className="mb-12" style={{ marginTop: 16 }}>Filters</h4>
          <div className="controls" style={{ gap: 10 }}>
            <button
              className={`chip ${filters.openNow ? "active" : ""}`}
              onClick={() => setFilters((f) => ({ ...f, openNow: !f.openNow }))}
              title="Only places open right now"
            >
              Open now
            </button>

            <select
              className="select-pill"
              value={`${filters.minPrice}-${filters.maxPrice}`}
              onChange={(e) => {
                const [min, max] = e.target.value.split("-").map(Number);
                setFilters((f) => ({ ...f, minPrice: min, maxPrice: max }));
              }}
              title="Price range"
            >

              <option value="0-4">Any price</option>
              <option value="0-1">$ – $$</option>
              <option value="1-3">$$ – $$$</option>
              <option value="2-4">$$$ – $$$$</option>
            </select>

            <select
              className="select-pill"
              value={filters.minRating}
              nChange={(e) => setFilters((f) => ({ ...f, minRating: Number(e.target.value) }))}
              title="Minimum rating"
            >

              <option value="0">Any rating</option>
              <option value="3.5">3.5+</option>
              <option value="4">4.0+</option>
              <option value="4.5">4.5+</option>
            </select>

            <select
              className="select-pill"
              value={filters.sortBy}
              onChange={(e) => setFilters((f) => ({ ...f, sortBy: e.target.value }))}
              title="Sort nearby results"
            >

              <option value="relevance">Sort: Relevance</option>
              <option value="distance">Sort: Distance</option>
              <option value="rating">Sort: Rating</option>
            </select>
          </div>

          <button
            className="btn-ghost"
            style={{ marginTop: 10 }}
            onClick={() => setFilters(DEFAULT_FILTERS)}
          >
            Clear filters
          </button>

          <p className="small" style={{ marginTop: 10 }}>
            Tip: click <strong>Use my location</strong> to center searches near you.
          </p>
        </aside>

        <div>
          <MapAdd
            title={`Find a New Restaurant${activeCuisine ? ` · ${activeCuisine[0].toUpperCase() + activeCuisine.slice(1)}` : ""}`}
            activeCuisine={activeCuisine}
            filters={filters}
            onPick={onPickFromMap}
          />
        </div>
      </div>

      {/* Saved list under the map */}
      <h2 className="section-title">Restaurants</h2>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 160px", gap: 10, marginBottom: 12 }}>
        <input
          type="text"
          placeholder="Search restaurants…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          style={{
            borderRadius: 10,
            padding: "10px 12px",
            border: "1px solid rgba(0,0,0,.15)",
            background: "rgba(255,255,255,.9)",
          }}
        >
          <option value="recent">Sort: Recent</option>
          <option value="name-asc">Sort: A → Z</option>
          <option value="name-desc">Sort: Z → A</option>
        </select>
      </div>

      {loading ? (
        <p className="small mb-16">Loading…</p>
      ) : err ? (
        <p className="small mb-16">{err}</p>
      ) : viewRestaurants.length === 0 ? (
        <p className="small mb-16">No restaurants yet. Use the map above to add your first!</p>
      ) : (
        <ul className="mb-16">
          {viewRestaurants.map((restaurant) => (
            <li key={restaurant.id} className="restaurant-card">
              <Restaurant
                restaurant={restaurant}
                onDeleteRestaurant={() => onDeleteRestaurant(restaurant)}
                onStarRestaurant={() => onStarRestaurant(restaurant.id)}
                onUpdateRestaurant={(newName) => onUpdateRestaurant(restaurant.id, newName)}
              />
            </li>
          ))}
        </ul>
      )}
    </>
  );
};

export default Restaurants;
