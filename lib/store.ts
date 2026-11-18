// SYLLABUS: Global State Management -> Redux Toolkit Store Configuration (React Unit VI)
import { configureStore, type UnknownAction } from "@reduxjs/toolkit";
import { useDispatch, useSelector } from "react-redux";
import incidentsReducer from "./incidents-slice";

export interface RootState {
  incidents: ReturnType<typeof incidentsReducer>;
}

// Compose root reducer directly so Next.js 16 Cache Components prerendering
// does not trigger combineReducers' runtime Math.random() PROBE_UNKNOWN_ACTION.
function rootReducer(state: RootState | undefined, action: UnknownAction): RootState {
  return {
    incidents: incidentsReducer(state?.incidents, action),
  };
}

export const makeStore = () =>
  configureStore({
    reducer: rootReducer,
  });

export type AppStore = ReturnType<typeof makeStore>;
export type AppDispatch = AppStore["dispatch"];

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();
