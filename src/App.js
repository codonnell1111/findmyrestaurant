import { useReducer } from "react";
import "./App.css";
import Restaurants from "./components/restaurants";
import StarredRestaurants from "./components/starredRestaurants";
import RestaurantsContext, {
  RestaurantsInitialState,
  RestaurantsReducer,
} from "./provider/restaurants";
import { ToastProvider } from "./provider/toast";
import ToastStack from "./components/ToastStack";
import ErrorBoundary from "./components/ErrorBoundary";

function App() {
  const [state, dispatch] = useReducer(
    RestaurantsReducer,
    RestaurantsInitialState
  );

  return (
    <div className="App">
      <h1>My Restaurant List</h1>
      <ToastProvider>
        <RestaurantsContext.Provider value={{ state, dispatch }}>
          <div className="grid">
            <div className="panel">
              <ErrorBoundary>
                <Restaurants />
              </ErrorBoundary>
            </div>
            <div className="panel">
              <ErrorBoundary>
                <StarredRestaurants />
              </ErrorBoundary>
            </div>
          </div>
        </RestaurantsContext.Provider>
        <ToastStack />
      </ToastProvider>
    </div>
  );
}

export default App;
