import React, { useContext, useEffect, useRef, useState } from "react";
import StarredRestaurant from "./StarredRestaurant";
import {
  getStarredRestaurants,
  unstarRestaurant,
  updateComment,
  saveStarredOrder,
} from "../../api/starredRestaurants";
import RestaurantsContext from "../../provider/restaurants";
import { useToast } from "../../provider/toast";

const StarredRestaurants = () => {
  const {
    state: { starredRestaurants },
    dispatch,
  } = useContext(RestaurantsContext);

  const { show } = useToast();

  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  // Local drag state
  const dragIndexRef = useRef(null);

  useEffect(() => {
    async function fetchData() {
      try {
        const restaurantsData = await getStarredRestaurants();
        dispatch({
          type: "LOADED_STARRED_RESTAURANTS",
          payload: restaurantsData,
        });
      } catch {
        setErr("Couldn’t load starred restaurants.");
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [dispatch]);

  const onUnstarRestaurant = async (id) => {
    const responseStatus = await unstarRestaurant(id);
    if (responseStatus !== 200) return show("Updating failed", "error");
    dispatch({ type: "UNSTAR_RESTAURANT", payload: id });
    show("Unstarred", "success");
  };

  const onUpdateComment = async (id, newComment) => {
    const responseStatus = await updateComment(id, newComment);
    if (responseStatus !== 200) return show("Updating failed", "error");
    dispatch({
      type: "UPDATE_STARRED_RESTAURANT_COMMENT",
      payload: { id, newComment },
    });
    show("Saved note", "success");
  };

  const onDragStart = (index) => (e) => {
    dragIndexRef.current = index;
    e.dataTransfer.effectAllowed = "move";
  };

  const onDragOver = (index) => (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };

  const onDrop = (index) => async (e) => {
    e.preventDefault();
    const from = dragIndexRef.current;
    if (from == null || from === index) return;

    const next = [...starredRestaurants];
    const [moved] = next.splice(from, 1);
    next.splice(index, 0, moved);

    dispatch({ type: "REORDER_STARRED_RESTAURANTS", payload: next });

    // Try to persist order if backend supports it
    const ok = await saveStarredOrder(next.map((r) => r.id));
    show(ok ? "Reordered" : "Reordered (local only)", ok ? "success" : "info");

    dragIndexRef.current = null;
  };

  return (
    <>
      <h2 className="section-title">⭐ Starred Restaurants</h2>

      {loading ? (
        <p className="small">Loading…</p>
      ) : err ? (
        <p className="small">{err}</p>
      ) : starredRestaurants.length === 0 ? (
        <p className="small">No stars yet. Star favorites from the list →</p>
      ) : (
        <ul>
          {starredRestaurants.map((restaurant, idx) => (
            <li
              key={restaurant.id}
              className="starred-card"
              draggable
              onDragStart={onDragStart(idx)}
              onDragOver={onDragOver(idx)}
              onDrop={onDrop(idx)}
              title="Drag to reorder"
              style={{ cursor: "grab" }}
            >
              <StarredRestaurant
                restaurant={restaurant}
                onUnstarRestaurant={() => onUnstarRestaurant(restaurant.id)}
                onUpdateComment={(newComment) =>
                  onUpdateComment(restaurant.id, newComment)
                }
              />
            </li>
          ))}
        </ul>
      )}
    </>
  );
};

export default StarredRestaurants;
