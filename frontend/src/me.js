import { createContext, useContext } from "react";

// The signed-in user and their household, loaded once by RequireHousehold.
export const MeContext = createContext(null);
export const useMe = () => useContext(MeContext);