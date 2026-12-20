import React, { createContext, useContext, useState } from "react";

const TempRecipesContext = createContext({ tempRecipes: [], addTempRecipe: () => {}, getTempRecipe: () => null, updateTempRecipe: () => {}, deleteTempRecipe: () => {} });

export function useTempRecipes() {
  return useContext(TempRecipesContext);
}

export function TempRecipesProvider({ children }) {
  const [tempRecipes, setTempRecipes] = useState([]);

  const addTempRecipe = (recipe) => {
    setTempRecipes(prev => [
      {
        ...recipe,
        id: `temp-${Date.now()}`,
        _isTemp: true,
        avg_rating: 0,
        created_at: new Date().toISOString(),
      },
      ...prev,
    ]);
  };

  const getTempRecipe = (id) => tempRecipes.find(r => r.id === id) || null;

  const updateTempRecipe = (id, updates) => {
    setTempRecipes(prev => prev.map(r => r.id === id ? { ...r, ...updates } : r));
  };

  const deleteTempRecipe = (id) => {
    setTempRecipes(prev => prev.filter(r => r.id !== id));
  };

  return (
    <TempRecipesContext.Provider value={{ tempRecipes, addTempRecipe, getTempRecipe, updateTempRecipe, deleteTempRecipe }}>
      {children}
    </TempRecipesContext.Provider>
  );
}
